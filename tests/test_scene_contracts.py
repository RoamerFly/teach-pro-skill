import copy
import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / 'teach-pro'
sys.path.insert(0, str(ROOT / 'scripts'))
sys.path.insert(0, str(SKILL / "scripts"))
from learning_views import compile_views
from local_components import assemble
from scene_v2 import compile_scene, evaluate, expand_shapes, fmt
from design_patterns import catalog, lookup
from upgrade_assets import upgrade, rollback
from build_representative_courses import author
from render_planned_course import render_course


def scene():
    return json.loads((SKILL/"template-library/showcases/lever.json").read_text("utf8"))


class SceneContracts(unittest.TestCase):
    def test_numeric_contract(self):
        self.assertEqual(evaluate(["if",0,["/",1,0],["sqrt",36]],{}),6)
        for expression in (["/",4,0],["sqrt",-1],["*",1e10,1e10]):
            with self.assertRaises(ValueError):
                evaluate(expression,{})

    def test_invalid_scene(self):
        base = scene()
        for changes in ({"derived":{"a":"b","b":"a"}},{"derived":{"a":"unknown"}},
                        {"derived":{"a":["/",2,0]}},{"feedback":"缺少 {unseen}"},
                        {"presets":[{"label":"超范围","values":{"arm":6}}]}):
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                compile_scene("example",dict(base,**changes))
        for expr in (float("nan"),float("inf"),["unknown",1,2],1e14):
            invalid = copy.deepcopy(base)
            invalid["views"][0]["shapes"] = [dict(shape="line", x1=expr, y1=0, x2=1, y2=1)]
            with self.assertRaises(ValueError):
                compile_scene("example",invalid)
        invalid = copy.deepcopy(base)
        expr=1
        for _ in range(15):
            expr=["abs",expr]
        invalid["derived"]["deep"]=expr
        with self.assertRaises(ValueError):
            compile_scene("example",invalid)
        for raw in ('{"version":2,"version":1}', ' '*131073):
            with self.assertRaises(ValueError):
                compile_views("<!-- learning-view: model -->","lesson",lambda _:raw)

    def test_accessible_description_tracks_visible_labels_and_safe_text(self):
        data = scene()
        model = data["views"][0]
        data["views"] = [model]
        model["shapes"] = [dict(shape="text", x=1, y=1, text="near <edge>", when=["lt","arm",3]),
                           dict(shape="text", x=1, y=1, text="far {arm}", when=["lt",2,"arm"])]
        data["presets"] = [dict(label="far",values={"arm":4})]
        markup = compile_scene("source", data)
        self.assertIn("<desc>near &lt;edge&gt;</desc>", markup)
        self.assertIn("<desc>far 4</desc>", markup)
        model["description"] = "Distance < {arm}"
        markup = compile_scene("source", data)
        self.assertIn('data-description="Distance &lt; {arm}">Distance &lt; 4</desc>', markup)

    def test_compound_graphics(self):
        grid = dict(shape="grid", role="guide", x=5, y=10, width=20, height=30, rows=3, columns=2)
        lines = list(expand_shapes([grid]))
        self.assertEqual([n["x1"] for n in lines[:3]], [5,15,25])
        self.assertEqual([n["y1"] for n in lines[3:]], [10,20,30,40])
        shaft, head = expand_shapes([dict(shape="arrow",x1=10,y1=20,x2=10,y2=50)])
        self.assertEqual(shaft["y2"],50)
        self.assertEqual([[evaluate(v,{}) for v in pair] for pair in head["points"]],
                         [[10,50],[7,43],[13,43]])
        self.assertEqual(fmt(1/128), "0.007813")
        self.assertEqual(fmt(-1/128), "-0.007813")
        with self.assertRaises(ValueError):
            list(expand_shapes([dict(grid,columns=1000)]))
        with self.assertRaises(ValueError):
            compile_scene("large",dict(scene(),views=[dict(size=[100,100],label="grid",
                          shapes=[dict(grid, columns=32, rows=32)]*6)]))

    def test_compound_visibility_is_inherited(self):
        primitives = [dict(shape="arrow", x1=0,y1=0,x2=10,y2=2,when="child"),
                      dict(shape="grid", x=0,y=0,width=2,height=2,columns=1,rows=1)]
        shapes = list(expand_shapes([dict(shape="group",when="parent",children=primitives)]))
        for parent,child in ((0,0),(1,0),(0,1),(1,1)):
            values = dict(parent=parent,child=child)
            visibility = [evaluate(s["when"],values) for s in shapes]
            self.assertEqual(visibility, [parent and child]*2 + [parent]*4)

    def test_scene_composition_and_ids(self):
        data = scene()
        for layout in ("annotated","figure","inline","paired"):
            self.assertIn(f'data-composition="{layout}"', compile_scene("new",dict(data,composition=layout)))
            self.assertTrue(lookup([layout]))
        with self.assertRaises(ValueError):
            compile_scene("new", dict(data,composition="unknown"))
        with self.assertRaises(ValueError):
            compile_scene("", data)
        data["views"][0]["shapes"] = [dict(shape="path",commands=[["L", 1, 2]])]
        with self.assertRaises(ValueError):
            compile_scene("new", data)

    def test_text_and_paths(self):
        data=scene()
        data["goal"]="<script>alert(1)</script>"
        data["inputs"]["arm"]["label"]='\" onclick=\"bad'
        page=compile_scene("safe",data)
        self.assertNotIn("<script>",page)
        self.assertNotIn(' onclick="',page)
        data["views"][0]["shapes"]=[dict(shape="path",commands=[["javascript:",0,1]])]
        with self.assertRaises(ValueError):
            compile_scene("safe",data)

    def test_extensions_reject_bad_markers_or_missing_assets(self):
        meta=dict(type="local-test",version=1,goal="目标",inputs=["x"],outputs=["y"],initial=0,
                  checks=["边界"],fallback="静态",assets=["component.js"])
        body="<!-- component: local-test first -->"
        with tempfile.TemporaryDirectory() as tmp:
            files={"components/local-test/component.json":json.dumps(meta),
                   "components/local-test/fragment.html":'<section data-interactive="local-test" id="{{instance}}">示范</section>'}
            with self.assertRaises(KeyError):
                assemble(body,files.__getitem__,tmp)
            files["components/local-test/component.js"]="/* authored */"
            for invalid in (body+body,"<!-- component: ../local-test first -->"):
                with self.assertRaises(ValueError):
                    assemble(invalid,files.__getitem__,tmp)
            fragment = "components/local-test/fragment.html"
            files[fragment] = files[fragment].replace("示范", '<span id="label">示范</span>')
            pair = body + body.replace("first", "second")
            with self.assertRaisesRegex(ValueError, "prefix local IDs"):
                assemble(pair, files.__getitem__, tmp)
            files[fragment] = files[fragment].replace('id="label"', 'id="{{instance}}-label"')
            page, _, _ = assemble(pair, files.__getitem__, tmp)
            self.assertIn('id="first-label"', page)
            self.assertIn('id="second-label"', page)
            files["components/local-test/component.json"]=json.dumps(dict(meta,assets=["../secret.js"]))
            with self.assertRaises(ValueError):
                assemble(body,files.__getitem__,tmp)

    def test_unknown_and_cycles(self):
        self.assertFalse(lookup(["imaginary-tag"]))
        self.assertEqual(lookup(["interval","time"])[0]["id"],"interval-time")
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)
            (p/"ok").touch()
            (p/"manifest.json").write_text(json.dumps(dict(patterns=[
                dict(id="one",entry="ok",example="ok",combine=[],dependencies=["one"])])),"utf8")
            with self.assertRaises(ValueError): catalog(p)

    def test_stock_sync_upgrade_and_rollback_preserve_custom_service(self):
        from unittest.mock import patch
        from hashlib import sha256
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / 'COURSE.md').write_text('Example')
            service = root / 'serve_course.py'
            service.write_bytes(b'# customized')
            result = upgrade(root, True)
            self.assertIn('service_warning', result)
            self.assertEqual(service.read_bytes(), b'# customized')
            with patch('upgrade_assets.OLD_SERVICE', sha256(service.read_bytes()).hexdigest()):
                self.assertEqual(upgrade(root)['files'], ['serve_course.py'])
                result = upgrade(root, True)
                self.assertEqual(service.read_bytes(), (SKILL / 'assets/serve_course.py').read_bytes())
                rollback(root, result['backup'])
                self.assertEqual(service.read_bytes(), b'# customized')

    def test_old_course_upgrade_and_rollback(self):
        with tempfile.TemporaryDirectory() as temp:
            base=Path(temp)
            author("english",base/"author")
            course=render_course(base/"author",base/"course")
            css=course/"assets/style.css"
            css.write_bytes(b"/* historical version */")
            record=course/"learner-submissions/test.json"
            record.parent.mkdir(exist_ok=True)
            record.write_bytes(b'{"example":"synthetic"}')
            old={p:p.read_bytes() for p in [css,record,course/"lessons/0001-english.html"]}
            self.assertEqual(upgrade(course)["files"],["style.css"])
            result=upgrade(course,True)
            self.assertEqual(css.read_bytes(),(SKILL/"assets/style.css").read_bytes())
            rollback(course,result["backup"])
            self.assertTrue(all(p.read_bytes()==content for p,content in old.items()))
            self.assertFalse((course/"assets/learning-view.js").exists())


if __name__=="__main__":
    unittest.main()
