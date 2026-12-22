"""Synthetic contrasts. The teacher still checks learner intent and content by reading."""
import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'teach-pro/scripts'))
from learner_profile import check_intent
from next_step import decide
from check_teaching_plan import Anchors
from render_planned_course import render_with_report
import test_intake as fixtures


def choice(**kw):
    return dict(dict(source='learner', at='第二次访谈', choice='project', scope='course',
                     summary='请围绕制作一本画册带我学排版，每次做完一部分'), **kw)


class Entry(unittest.TestCase):
    def setUp(self):
        self.t = fixtures.InterviewTests()
        self.t.setUp()
        self.addCleanup(self.t.doCleanups)
        self.entry = self.t.path_course()

    def check(self):
        return check_intent({}, [self.t.plan], self.t.learner, True)

    def test_topic_without_foundations_or_intent(self):
        t = self.t
        t.plan.pop('stage_id')
        t.plan['course_entry'] = dict(scope='topic', approach='systematic', level='new')
        t.learner.pop('foundations')
        t.learner['outcome'] = '从零学到独立完成一组人像'
        with self.assertRaisesRegex(ValueError, 'ENTRY_SCOPE'):
            t.build()
        t.learner.pop('intent')
        with self.assertRaisesRegex(ValueError, 'INTENT_MISSING'):
            t.build()

    def test_course_versus_current_turn(self):
        intent = self.t.learner['intent']
        intent.update(basis='从零学到独立完成一组人像', sequence=['辨别虚实', '选择对焦', '拍作品'])
        for turn in ['lesson','question','practice','course']:
            intent.update(turn=turn)
            self.assertFalse(self.check())
        intent.update(turn='question', basis='比较景深', sequence=['比较景深'])
        with self.assertRaisesRegex(ValueError, 'ENTRY_SCOPE'):
            self.check()
        self.t.plan['course_entry'] = dict(scope='topic', level='new', approach='systematic')
        self.t.learner.pop('foundations')
        self.assertFalse(self.check())

    def test_systematic_without_interview(self):
        t = self.t
        t.plan['mode'] = 'systematic'
        t.plan_file.write_text(json.dumps(t.plan), encoding='utf8')
        with self.assertRaisesRegex(ValueError, 'INTENT_MISSING'):
            render_with_report(t.source, t.target, require_entry=True)
        manifest = t.source/'course.json'
        data = json.loads(manifest.read_text(encoding='utf8'))
        data.update(intent=t.learner['intent'])
        manifest.write_text(json.dumps(data), encoding='utf8')
        report = render_with_report(t.source, t.target, require_entry=True)[1]
        self.assertFalse(report['intake']['recorded'])
        self.assertEqual(report['entry_review']['teaching'], 'not_performed')
        self.assertIn(data['intent']['basis'],t.read('MISSION.md'))

    def test_compatibility_declarations(self):
        t = self.t
        del self.entry['stages'][0]['capability'], self.entry['first_decision']
        with self.assertRaisesRegex(ValueError,'ENTRY_CAPABILITY'):
            t.build()
        t.learner.pop('intent')
        (t.source/'learner.json').write_text(json.dumps(t.learner), encoding='utf8')
        report = render_with_report(t.source, t.target)[1]
        self.assertEqual('compatibility_only',report['entry_review']['scope'])
        self.assertTrue({'ENTRY_DECISION','ENTRY_CAPABILITY','INTENT_MISSING'} <= {r['code'] for r in report['plan_warnings']})

    def test_skip_and_non_disclosure(self):
        t = self.t
        t.learner['intent'].update(source='skipped', basis='私人待核')
        t.learner['foundations']['areas'] = [dict(name='听辨', source='访谈', status='私人待核')]
        report = t.build()
        self.assertEqual(report['entry_review']['scope'], 'pending')
        self.assertIn('听辨', t.read('LEARNER-PROFILE.md'))
        self.assertNotIn('私人待核', json.dumps(report, ensure_ascii=False)+t.read('index.html'))
        self.assertEqual(report['teaching_plan']['progress'],
                         dict(covered_stages=['share'],learner_evidence='not_assessed'))

    def test_project_evidence(self):
        self.entry['approach'] = 'project'
        for value in ['为了求职','最终能独立出版画册','先看示范再改一处',
                      [choice(source='submitted',submitted=False)],[choice(source='teacher')],[choice(source='default')],[choice(at='')],
                      [choice(choice='systematic')],[choice(scope='share')],
                      [choice(),choice(choice='systematic')],[choice(scope='missing')]]:
            self.t.learner['project_request'] = value
            with self.subTest(value=value),self.assertRaisesRegex(ValueError,'PROJECT_'):
                self.check()
        for value in [[choice()],[choice(source='submitted')],[choice(summary='为了求职')]]:
            self.t.learner['project_request'] = value
            self.assertEqual(self.check()[0]['code'], 'PROJECT_REVIEW')
        self.entry['approach'] = 'systematic'
        self.t.learner['project_request'] = [choice(),choice(choice='systematic', summary='改回系统学习'),
                                             choice(scope='share', summary='这周只跟做一页')]
        report = self.t.build()
        self.assertIn('这周只跟做一页', self.t.read('LEARNER-PROFILE.md'))
        self.assertNotIn('这周只跟做一页', json.dumps(report,ensure_ascii=False))

    def test_review_required_even_when_structural(self):
        t = self.t
        path = next((t.source/'bodies').glob('*.html'))
        html = path.read_text(encoding='utf8')
        path.write_text('<p id="object">欢迎学习</p><p id="relation">练习很重要</p>'
                        '<p id="place">请仔细阅读</p>' + html[html.index('<section'):],encoding='utf8')
        report = t.build()
        self.assertTrue(report['structurally_valid'])
        self.assertEqual(report['teaching_plan']['first_read']['status'],'not_performed')
        self.assertIn('待复核',report['entry_review']['next'])

    def test_inline_and_ancestors(self):
        for style in ('visibility: HIDDEN !important', 'opacity:0.0', 'display:none', 'content-visibility:hidden'):
            page = Anchors(f'<main><article><div style="{style}"><p id="a">abc</p></div></article></main>')
            self.assertTrue(page.ids['a'][0][2])
        self.assertFalse(Anchors('<p style="opacity:0.6" id="a">abc</p>').ids['a'][0][2])


def row(kind, **kw):
    return dict(dict(id='a', source='r1', conditions='新题', kind=kind, observed='阐明依据',
                     task='1', date='2026-01-01', result='correct', actor='learner', help='none'), **kw)


class BrowserDisposition(unittest.TestCase):
    def test_after_steps_still_blocks_or_marks_for_review(self):
        from readability import classify
        report = dict(status='observed')
        row = dict(id='t', roles=['concept'], status='visible', text_digest='new')
        classify([row],report,{'t':'old'})
        self.assertEqual(report['status'],'review')
        classify([dict(row,status='hidden')],report,{'t':'old'})
        self.assertEqual(report['status'],'failed')


class Decisions(unittest.TestCase):
    def state(self, *rows, **opts):
        return decide(dict(needs=[dict(id='a', action='辨音', **opts)],
                           observations=list(rows)))['dependencies'][0]['state']

    def test_no_auto_mastery(self):
        for kind in ('empty','draft','read','viewed','sync','copy','attempt','delivered','demo','choice'):
            self.assertEqual(self.state(row(kind)), 'unknown')
        for field in [dict(actor='tutor'),dict(help='unknown'),dict(result='unknown')]:
            self.assertEqual(self.state(row('application', **field)), 'unknown')
        self.assertEqual(self.state(row('guided')), 'guided')
        self.assertEqual(self.state(row('application',help='hint')), 'guided')

    def test_separate_ability_and_timing(self):
        attempt = row('application',help='access')
        self.assertEqual(self.state(attempt), 'sample')
        for event in [row('delayed', task='2'),row('delayed', date='2026-01-02'),row('transfer')]:
            self.assertEqual(self.state(attempt,event), 'sample')
        extra = row('delayed', task='2',date='2026-01-02')
        self.assertEqual(self.state(attempt,extra), 'ready')
        self.assertEqual(self.state(extra,attempt,recheck=True), 'sample')
        self.assertEqual(self.state(attempt, row('transfer',task='3')), 'ready')
        self.assertEqual(self.state(attempt, row('difficulty')), 'conflict')
        data = dict(needs=[dict(id='a',action='辨音'),dict(id='b',action='独立口述')],
                    observations=[attempt,extra])
        self.assertEqual([d['state'] for d in decide(data)['dependencies']],['ready','unknown'])
        data.update(skip_check=True)
        self.assertIn('跟读',decide(data)['dependencies'][1]['support'])

    def test_work_or_gap(self):
        self.assertEqual(self.state(row('work',verified=True)), 'unknown')
        work = row('work',verified=True,equivalent=True)
        self.assertEqual(self.state(work), 'ready')
        self.assertEqual(self.state(work,safety=True), 'simulate')
        self.assertEqual(self.state(row('attempt', result='gap')), 'gap')
        self.assertEqual(self.state(row('attempt', result='gap'),safety=True,clearance='confirmed'), 'simulate')
        self.assertEqual(self.state(row('work', id='x',verified=True,equivalent=True)), 'unknown')
