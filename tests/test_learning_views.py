from pathlib import Path
import json
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
sys.path.insert(0, str(ROOT / "teach-pro/scripts"))
from build_representative_courses import author
from learning_views import compile_views
from render_planned_course import render_course
from design_patterns import catalog, LIBRARY


def fixture(directory):
    source = directory / "author"
    author("binary", source)
    lesson = "0001-binary"
    body = source / "bodies" / (lesson + ".html")
    body.write_text(body.read_text("utf8") + "<!-- learning-view: interval --><!-- learning-view: trace -->", "utf8")
    plan_path = source / "lesson-plans" / (lesson + ".json")
    plan = json.loads(plan_path.read_text("utf8"))
    folder = source / "views" / lesson
    folder.mkdir(parents=True)
    for key in ("interval", "trace"):
        spec = {"version":1, "goal":"还剩多少个候选位置？", "states":[
            {"name":"初始","values":{"n":7,"start":0},"explanation":"全部 {n} 个位置都可能是答案。"},
            {"name":"排除中点及左侧","values":{"n":3,"start":4},"explanation":"目标大于中间值，右侧保留 {n} 个位置。"}],
            "geometry":[{"shape":"rect","role":"context","x":0,"y":40,"height":15,"width":84,"label":"全部七个位置"},
                        {"shape":"rect","role":"current","x":["*",12,"start"],"y":40,"height":15,"width":["*",12,"n"],"label":"候选数量，每格宽 12"}]}
        if key == "trace":
            spec["patterns"] = ["aligned-comparison","state-trace"]
        (folder / (key+".json")).write_text(json.dumps(spec),"utf8")
        plan["interactions"].append(dict(plan["interactions"][0], interaction_id="view-"+key,
            type="scene",anchor="#view-"+key,inputs=["选择比较阶段"],states=["初始","保留右侧"],
            expected_output="7 个位置变成 3 个",assets=["assets/learning-view.css","assets/learning-view.js"]))
    plan_path.write_text(json.dumps(plan),"utf8")
    return render_course(source, directory / "course")


class Views(unittest.TestCase):
    def test_author_to_validated_course(self):
        with tempfile.TemporaryDirectory() as temp:
            course = fixture(Path(temp))
            page = (course/"lessons/0001-binary.html").read_text("utf8")
            self.assertIn('width="36"',page)
            self.assertIn('右侧保留 3 个位置',page)
            self.assertTrue((course/"assets/learning-view.js").is_file())

    def test_static_course_needs_no_view_assets(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            source = root / "author"
            author("english", source)
            body = source / "bodies/0001-english.html"
            body.write_text(body.read_text("utf8").replace("data-interactive=", "data-static-example="), "utf8")
            plan_path = source / "lesson-plans/0001-english.json"
            plan = json.loads(plan_path.read_text("utf8"))
            plan["interactions"] = []
            plan_path.write_text(json.dumps(plan), "utf8")
            course = render_course(source, root / "static")
            self.assertFalse((course / "assets/learning-view.js").exists())

    def test_declarative_boundary(self):
        data = json.loads((LIBRARY/"showcases/hinge.json").read_text("utf8"))
        def render(marker):
            return compile_views(marker,"0001-page",lambda _: json.dumps(data))
        marker = "<!-- learning-view: page -->"
        data["goal"] = "<script>text</script>"
        self.assertIn("&lt;script&gt;",render(marker))
        with self.assertRaises(ValueError): render(marker+marker)
        with self.assertRaises(ValueError): render("<!-- learning-view: ../outside -->")
        data["states"][0]["geometry"][0]["x1"] = 120
        with self.assertRaises(ValueError): render(marker)

    def test_index(self):
        entries = catalog()
        self.assertIn("state-trace", entries["aligned-comparison"]["combine"])
        for key, entry in entries.items():
            self.assertEqual(entry["section"], key)
            self.assertIn("## " + key, (LIBRARY / entry["entry"]).read_text(encoding="utf8").splitlines())
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root/"demo").touch()
            base = dict(id="a",entry="demo",example="demo",combine=[])
            for rows in ([base,base],[dict(base,entry="../outside")],[dict(base,combine=["missing"])]):
                (root/"manifest.json").write_text(json.dumps({"patterns":rows}))
                with self.assertRaises(ValueError): catalog(root)

    def test_index_rejects_dangling_or_ambiguous_guide_section(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            row = dict(id="a", entry="guide", section="a", example="guide", combine=[])
            (root / "manifest.json").write_text(json.dumps({"patterns": [row]}))
            for contents in ("## b", "## a\n## a"):
                (root / "guide").write_text(contents)
                with self.assertRaisesRegex(ValueError, "guide section"):
                    catalog(root)
            (root / "guide").write_text("## a")
            self.assertEqual(catalog(root), {"a": row})


if __name__ == "__main__":
    if len(sys.argv)==2:
        fixture(Path(sys.argv[1]))
    else:
        unittest.main()
