"""Full lesson coverage, deployment, context and reproducible build checks."""
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
sys.path.insert(0, str(ROOT / 'teach-pro/scripts'))
from build_deep_example import build, LESSON
from check_course import check_course, inspect_html


class LessonDepthTests(unittest.TestCase):
    def test_full_lesson_has_self_contained_teaching_and_one_comprehensive_task(self):
        with tempfile.TemporaryDirectory() as temp:
            course = build(Path(temp) / 'course')
            result = check_course(course)
            self.assertTrue(result['structurally_valid'], result['issues'])
            self.assertEqual(result['pages_checked'], 4)
            # These legacy pages predate explicit question and static feedback markup.
            self.assertCountEqual([(x['file'], x['code']) for x in result['teaching_warnings']], [
                ('practice/entry-assessment.html', 'EXERCISE_QUESTION'),
                ('practice/entry-assessment.html', 'EXERCISE_STATIC_FEEDBACK'),
            ])
            html = (course / 'lessons' / LESSON).read_text(encoding='utf-8')
            page = inspect_html(html)
            self.assertEqual(sum(n.attrs.get('data-exercise') == 'open' for n in page.nodes), 1)
            self.assertEqual(sum(n.tag == 'pre' for n in page.nodes), 1)
            self.assertGreaterEqual(sum(n.tag == 'table' for n in page.nodes), 2)
            self.assertTrue((course / 'assets/agent-loop.js').is_file())
            self.assertNotIn('lesson-meta', html)
            self.assertIn('学习预算', (course / 'COURSE.md').read_text(encoding='utf-8'))
            self.assertNotIn('statistics-campus-example', html)
            for name in ('COURSE.md', 'MISSION.md', 'ROADMAP.md', 'LEARNER-PROFILE.md', 'RESOURCES.md'):
                self.assertNotIn('校园消费', (course / name).read_text(encoding='utf-8'))
            self.assertFalse((course / 'learner-submissions').exists())

    def test_builder_preserves_existing_workspace(self):
        with tempfile.TemporaryDirectory() as temp:
            output = Path(temp) / 'course'
            output.mkdir(); marker = output / 'keep.txt'; marker.write_text('preserve')
            with self.assertRaises(ValueError): build(output)
            self.assertEqual(marker.read_text(), 'preserve')


if __name__ == '__main__': unittest.main()
