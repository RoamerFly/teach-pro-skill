import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

SKILL = Path(__file__).resolve().parents[1] / 'teach-pro'
sys.path.insert(0, str(SKILL / 'scripts'))
from render_planned_course import render_with_report
from check_course import check_course
from upgrade_assets import upgrade, rollback


class InterviewTests(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        root = Path(work.name)
        self.source = root / 'author'
        self.target = root / 'course'
        shutil.copytree(SKILL / 'references/examples/recipe-ratios', self.source)
        self.plan_file = next((self.source / 'lesson-plans').glob('*.json'))
        self.plan = json.loads(self.plan_file.read_text(encoding='utf8'))
        self.learner = dict(background='学过除法', purpose='私有用途', outcome='独立换算',
                            availability='每次 10 分钟', session_minutes=10, pace='长期跟学',
                            preferences='喜欢看图', adaptation='先按杯数对照，再换人数复核')

    def build(self):
        (self.source / 'learner.json').write_text(json.dumps(self.learner), encoding='utf8')
        self.plan_file.write_text(json.dumps(self.plan), encoding='utf8')
        return render_with_report(self.source, self.target, coaching=True)[1]

    def read(self, name):
        return (self.target / name).read_text(encoding='utf8')

    def test_private_interview_and_distinct_evidence(self):
        self.plan['starting_point']['self_report'] = ['会做饮料']
        report = self.build()
        self.assertEqual(report['intake'], dict(recorded=True, pending=[], session_limit_checked=True))
        profile = self.read('LEARNER-PROFILE.md')
        for text in ['学过除法','从均分的直觉开始','会做饮料','每次 10 分钟','先按杯数对照','已有表现证据\n- 暂无记录']:
            self.assertIn(text, profile)
        self.assertIn('喜欢看图', self.read('NOTES.md'))
        self.assertIn('私有用途', self.read('MISSION.md'))
        self.assertIn('9 分钟', self.read('ROADMAP.md'))
        self.assertNotIn('私有用途', json.dumps(report, ensure_ascii=False))
        self.assertFalse((self.target / 'learner.json').exists())
        for file in self.target.rglob('*.html'):
            self.assertNotIn('私有用途', file.read_text(encoding='utf8'))

    def test_time_must_be_accounted_for(self):
        with self.assertRaisesRegex(ValueError, 'learner.json'):
            render_with_report(self.source, self.target, coaching=True)
        del self.learner['availability']
        with self.assertRaisesRegex(ValueError, 'availability'):
            self.build()
        self.learner['availability'] = None
        with self.assertRaisesRegex(ValueError, 'session_minutes'):
            self.build()
        self.learner['session_minutes'] = None
        report = self.build()
        self.assertEqual(report['intake']['pending'], ['availability'])
        self.assertIn('可用时间：待确认', self.read('LEARNER-PROFILE.md'))

    def test_legacy_sources_warn_and_keep_working(self):
        report = render_with_report(self.source, self.target)[1]
        self.assertFalse(report['intake']['recorded'])
        self.assertIn('INTAKE_MISSING', [w['code'] for w in report['plan_warnings']])

    def test_flexible_time_and_skipped_fields(self):
        self.learner.update(availability='每周约两小时，时间不固定', session_minutes=None, preferences=None)
        report = self.build()
        self.assertFalse(report['intake']['session_limit_checked'])
        self.assertEqual(report['intake']['pending'], ['preferences'])
        self.assertIn('每周约两小时', self.read('ROADMAP.md'))
        self.assertNotIn('单次安排上限', self.read('LEARNER-PROFILE.md'))

    def test_budget_split_preserves_depth_and_is_checked_again(self):
        self.learner.update(availability='单次 5 分钟', session_minutes=5)
        with self.assertRaisesRegex(ValueError, '超出单次'):
            self.build()
        budget = self.plan['budget']
        budget['sessions'] = [dict(minutes=6, stop='算出每杯用量'), dict(minutes=3, stop='完成五杯换算')]
        with self.assertRaisesRegex(ValueError, '超出单次'):
            self.build()
        budget['sessions'][0]['minutes'] = 5
        with self.assertRaisesRegex(ValueError, 'PLAN_SESSIONS'):
            self.build()
        self.assertFalse(self.target.exists())
        budget['sessions'][1]['minutes'] = 4
        self.build()
        self.assertIn('第 2 次：4 分钟 · 完成五杯换算', self.read('ROADMAP.md'))
        self.assertIn('算出每杯用量', self.read(self.plan['page']))
        budget['sessions'].pop()
        (self.target / 'lesson-plans' / self.plan_file.name).write_text(json.dumps(self.plan), encoding='utf8')
        self.assertIn('PLAN_SESSIONS', [i['code'] for i in check_course(self.target)['issues']])

    def test_old_course_copy_controls_upgrade_together(self):
        self.build()
        files = ['course.js', 'tutor.js', 'tutor-markdown.js', 'style.css']
        profile = self.read('LEARNER-PROFILE.md')
        for name in files:
            (self.target / 'assets' / name).write_bytes(b'legacy')
        self.assertCountEqual(upgrade(self.target)['files'], files)
        backup = upgrade(self.target, apply=True)['backup']
        for name in files:
            self.assertEqual((self.target / 'assets' / name).read_bytes(), (SKILL / 'assets' / name).read_bytes())
        rollback(self.target, backup)
        for name in files:
            self.assertEqual((self.target / 'assets' / name).read_bytes(), b'legacy')
        self.assertEqual(self.read('LEARNER-PROFILE.md'), profile)

    def test_untrusted_metadata_rejected(self):
        for key, value in [('adaptation',' '), ('purpose',{}), ('session_minutes',True), ('session_minutes',0)]:
            with self.subTest(key=key):
                original = self.learner[key]
                self.learner[key] = value
                with self.assertRaisesRegex(ValueError, key):
                    self.build()
                self.learner[key] = original
        self.plan['mode'] = 'systematic'
        with self.assertRaisesRegex(ValueError, 'long-term'):
            self.build()
