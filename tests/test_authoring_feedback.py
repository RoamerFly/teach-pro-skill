import tempfile
from pathlib import Path
import unittest
import sys

SKILL = Path(__file__).resolve().parents[1] / "teach-pro"
sys.path.insert(0, str(SKILL / "scripts"))
from check_course import exercise_warnings, inspect_html
from render_planned_course import render_with_report


class AuthoringFeedbackTests(unittest.TestCase):
    def test_legacy_id_and_legacy_feedback_are_located(self):
        page = inspect_html("""
          <div data-quiz data-correct-answer="k1">
            <label><input type="radio" name="q" value="k1" data-correct="true">Visible answer</label>
            <label><input type="radio" name="q" value="k2" data-explanation="Legacy reason">Wrong</label>
            <label><input type="radio" name="q" value="k3">Wrong too</label>
            <button data-quiz-submit>Check</button><div data-quiz-feedback></div>
          </div>
        """)
        self.assertEqual(page.issues, [])
        self.assertEqual([(line, code) for line, code, _ in page.authoring_warnings], [
            (2, "QUIZ_ANSWER_LABEL"), (4, "QUIZ_FEEDBACK_ATTRIBUTE"), (5, "QUIZ_WRONG_REASON"),
        ])

    def test_author_numbers_warn_and_content_numbers_stay(self):
        page = inspect_html("""
          <ol data-toc>
            <li><a href="#sequence">01　Steps</a></li>
            <li><a href="#year">2026 年报告</a></li>
            <li><a href="#decimal">3.14 与圆周率</a></li>
          </ol>
          <section id="sequence"><h2>01　<strong>Steps</strong></h2></section>
          <section id="year"><h2>2026 年报告</h2></section>
          <section id="decimal"><h2>3.14 与圆周率</h2></section>
        """)
        self.assertEqual([(line, code) for line, code, _ in page.authoring_warnings], [
            (3, "OUTLINE_NUMBER_PREFIX"), (7, "OUTLINE_NUMBER_PREFIX"),
        ])

    def test_formal_questions_require_scoped_folded_feedback(self):
        page = inspect_html("""
          <section>
            <section data-exercise="open"><p data-homework-question>First prompt</p>
              <div class="answer">Visible answer</div>
            </section>
            <section data-exercise="open" aria-describedby="missing"><p>Second prompt</p></section>
            <details class="answer"><summary>Both answers</summary>Shared</details>
          </section>
        """)
        codes = [code for _, code, _ in exercise_warnings(page)]
        self.assertCountEqual(codes, ["EXERCISE_STATIC_FEEDBACK", "EXERCISE_STATIC_FEEDBACK",
                                    "EXERCISE_QUESTION", "EXERCISE_FEEDBACK_EXPOSED",
                                    "EXERCISE_SHARED_FEEDBACK"])

    def test_explicit_and_external_questions_keep_independent_fallback(self):
        page = inspect_html("""
          <p id="diagram">Read the diagram.</p>
          <section data-exercise="open" aria-describedby="diagram">
            <details data-homework-feedback><summary>Check question 1</summary>First answer</details>
          </section>
          <section data-exercise="open"><p data-homework-question>Second prompt</p>
            <details class="answer"><summary>Check question 2</summary>Second answer</details>
          </section>
        """)
        self.assertEqual(list(exercise_warnings(page)), [])

    def test_renderer_returns_the_strict_report(self):
        with tempfile.TemporaryDirectory() as scratch:
            target = Path(scratch) / 'course'
            created, report = render_with_report(SKILL / 'references/examples/recipe-ratios', target)
            self.assertEqual(created, target.absolute())
            self.assertTrue(report['structurally_valid'])
            self.assertIn('teaching_plan', report)
            self.assertTrue((created / 'index.html').is_file())


if __name__ == '__main__':
    unittest.main()
