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
        self.learner = dict(background='学过除法', purpose='私有用途',
                            intent=dict(source='learner', turn='lesson', basis='只想学会独立换算', sequence=['按份数换算']), outcome='独立换算',
                            availability='每次 10 分钟', session_minutes=10, pace='长期跟学',
                            preferences='喜欢看图', adaptation='先按杯数对照，再换人数复核')

    def build(self):
        (self.source / 'learner.json').write_text(json.dumps(self.learner), encoding='utf8')
        self.plan_file.write_text(json.dumps(self.plan), encoding='utf8')
        return render_with_report(self.source, self.target, coaching=True)[1]

    def read(self, name):
        return (self.target / name).read_text(encoding='utf8')

    def test_focused_lesson_uses_local_question(self):
        self.path_course()
        self.assertNotIn('领域全貌', self.build()['entry_review']['next'])

    def test_sample_navigation_names_topics_and_keeps_the_exercise_question(self):
        self.build()
        body = self.read(self.plan['page'])
        for chapter in self.plan['chapters']:
            label = chapter['title']
            self.assertIn(f'<h2>{label}</h2>', body)
            self.assertIn(f'#{chapter["anchor"].lstrip("#")}">{label}</a>', self.read('index.html'))
            self.assertNotIn('？', label)
        self.assertIn('要称多少克糖？', body)

    def test_chapter_titles_and_legacy_labels_use_the_authors_words(self):
        left, right = self.plan['chapters']
        left['question'] = '旧目录文字'
        left['title'] = '比例与用量 <示意>'
        right['question'] = right.pop('title') + '？'
        self.assertTrue(self.build()['structurally_valid'])
        for page in ('index.html', self.plan['page']):
            text = self.read(page)
            self.assertIn('比例与用量 &lt;示意&gt;', text)
            self.assertIn(right['question'], text)
            self.assertNotIn('旧目录文字', text)
        self.assertIn('aria-label="章节目录"', self.read('index.html'))
        body = (self.source / 'bodies' / Path(self.plan['page']).name).read_text(encoding='utf8')
        self.assertIn(body.strip(), self.read(self.plan['page']))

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

    def path_course(self):
        self.learner['intent']['breadth'] = 'focused'
        self.learner.update(purpose='为餐饮求职准备', preferences='先看图解和完整示范',
                            foundations=dict(domain='没有学过配比', support='会用电子表格', level='new'))
        self.learner['intent'].update(basis='从平均分开始，进而独立调整配方', sequence=['均分', '调整配方'])
        body = next((self.source / 'bodies').glob('*.html'))
        body.write_text('<p id="object">两个人分一壶茶，怎样让每个人都喝到相同的量？</p>'
                        '<p id="relation">同一壶茶分给越多人，每人分到的就越少。</p>'
                        '<p id="place">先弄清一个人分到多少，才能反推聚餐需要几壶茶。</p>'
                        + body.read_text(encoding="utf8"), encoding="utf8")
        self.plan['stage_id'] = 'share'
        self.plan['course_entry'] = entry = dict(
            scope='path', level='new', approach='systematic',
            stages=[dict(id='share', title='均分与换算', capability='求每份用量', requires=[]),
                    dict(id='apply', title='调整配方', capability='核对换算后的用量', requires=['share'])],
            first_decision='#per-cup', orientation=dict(object='#object', relationship='#relation', place='#place'),
            bridges=[dict(concept_id='unit', anchor='#object')])
        return entry

    def test_new_course_requires_entry_legacy_reports_gap(self):
        del self.plan['course_entry']
        with self.assertRaisesRegex(ValueError, 'ENTRY_MISSING'):
            self.build()
        self.assertFalse(self.target.exists())
        with self.assertRaisesRegex(ValueError, 'ENTRY_MISSING'):
            render_with_report(self.source, self.target)
        (self.source / 'learner.json').unlink()  # Old author input with no intake.
        report = render_with_report(self.source, self.target)[1]
        self.assertIn('ENTRY_MISSING', [w['code'] for w in report['plan_warnings']])
        self.assertIn('ENTRY_MISSING', [i['code'] for i in check_course(self.target, require_entry=True)['issues']])

    def test_course_roadmap_keeps_support_separate(self):
        entry = self.path_course()
        report = self.build()
        self.assertEqual(report['teaching_plan']['course_entry']['level'], entry['level'])
        self.assertIn('调整配方（先学均分与换算）', self.read('ROADMAP.md'))
        self.assertIn('辅助能力：会用电子表格', self.read('LEARNER-PROFILE.md'))
        for text in [json.dumps(report, ensure_ascii=False), self.read('index.html'),
                     self.read('lessons/0001-scale-a-recipe.html')]:
            self.assertNotIn('电子表格', text)

    def test_goal_and_preferences_do_not_imply_project(self):
        entry = self.path_course()
        entry['approach'] = 'project'
        del entry['orientation']
        with self.assertRaisesRegex(ValueError, 'project_request'):
            self.build()
        self.learner['project_request'] = [dict(source='learner', at='访谈第二轮', scope='course', choice='project', summary='我想围绕开一家小店来学')]
        self.build()

    def test_domain_level_cannot_be_upgraded_by_tool_fluency(self):
        entry = self.path_course()
        entry['level'] = 'familiar'
        del entry['orientation']
        with self.assertRaisesRegex(ValueError, '目标领域起点'):
            self.build()
        del self.learner['foundations']
        with self.assertRaisesRegex(ValueError, 'foundations'):
            self.build()
        self.learner['foundations'] = dict(level='familiar', domain='学过均分', support='会心算')
        self.build()

    def test_topic_cannot_replace_a_recorded_learning_path(self):
        self.path_course()
        self.plan['course_entry'] = dict(scope='topic', level='new', approach='systematic')
        with self.assertRaisesRegex(ValueError, 'path'):
            self.build()

    def test_cannot_jump_over_an_intermediate_stage(self):
        entry = self.path_course()
        entry['stages'].append(dict(id='shop', title='独立定价', capability='独立确定售价', requires=['apply']))
        manifest = self.source / 'course.json'
        data = json.loads(manifest.read_text(encoding='utf8'))
        first = data['lessons'][0]['id']
        second = first.replace('0001-', '0002-')
        data['lessons'].append(dict(data['lessons'][0], id=second))
        manifest.write_text(json.dumps(data), encoding='utf8')
        body = self.source / 'bodies' / (first + '.html')
        body.with_name(second + '.html').write_text(
            body.read_text(encoding='utf8').replace('0001', '0002'), encoding='utf8')
        following = dict(self.plan, stage_id='shop', lesson_id=second, page='lessons/' + second + '.html')
        del following['course_entry']
        file = self.plan_file.with_name(second + '.json')
        file.write_text(json.dumps(following), encoding='utf8')
        with self.assertRaisesRegex(ValueError, 'ENTRY_ORDER'):
            self.build()
        following['stage_id'] = 'apply'
        file.write_text(json.dumps(following), encoding='utf8')
        self.build()

    def test_first_stage_and_prerequisites(self):
        entry = self.path_course()
        self.plan['stage_id'] = 'apply'
        with self.assertRaisesRegex(ValueError, 'ENTRY_ORDER'):
            self.build()
        self.plan['stage_id'] = 'share'
        entry['stages'][0]['requires'] = ['apply']
        with self.assertRaisesRegex(ValueError, 'ENTRY_ORDER'):
            self.build()
        entry['stages'][0]['requires'] = []
        del entry['bridges']
        with self.assertRaisesRegex(ValueError, 'ENTRY_BRIDGE'):
            self.build()
        del entry['orientation']
        with self.assertRaisesRegex(ValueError, 'ENTRY_ORIENTATION'):
            self.build()

    def test_bridge_explains_which_edit_the_author_needs(self):
        entry = self.path_course()
        for key, reason in [('scale', '已有先修'), ('unit', '铺垫重复'), ('other', '概念 ID')]:
            with self.subTest(key=key):
                entry['bridges'][1:] = [dict(concept_id=key, anchor='#relation')]
                with self.assertRaisesRegex(ValueError, reason) as result:
                    self.build()
                self.assertIn('bridges[1]', str(result.exception))
        entry['bridges'].clear()
        with self.assertRaisesRegex(ValueError, '请补上'):
            self.build()

    def test_container_with_no_explanation_before_concept_is_not_a_bridge(self):
        entry = self.path_course()
        body = next((self.source / 'bodies').glob('*.html'))
        markup = body.read_text(encoding='utf8')
        markup = markup.replace('<p id="per-cup">', '<div id="outer"><p id="per-cup">')
        markup = markup.replace('</section>', '</div></section>', 1)
        body.write_text(markup, encoding='utf8')
        entry['bridges'][0]['anchor'] = '#outer'
        with self.assertRaisesRegex(ValueError, 'ENTRY_ORDER'):
            self.build()

    def test_intro_and_bridge_need_real_visible_explanations(self):
        entry = self.path_course()
        for fragment, code in [('#per-cup', 'ENTRY_ORDER'), ('#try', 'PLAN_ANSWER_TEACHING'),
                               ('#missing', 'PLAN_ANCHOR')]:
            with self.subTest(fragment=fragment), self.assertRaisesRegex(ValueError, code):
                entry['bridges'][0]['anchor'] = fragment
                self.build()
        entry['bridges'][0]['anchor'] = '#object'
        entry['orientation']['place'] = '#object'
        with self.assertRaisesRegex(ValueError, 'ENTRY_ORIENTATION'):
            self.build()
        entry['orientation']['place'] = '#batch-example'
        self.plan['concepts'][0]['depth'] = 3
        with self.assertRaisesRegex(ValueError, 'ENTRY_ORDER'):
            self.build()
        entry['orientation']['place'] = '#place'
        body = next((self.source / 'bodies').glob('*.html'))
        body.write_text(body.read_text(encoding='utf8').replace('id="place"', 'hidden id="place"'), encoding='utf8')
        with self.assertRaisesRegex(ValueError, 'PLAN_STATIC'):
            self.build()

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
