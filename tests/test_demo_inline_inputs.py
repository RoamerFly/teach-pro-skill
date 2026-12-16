import re
import json
import tempfile
import sys
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'teach-pro/scripts'))
from check_course import inspect_html, check_course
sys.path.insert(0, str(ROOT / 'tests/helpers'))
import archived_course


class UIInputTests(unittest.TestCase):
    def test_each_lesson_has_distinct_practice_and_question_keys(self):
        files = list((ROOT / 'example/showcase/modern-ui-ux-handbook/lessons').glob('*.html'))
        self.assertEqual(len(files), 86)
        seen = set()
        for file in files:
            text = file.read_text(encoding='utf-8')
            keys = re.findall(r'<textarea[^>]*data-save-key="([^"]+)"', text)
            self.assertGreaterEqual(len(keys), 2, file.name)
            self.assertEqual(len(set(keys)), len(keys), file.name)
            self.assertFalse(seen.intersection(keys), file.name)
            seen.update(keys)
            self.assertRegex(text, r'<p data-homework-question>[^<]+')


@unittest.skipUnless(archived_course.available(), 'Optional compatibility fixture requires local Git history')
class DemoInlineInputTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        temp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(temp.cleanup)
        cls.course = archived_course.extract(temp.name)

    def test_all_four_lessons_are_valid_without_grouped_footer_answers(self):
        report = check_course(self.course)
        self.assertTrue(report['structurally_valid'], report['issues'])
        self.assertFalse(report['visual_warnings'], report['visual_warnings'])
        for file in (self.course / 'lessons').glob('*.html'):
            text = file.read_text(encoding='utf-8')
            page = inspect_html(text)
            footer = next(n for n in page.nodes if n.attrs.get('id') == 'learning-input')
            self.assertEqual(sum(n.tag == 'textarea' for n in footer.descendants()), 1)
            self.assertIn('本课疑难记录', text)
            self.assertNotIn('课末证据框', text)

    def test_pre_migration_ids_and_keys_survive(self):
        for file in (self.course / 'lessons').glob('*.html'):
            baseline = json.loads((ROOT / 'tests/fixtures/demo-input-keys.json').read_text(encoding='utf-8'))[file.name]
            after = file.read_text(encoding='utf-8')
            for attribute in ('id', 'data-save-key'):
                pattern = attribute + r'="([^"]+)"'
                self.assertLessEqual(set(baseline[attribute]), set(re.findall(pattern, after)))

    def test_open_cards_have_individual_answer_fields(self):
        for file in (self.course / 'lessons').glob('*.html'):
            page = inspect_html(file.read_text(encoding='utf-8'))
            for node in page.nodes:
                if 'exercise-card' not in (node.attrs.get('class') or '').split(): continue
                children = list(node.descendants())
                if any('data-quiz' in n.attrs for n in children): continue
                self.assertTrue(any(n.tag == 'textarea' and n.attrs.get('data-save-key') for n in children), (file.name, node.line))

if __name__ == '__main__': unittest.main()
