"""Check links between public teaching, private intent and future stages."""
import json
import unittest

import test_intake as fixtures
from check_course import check_course
from readability import targets
from render_planned_course import render_with_report


class FieldMapTests(unittest.TestCase):
    def setUp(self):
        self.t = t = fixtures.InterviewTests()
        t.setUp()
        self.addCleanup(t.doCleanups)
        self.entry = entry = t.path_course()
        t.learner['intent'].update(breadth='field', basis='私人范围：系统学习餐饮设计')
        body = next((t.source / 'bodies').glob('*.html'))
        partial = body.read_text(encoding='utf8').replace('<p id="place">',
            '<p id="compare">安排座位还得看通道和桌子的形状，杯数相同的两桌未必能坐同样多的人。</p>'
            '<p id="place">', 1).replace('</section>',
            '<p id="back">估算消耗可按份换算。排座还要看空间，先在平面图上摆一次桌椅。</p></section>', 1)
        body.write_text(partial, encoding='utf8')
        self.body = body
        entry['stages'].append(dict(id='room', title='规划座位', requires=[], capability='排出可通行的桌椅布局'))
        self.field = entry['landscape'] = dict(
            overview='#relation', contrast='#compare', transfer='#back', later='按场地需求再学照明',
            areas=[dict(name='用量与配比', question='怎样备料？', stages=['share','apply']),
                   dict(name='座位与动线', question='怎样放置桌椅？', stages=['room'])])

    def test_field_is_visible_without_leaking_or_promoting_a_future_stage(self):
        t = self.t
        report = t.build()
        page = t.read('index.html')
        self.assertIn('href="#field-map"', page)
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
        self.field['contrast'] = '#cup-example'
        with self.assertRaisesRegex(ValueError, 'FIELD_OPENING'):
            self.t.build()
        self.entry['level'] = self.t.learner['foundations']['level'] = 'familiar'
        self.t.build()
