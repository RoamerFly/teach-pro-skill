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
    def test_quiz_follows_only_one_public_stem_and_keeps_answers_private(self):
        with sync_playwright() as pw:
            exe = os.getenv('TEACH_PRO_CHROMIUM') or pw.chromium.executable_path
            if not Path(exe).is_file():
                self.skipTest("Chromium unavailable")
            browser = pw.chromium.launch(executable_path=exe)
            page = browser.new_page(offline=True)
            page.set_content("""<main><article>
              <section id="q" data-quiz data-save-key="trial">
                <p data-homework-question>Which line?</p><label>PRIVATE</label>
                <div data-quiz-feedback hidden>ANSWER</div>
              </section><p id="later">Next</p>
            </article><dialog data-homework-dialog></dialog></main>""")
            def rows():
                return probe(page, items=[dict(id='q', roles=['question']), dict(id='later', roles=['example'])])
            self.assertEqual(rows()[0]['text'], 'Which line?')
            page.locator('#q').evaluate("e=>e.setAttribute('data-private','')")
            self.assertEqual(rows()[0]['status'], 'hidden')
            page.locator('#q').evaluate("""e=>{
                e.removeAttribute('data-private')
                e.insertAdjacentHTML('beforebegin','<div class="homework-entry"><section class="homework-question"><p>Which line?</p></section></div>')
                document.querySelector('dialog').append(e)
            }""")
            self.assertEqual([r['status'] for r in rows()], ['visible', 'visible'])
            self.assertEqual(rows()[0]['text'], 'Which line?')
            page.locator('.homework-entry p').evaluate('e=>e.hidden=true')
            self.assertEqual(rows()[0]['status'], 'hidden')
            page.locator('.homework-entry').evaluate('e=>e.after(e.cloneNode(true))')
            self.assertEqual([r['status'] for r in rows()], ['missing', 'visible'])
            self.assertNotRegex(probe(page, reading=True)['text'], 'PRIVATE|ANSWER')
            browser.close()

    def test_first_figure_measures_scaled_text_and_caption_from_page_start(self):
        with sync_playwright() as pw:
            exe = os.getenv('TEACH_PRO_CHROMIUM') or pw.chromium.executable_path
            if not Path(exe).is_file():
                self.skipTest("Chromium unavailable")
            browser = pw.chromium.launch(executable_path=exe)
            page = browser.new_page(offline=True, viewport=dict(width=800, height=650))
            page.set_content("""<main><article class="lesson-body">
              <figure hidden><svg></svg></figure>
              <figure id="diagram" style="width:320px; overflow:auto; margin-top:500px">
                <svg width="400" viewBox="0 0 200 100"><text x="25" y="50" font-size="12">A</text></svg>
                <figcaption>Caption</figcaption></figure>
              <figure><svg></svg></figure></article></main>""")
            page.evaluate('scrollTo(0,40)')
            bottom = page.locator('#diagram').evaluate('el=>Math.ceil(el.getBoundingClientRect().bottom+scrollY)')
            media = probe(page, reading=True)['media']
            measured = [m for m in media if 'firstFigure' in m]
            self.assertEqual([m['anchor'] for m in measured], ['diagram'])
            self.assertEqual(measured[0]['firstFigure'],
                             dict(bottomPx=bottom, viewportPx=650, overflowX=80, minSvgTextPx=24))
            self.assertEqual(page.evaluate('scrollY'), 40)
            browser.close()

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
