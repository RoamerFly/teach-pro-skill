"""Check links between public teaching, private intent and future stages."""
import json
import os
import time
import unittest

import test_intake as fixtures
from check_course import check_course
from readability import audit, targets
from render_planned_course import render_with_report
from learner_profile import check_field_title


class FieldMapTests(unittest.TestCase):
    def setUp(self):
        self.t = t = fixtures.InterviewTests()
        t.setUp()
        self.addCleanup(t.doCleanups)
        self.entry = entry = t.path_course()
        t.learner['intent'].update(breadth='field', basis='私人范围：系统学习餐饮设计')
        self.manifest = t.source / 'course.json'
        self.course = json.loads(self.manifest.read_text(encoding='utf8'))
        self.course.update(title='餐饮设计 · 从备料到用餐空间', subject='餐饮设计')
        self.course['lessons'][0]['title'] = '认识餐饮设计中的用量和空间'
        self.manifest.write_text(json.dumps(self.course), encoding='utf8')
        body = next((t.source / 'bodies').glob('*.html'))
        partial = body.read_text(encoding='utf8').replace('<p id="place">',
            '<p id="compare">安排座位还得看通道和桌子的形状，杯数相同的两桌未必能坐同样多的人。</p>'
            '<p id="place">', 1).replace('</section>',
            '<p id="back">估算消耗可按份换算。排座还要看空间，先在平面图上摆一次桌椅。</p></section>', 1)
        partial = partial.replace('<p id="relation">', '<p id="basis">把一壶平均分，每个人得到的一份就是人均用量。备料时要分清总量和人均量。</p><p id="relation">')
        t.plan['concepts'][0]['teaching_anchor'] = '#basis'
        body.write_text(partial, encoding='utf8')
        self.body = body
        entry['stages'].append(dict(id='room', title='规划座位', requires=[], capability='排出可通行的桌椅布局'))
        self.field = entry['landscape'] = dict(
            overview='#relation', contrast='#compare', transfer='#back', later='按场地需求再学照明',
            foundations=[dict(concept_id='unit', distinction='#relation')],
            areas=[dict(name='用量与配比', question='怎样备料？', stages=['share','apply'], intro='#basis'),
                   dict(name='座位与动线', question='怎样放置桌椅？', stages=['room'], intro='#compare')])

    def legacy(self):
        del self.field['foundations']
        for area in self.field['areas']:
            del area['intro']

    def test_field_first_read_locates_early_application_without_blocking(self):
        self.t.plan['concepts'][0]['depth'] = 3
        report = self.t.build()
        self.assertTrue(report['structurally_valid'])
        cue = report['entry_review']['next']
        self.assertIn('#basis', cue)
        self.assertNotIn('#per-cup', cue)
        self.assertEqual(report['teaching_plan']['first_read']['status'], 'not_performed')
        self.assertEqual(report['teaching_plan']['first_read']['next'], cue)

    def test_field_explanation_before_overview_is_expected(self):
        cue = self.t.build()['entry_review']['next']
        self.assertIn('领域全貌', cue)
        self.assertNotIn('#basis', cue)

    def test_cluster_uses_first_occurrences_not_plan_length(self):
        self.t.plan['concepts'][0]['name'] = '总量、人均量与余量'
        original = self.body.read_text(encoding='utf8')
        for suffix, expected in [('<strong>余量</strong>留待下次。', True),
                                 ('</p><p>算清余量。再对照总量、人均量与余量。', False),
                                 ('<span hidden>余量</span>', False)]:
            with self.subTest(suffix=suffix):
                self.body.write_text(original.replace('总量和人均量。', '总量和人均量。' + suffix), encoding='utf8')
                self.t.target = self.t.target.parent / ('trial-' + str(len(suffix)))
                result = self.t.build()
                self.assertTrue(result['structurally_valid'])
                cue = result['entry_review']['next']
                self.assertEqual('同段集中命名，复读#basis' in cue, expected)
                self.assertNotIn('余量', cue)

    def test_unplanned_definitions_in_public_body_only(self):
        terms = '明暗之差称为<strong>反差</strong>。画面范围叫作取景范围。清晰的纵深范围叫景深。'
        revised = self.body.read_text(encoding='utf8').replace('<p id="basis">',
            f'<p id="public">{terms}</p><p id="hidden" hidden>{terms}</p>'
            '<p id="pair">约定的长度叫一尺，十分之一称为一寸。</p><p id="basis">')
        self.body.write_text(revised, encoding='utf8')
        cue = self.t.build()['entry_review']['next']
        self.assertIn('同段集中命名，复读#public。', cue)
        for hidden in ('#hidden', '#pair', '景深'):
            self.assertNotIn(hidden, cue)

    def test_existing_knowledge_and_explicit_projects_keep_their_own_entry(self):
        self.t.plan['concepts'][0]['depth'] = 3
        self.entry['level'] = self.t.learner['foundations']['level'] = 'familiar'
        self.assertNotIn('领域全貌', self.t.build()['entry_review']['next'])
        self.entry['level'] = self.t.learner['foundations']['level'] = 'new'
        self.entry['approach'] = 'project'
        self.t.learner['project_request'] = [dict(source='learner', at='第一次访谈', scope='course',
                                                  choice='project', summary='围绕这次家宴边做边学')]
        self.t.target = self.t.target.parent/'project'
        self.assertNotIn('领域全貌', self.t.build()['entry_review']['next'])

    def test_field_is_visible_without_leaking_or_promoting_a_future_stage(self):
        t = self.t
        report = t.build()
        page = t.read('index.html')
        self.assertIn('href="#field-map"', page)
        self.assertIn('<h2>学习方向</h2>', page)
        for s in ['怎样放置桌椅？','用量与配比','规划座位','按场地需求再学照明']:
            self.assertIn(s, page)
            self.assertIn(s, t.read('ROADMAP.md'))
        self.assertNotIn('私人范围', page + json.dumps(report, ensure_ascii=False))
        areas = report['teaching_plan']['field_review']['areas']
        self.assertEqual([a['with_lessons'] for a in areas], [['share'], []])
        self.assertEqual([a['planned'] for a in areas], [['share','apply'], ['room']])
        self.assertIn('排出可通行的桌椅布局', page)
        # Match the preview CLI when the OS aliases the temporary directory.
        root = t.target.resolve()
        lesson = next((root/'lessons').glob('*.html'))
        points = {x['id']:x['roles'] for x in targets(root, lesson)}
        self.assertIn('field_overview', points['relation'])
        self.assertIn('field_transfer', points['back'])
        self.assertIn('field_contrast', points['compare'])
        self.assertIn('field_intro', points['compare'])
        self.assertIn('field_distinction', points['relation'])
        self.assertIn('0001-scale-a-recipe.html#compare">怎样放置桌椅？', page)

    def test_new_course_rejects_case_as_field_title_but_keeps_old_material(self):
        self.course['lessons'][0]['title'] = '两杯茶够喝吗？'
        self.manifest.write_text(json.dumps(self.course), encoding='utf8')
        with self.assertRaisesRegex(ValueError, 'FIELD_TITLE'):
            self.t.build()
        render_with_report(self.t.source, self.t.target)
        self.assertIn('两杯茶够喝吗？', self.t.read('index.html'))

    def test_public_name_uses_real_words_and_supports_mixed_scripts(self):
        for subject, title, lesson, code in [
                ('ＡＢ 排版','AB排版基础','认识 AB 排版中的字距',None),
                ('art','The art of print','Start here','FIELD_TITLE'),
                ('声部','声部与和声','声部分工',None),
                ('C++','C++','理解 C++ 的类型',None),
                ('·','天文 · 观测','· 入门','FIELD_SUBJECT'),
                ('茶杯','餐饮设计','茶杯有多大','FIELD_SUBJECT')]:
            with self.subTest(subject=subject):
                data = dict(subject=subject,title=title,lessons=[dict(title=lesson)])
                if code:
                    with self.assertRaisesRegex(ValueError,code):
                        check_field_title(data)
                else:
                    check_field_title(data)

    def test_title_follows_learning_scope_on_both_pages(self):
        self.t.build()
        title = '第 1 课 · ' + self.course['lessons'][0]['title']
        self.assertGreaterEqual(self.t.read('index.html').count(title), 2)
        self.assertIn('<h1>'+title+'</h1>', self.t.read('lessons/0001-scale-a-recipe.html'))

    def test_depth_is_not_when_coaching_begins(self):
        self.t.plan['concepts'][0]['depth'] = 3
        self.t.build()

    @unittest.skipUnless(os.environ.get('TEACH_PRO_BROWSER'), 'set TEACH_PRO_BROWSER for rendered opening')
    def test_read_the_opening_without_the_authors_choice_or_solution(self):
        self.t.build()
        root = self.t.target.resolve()
        out = root.parent/'observed'
        out.mkdir()
        result = audit(next((root/'lessons').glob('*.html')),out,os.environ['TEACH_PRO_BROWSER'],1280,850,[])
        self.assertIn(result['status'], ('observed','review'), result.get('reason'))
        opening = (out/'opening.txt').read_text(encoding='utf8')
        focus = result['environments'][0]['focus']
        self.assertIn(self.course['lessons'][0]['title'], focus['title'][0])
        self.assertTrue(all(focus.values()), focus)
        self.assertNotIn(focus['takeaway'][0], opening)
        self.assertIn('备料时', opening)
        self.assertIn('形状', opening)
        self.assertNotIn('反推聚餐', opening)
        self.assertNotIn('12 克', opening)
        self.assertTrue((out/'reading.txt').read_text(encoding='utf8').startswith(opening))

    @unittest.skipUnless(os.environ.get('TEACH_PRO_BROWSER'), 'set TEACH_PRO_BROWSER for fragment links')
    def test_field_intro_links_land_below_toolbar(self):
        from playwright.sync_api import sync_playwright
        self.t.build()
        with sync_playwright() as pw:
            app = pw.chromium.launch(executable_path=os.environ['TEACH_PRO_BROWSER'])
            for js in (True, False):
                tab = app.new_page(offline=True, java_script_enabled=js, viewport={'width':800, 'height':650})
                tab.goto((self.t.target/'index.html').as_uri())
                tab.locator('#field-map .phase-card a').last.click()
                tab.wait_for_url('**/0001-scale-a-recipe.html#compare')
                # A script-disabled document need not run a page-side animation callback.
                deadline = time.monotonic() + 2.5
                while True:
                    top, bottom, height = tab.evaluate("""() => [
                        document.querySelector('#compare').getBoundingClientRect().top,
                        document.querySelector('.lesson-toolbar').getBoundingClientRect().bottom, innerHeight]""")
                    if bottom <= top < height or time.monotonic() >= deadline:
                        break
                    tab.wait_for_timeout(50)
                self.assertTrue(bottom <= top < height, (js, top, bottom, height))
                tab.close()
            app.close()

    def test_names_and_questions_do_not_count_as_explanations(self):
        initial = self.body.read_text(encoding='utf8')
        for ref, text, code in [('basis', '单位用量', 'FIELD_FOUNDATION'),
                                ('compare', '怎样放置桌椅？', 'FIELD_AREA')]:
            previous = initial.split(f'<p id="{ref}">')[1].split('</p>')[0]
            self.body.write_text(initial.replace(previous,text), encoding='utf8')
            with self.assertRaisesRegex(ValueError, code):
                self.t.build()

    def test_legacy_field_rebuild_but_check_new_coaching_and_course(self):
        self.legacy()
        t = self.t
        with self.assertRaisesRegex(ValueError,'FIELD_FOUNDATION'):
            t.build()
        rebuilt = render_with_report(t.source, t.target)[1]
        self.assertIn('FIELD_FOUNDATION', [w['code'] for w in rebuilt['plan_warnings']])
        self.assertFalse(check_course(t.target, require_entry=True)['issues'])
        t.plan['mode'] = 'systematic'
        t.plan_file.write_text(json.dumps(t.plan), encoding='utf8')
        (t.source/'learner.json').unlink()
        course = t.source/'course.json'
        course.write_text(json.dumps(dict(json.loads(course.read_text(encoding='utf8')),
                                          intent=t.learner['intent'])), encoding='utf8')
        with self.assertRaisesRegex(ValueError,'FIELD_FOUNDATION'):
            render_with_report(t.source,t.target.parent/'fresh',require_entry=True)

    def test_deferred_branch_keeps_a_reason_and_later_stage(self):
        self.entry['stages'].append(dict(id='flow',title='组织服务',requires=['room'],capability='安排上菜路线'))
        self.field['areas'].append(dict(name='服务',question='如何分工？',stages=['flow'],defer='确定动线后安排人员。'))
        report=self.t.build()
        self.assertTrue(report['teaching_plan']['field_review']['areas'][-1]['deferred'])
        for path in ('index.html','ROADMAP.md'):
            self.assertIn('确定动线后安排人员。', self.t.read(path))

    def test_late_or_shared_introductions_and_unsupported_concept(self):
        for field, key, value, code in [
            (self.field['areas'][1], 'intro', '#basis', 'FIELD_AREA'),
            (self.field['areas'][1], 'intro', '#per-cup', 'FIELD_OPENING'),
            (self.field['areas'][1], 'intro', '#place', 'FIELD_CHOICE'),
            (self.field['areas'][0], 'defer', '后续学习', 'FIELD_AREA'),
            (self.field['foundations'][0], 'concept_id', 'absent', 'FIELD_FOUNDATION'),
            (self.field['foundations'][0], 'distinction', '#basis', 'FIELD_DISTINCTION'),
            (self.field['foundations'][0], 'distinction', '#object', 'FIELD_DISTINCTION'),
            (self.field['foundations'][0], 'distinction', '#back', 'FIELD_OPENING'),
            (self.t.plan['concepts'][0], 'status', 'introduced', 'FIELD_FOUNDATION'),
            (self.entry, 'first_decision', '#place', 'FIELD_OPENING')]:
            old = field.get(key)
            field[key] = value
            with self.subTest(key=key,value=value),self.assertRaisesRegex(ValueError,code):
                self.t.build()
            if old is None:
                del field[key]
            else:
                field[key] = old

    def test_wide_container_or_copy_cannot_count_as_orientation(self):
        initial = self.body.read_text(encoding='utf8')
        extended = initial.replace('<p id="compare">', '<div id="outer"><p id="compare">').replace('</section>', '</div></section>', 1)
        self.body.write_text(extended, encoding='utf8')
        self.field['areas'][1]['intro'] = '#outer'
        with self.assertRaisesRegex(ValueError, 'FIELD_OPENING'):
            self.t.build()
        duplicate = initial.split('<p id="basis">')[1].split('</p>')[0]
        self.body.write_text(initial.replace('<p id="compare">', f'<p id="outer">{duplicate}</p><p id="compare">'), encoding='utf8')
        with self.assertRaisesRegex(ValueError, 'FIELD_AREA'):
            self.t.build()

    def test_mismatched_field_or_missing_explicit_breadth(self):
        intent = self.t.learner['intent']
        for value in ('focused','unsupported',None):
            intent['breadth'] = value
            with self.assertRaisesRegex(ValueError, 'INTENT_BREADTH'):
                self.t.build()
        del intent['breadth'], self.entry['landscape']
        with self.assertRaisesRegex(ValueError, 'INTENT_BREADTH'):
            self.t.build()
        intent['breadth'] = 'field'
        with self.assertRaisesRegex(ValueError, 'FIELD_MISSING'):
            self.t.build()
        self.assertFalse(self.t.target.exists())

    def test_preserve_legacy_source_and_existing_lessons(self):
        t = self.t
        del t.learner['intent']['breadth'], self.entry['landscape']
        t.plan_file.write_text(json.dumps(t.plan), encoding='utf8')
        (t.source/'learner.json').write_text(json.dumps(t.learner), encoding='utf8')
        report = render_with_report(t.source, t.target)[1]
        self.assertIn('INTENT_BREADTH', [w['code'] for w in report['plan_warnings']])
        self.assertNotIn('id="field-map"', t.read('index.html'))
        self.assertFalse(check_course(t.target, require_entry=True)['issues'])

    def test_orphan_unknown_and_repeated_stage(self):
        area = self.field['areas'][1]
        for ids in (['apply'], ['room','missing'], ['room','room']):
            area['stages'] = ids
            with self.subTest(ids=ids),self.assertRaisesRegex(ValueError, 'FIELD_STAGE'):
                self.t.build()

    def test_different_names_same_question(self):
        self.field['areas'][1]['question'] = '怎样 备料?'
        with self.assertRaisesRegex(ValueError, 'FIELD_DUPLICATE'):
            self.t.build()

    def test_one_area_or_bad_type(self):
        self.field['areas'].pop()
        with self.assertRaisesRegex(ValueError, 'PLAN_SCHEMA'):
            self.t.build()
        self.field['areas'] = 'unknown'
        with self.assertRaisesRegex(ValueError, 'PLAN_SCHEMA'):
            self.t.build()

    def test_body_evidence_cannot_be_missing_inverted_hidden_or_repeated(self):
        for key, value, code in [('overview','#multiply','FIELD_ORDER'),('transfer','#object','FIELD_ORDER'),
                                 ('contrast','#relation','FIELD_PASSAGE'),('transfer','#missing','PLAN_ANCHOR')]:
            prev = self.field[key]
            self.field[key] = value
            with self.subTest(key=key),self.assertRaisesRegex(ValueError, code):
                self.t.build()
            self.field[key] = prev
        self.body.write_text(self.body.read_text(encoding='utf8').replace('id="back"','id="back" hidden'), encoding='utf8')
        with self.assertRaisesRegex(ValueError,'PLAN_STATIC'):
            self.t.build()

    def test_public_map_is_plain_text(self):
        self.field['areas'][1]['name'] = '<em>空间</em>'
        self.t.build()
        self.assertIn('&lt;em&gt;空间&lt;/em&gt;', self.t.read('index.html'))

    def test_delayed_contrast_for_familiar_but_not_new_learners(self):
        self.legacy()
        self.field['contrast'] = '#cup-example'
        with self.assertRaisesRegex(ValueError, 'FIELD_OPENING'):
            self.t.build()
        self.entry['level'] = self.t.learner['foundations']['level'] = 'familiar'
        self.t.build()
