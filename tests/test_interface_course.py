"""First real topic regenerated with the shared Skill templates and a local prototype."""
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
sys.path.insert(0, str(ROOT / 'teach-pro/scripts'))
from build_interface_course import build, LESSON
from check_course import check_course


class InterfaceCourseTests(unittest.TestCase):
    def test_complete_first_lesson_and_roadmap_preserve_teaching_and_empty_answers(self):
        with tempfile.TemporaryDirectory() as temp:
            root = build(Path(temp) / 'course')
            result = check_course(root)
            self.assertTrue(result['structurally_valid'], result['issues'])
            self.assertEqual(result['pages_checked'], 4)
            self.assertEqual(result['assessment_counts'], {'choice': 0, 'open_inputs': 3})
            self.assertEqual(result['teaching_warnings'], [])
            self.assertEqual([p.name for p in (root / 'lessons').glob('*.html')], [LESSON])
            text = (root / 'lessons' / LESSON).read_text(encoding='utf-8')
            self.assertIn('data-interactive="window-behavior"', text)
            self.assertIn('data-save-key="lesson-0001-ui-design-answer"', text)
            self.assertIn('data-save-key="lesson-0001-ui-observation"', text)
            self.assertIn('data-interactive="search-flow"', text)
            self.assertIn('id="window-example"', text)
            self.assertIn('id="save-recover"', text)
            self.assertIn('交互设计是什么，怎样分析一次交互？', text)
            self.assertIn('交互设计系统学习：概念、原理与案例', (root / 'index.html').read_text(encoding='utf-8'))
            self.assertNotIn('点关闭后，软件去了哪里？', text)
            # The window example is supplementary; core teaching crosses tasks.
            main = text.split('<section id="window-example"')[0]
            for term in ('User Interface', 'Interaction Design', 'User Experience', '任务流程', '空状态', '保存草稿'):
                self.assertIn(term, main)
            self.assertIn('lesson-0001-search-observation', text)
            self.assertFalse((root / 'learner-submissions').exists())
            self.assertFalse((root / 'learner-chats').exists())
            self.assertIn('阶段6', (root / 'ROADMAP.md').read_text(encoding='utf-8'))
            for name in ('COURSE.md', 'MISSION.md', 'LEARNER-PROFILE.md', 'NOTES.md', 'RESOURCES.md', 'index.html', 'settings.html'):
                text = (root / name).read_text(encoding='utf-8')
                self.assertNotIn('statistics-campus-example', text)
                self.assertNotIn('校园消费', text)

    def test_personal_profile_uses_only_supplied_information_and_never_overwrites(self):
        with tempfile.TemporaryDirectory() as temp:
            root = build(Path(temp) / 'course', learner={'foundation': '没有系统学过', 'time': '每天一小时'})
            profile = (root / 'LEARNER-PROFILE.md').read_text(encoding='utf-8')
            self.assertIn('每天一小时', profile)
            self.assertIn('自述', profile)
            self.assertIn('待验证', profile)
            with self.assertRaises(ValueError): build(root)
            self.assertEqual((root / 'LEARNER-PROFILE.md').read_text(encoding='utf-8'), profile)


if __name__ == '__main__': unittest.main()
