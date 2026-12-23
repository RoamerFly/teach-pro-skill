"""Group print-only scene alternatives without discarding hidden reading evidence."""
import os
from pathlib import Path
import sys
import unittest

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "teach-pro/scripts"))
from readability import probe


@unittest.skipUnless(sync_playwright, "requires desktop Playwright")
class PresetReadingTests(unittest.TestCase):
    def test_presets_stay_pending_and_unrelated_hidden_text_is_not_merged(self):
        with sync_playwright() as pw:
            exe = os.getenv('TEACH_PRO_CHROMIUM') or pw.chromium.executable_path
            if not Path(exe).is_file():
                self.skipTest("Chromium unavailable")
            browser = pw.chromium.launch(executable_path=exe)
            page = browser.new_page(offline=True)
            page.set_content("""<main><article class="lesson-body">
              <figure id="trial" class="learning-view" data-model="{}">
                <section data-scene-frame="live"><p>Initial state</p></section>
                <div class="scene-actions"><button>Change</button></div>
                <section data-scene-frame="example" hidden><h4>Second</h4><p>One</p></section>
                <section data-scene-frame="example" hidden><h4>Third</h4><p>Two</p></section>
              </figure>
              <p hidden id="lost">Required premise</p><p>Last paragraph</p>
            </article></main>""")
            view = probe(page, reading=True)
            groups = [i for i in view["issues"] if "preset" in i]
            self.assertEqual([i["preset"] for i in groups], [1, 2])
            self.assertEqual([len(i["fragments"]) for i in groups], [2, 2])
            self.assertEqual(view["fidelity"], "review")
            self.assertTrue(view["incomplete"])
            self.assertTrue(any(i["anchor"] == "lost" and "preset" not in i for i in view["issues"]))
            self.assertNotIn("Required premise", view["text"])
            self.assertIn("Last paragraph", view["text"])
            page.locator("button").evaluate("b => b.disabled = true")
            ordinary = probe(page, reading=True)
            self.assertFalse(any("preset" in i for i in ordinary["issues"]))
            self.assertGreaterEqual(len(ordinary["issues"]), 5)
            page.locator("button").evaluate("b => b.disabled = false")
            page.evaluate("document.querySelectorAll('[hidden]').forEach(e => e.hidden = false)")
            clean = probe(page, reading=True)
            self.assertFalse(clean["incomplete"])
            self.assertIn("Required premise", clean["text"])
            browser.close()
