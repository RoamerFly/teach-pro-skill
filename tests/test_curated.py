"""Keep transferable examples usable through the normal local author protocol."""
import json
from pathlib import Path
import sys
import tempfile
import unittest

SKILL = Path(__file__).resolve().parents[1] / "teach-pro"
sys.path.insert(0, str(SKILL / "scripts"))
from design_patterns import lookup
from local_components import assemble


class CuratedExamples(unittest.TestCase):
    def test_lookup_and_course_assembly(self):
        gallery = SKILL / "template-library" / "showcases"
        for case in sorted((gallery / "curated").iterdir()):
            with self.subTest(case=case.name), tempfile.TemporaryDirectory() as output:
                meta = json.loads((case / "component.json").read_text("utf8"))
                self.assertTrue(any(e.get("curated", "").endswith(case.name + "/component.json")
                                    for e in lookup([meta["mechanism"]])))
                def read(name):
                    prefix = "components/" + case.name + "/"
                    self.assertTrue(name.startswith(prefix))
                    return (case / name[len(prefix):]).read_text("utf8")
                markup = " ".join(f"<!-- component: {case.name} {instance} -->" for instance in ("first", "second"))
                body, styles, scripts = assemble(markup, read, output)
                self.assertIn('id="first"', body)
                self.assertIn('id="second"', body)
                self.assertEqual(scripts.count("<script"), 1)
                self.assertEqual(styles.count("<link"), 1)
                asset = Path(output) / "assets" / "components" / case.name / "component.js"
                self.assertEqual(asset.read_text("utf8"), (case / "component.js").read_text("utf8"))
                preview = (case / "demo.html").read_text("utf8")
                self.assertIn((case / "fragment.html").read_text("utf8").replace("{{instance}}", "reference"), preview)

