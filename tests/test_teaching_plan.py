"""Adversarial public teaching-plan contract checks; no learner data needed."""
import copy
import json
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'teach-pro/scripts'))
from check_teaching_plan import check_teaching_plans


def baseline():
    return {
        'schema_version': '1.0', 'lesson_id': '0002-next', 'page': 'lessons/0002-next.html',
        'mode': 'systematic', 'goals': ['Explain ratios'],
        'starting_point': {'assumptions': [], 'self_report': [], 'verified': []}, 'sources': [],
        'concepts': [{'concept_id': 'ratio', 'name': 'Ratio', 'importance': 'core',
                      'prerequisites': [], 'depth': 3, 'status': 'explained',
                      'teaching_anchor': '#teach', 'source_ids': [], 'examples': ['#example']}],
        'chapters': [{'chapter_id': 'intro', 'anchor': '#teach', 'question': 'Why ratios?',
                      'depends_on': [], 'concept_ids': ['ratio'], 'reasoning_chain': ['Compare quantities'],
                      'worked_example_anchors': ['#example'], 'boundaries': 'Same units', 'transition': 'Try it'}],
        'exercises': [{'exercise_id': 'task', 'anchor': '#task', 'required_concepts': ['ratio'],
                       'required_depth': 3, 'operations': ['Calculate'],
                       'teaching_evidence': [{'concept_id': 'ratio', 'anchor': '#teach'}],
                       'answer_example_anchors': ['#example'], 'transfer': 'Change numbers',
                       'required': True, 'minutes': 2, 'kind': 'formal'}],
        'interactions': [], 'budget': {'teaching_minutes': 16, 'exploration_minutes': 2, 'assessment_minutes': 2}}


class TeachingPlanTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.course = Path(self.temp.name)
        (self.course / 'lessons').mkdir()
        (self.course / 'lesson-plans').mkdir()
        self.page = self.course / 'lessons/0002-next.html'
        self.page.write_text('<main data-teaching-plan><p id="teach">Explain</p><p id="example">Worked</p><div id="task" data-exercise="open">Try</div></main>', encoding='utf-8')
        self.plan = baseline()

    def check(self):
        (self.course / 'lesson-plans/0002-next.json').write_text(json.dumps(self.plan), encoding='utf-8')
        return check_teaching_plans(self.course)

    def codes(self):
        return {x['code'] for x in self.check()['issues']}

    def test_baseline_and_malformed_shapes(self):
        self.assertTrue(self.check()['valid'])
        for value in ([], None, {'concepts': []}):
            self.plan = value
            self.assertIn('PLAN_SCHEMA', self.codes())

    def test_title_and_question_fallback(self):
        chapter = self.plan['chapters'][0]
        del chapter['question']
        self.assertIn('PLAN_SCHEMA', self.codes())
        chapter['title'] = '   '
        self.assertIn('PLAN_SCHEMA', self.codes())
        chapter['title'] = 'A ratio at work'
        self.assertTrue(self.check()['valid'])

    def test_nonfinite_and_huge_numbers_are_reported(self):
        for value in (float('nan'), float('inf'), 10 ** 400, True):
            self.plan = baseline()
            self.plan['budget']['assessment_minutes'] = value
            self.assertIn('PLAN_SCHEMA', self.codes())
        self.plan = baseline()
        self.plan['budget'].update(teaching_minutes=1e308, assessment_minutes=1e308)
        self.assertIn('PLAN_SCHEMA', self.codes())

    def test_bad_json_and_duplicate_keys(self):
        for value in ('{', '{"mode":"qa","mode":"exam"}'):
            (self.course / 'lesson-plans/0002-next.json').write_text(value, encoding='utf-8')
            self.assertIn('PLAN_JSON', {x['code'] for x in check_teaching_plans(self.course)['issues']})

    def test_unseen_concept_then_fix(self):
        self.plan['exercises'][0]['required_concepts'] = ['unknown']
        self.assertIn('PLAN_REFERENCE', self.codes())
        self.plan = baseline()
        self.plan['concepts'][0]['status'] = 'introduced'
        self.assertIn('PLAN_UNTAUGHT', self.codes())
        self.plan['concepts'][0]['status'] = 'explained'
        self.assertTrue(self.check()['valid'])

    def test_circular_prerequisites_then_fix(self):
        other = copy.deepcopy(self.plan['concepts'][0])
        other.update(concept_id='units', teaching_anchor='#example', prerequisites=['ratio'])
        self.plan['concepts'].append(other)
        self.plan['chapters'][0]['concept_ids'].append('units')
        self.plan['concepts'][0]['prerequisites'] = ['units']
        self.assertIn('PLAN_CYCLE', self.codes())
        self.plan['concepts'][0]['prerequisites'] = []
        self.assertTrue(self.check()['valid'])

    def test_cross_page_evidence_requires_earlier_formal_page(self):
        for name, allowed in [('0001-prior', True), ('0003-later', False), ('0001-s01-extra', False)]:
            (self.course / f'lessons/{name}.html').write_text('<main><p id="teach">Explain</p><p id="example">Worked</p></main>', encoding='utf-8')
            self.plan = baseline()
            self.plan['concepts'][0]['teaching_anchor'] = f'lessons/{name}.html#teach'
            self.plan['exercises'][0]['teaching_evidence'][0]['anchor'] = f'lessons/{name}.html#teach'
            self.assertEqual('PLAN_ORDER' not in self.codes(), allowed)

    def test_optional_dependency_and_scaffolded_diagnostic(self):
        self.plan['concepts'][0]['importance'] = 'optional'
        self.assertIn('PLAN_OPTIONAL_DEPENDENCY', self.codes())
        self.plan['exercises'][0].update(required=False, kind='diagnostic', teaching_evidence=[], answer_example_anchors=[])
        self.plan['concepts'][0]['status'] = 'planned'
        self.assertTrue(self.check()['valid'])
        self.plan['exercises'][0]['required'] = True
        self.assertIn('PLAN_UNTAUGHT', self.codes())

    def test_all_optional_diagnostic_minutes_count_and_exception_is_reported(self):
        self.plan['exercises'][0].update(required=False, kind='diagnostic', minutes=4)
        self.assertIn('PLAN_BUDGET', self.codes())
        self.plan['budget'].update(assessment_minutes=4, exception_reason='Requested diagnostic session')
        result = self.check()
        self.assertTrue(result['valid'])
        self.assertEqual(len(result['budget_exceptions']), 1)

    def depth_rows(self):
        report = self.check()
        self.assertTrue(report['valid'], report['issues'])
        self.assertEqual(report['semantic_review'], 'not_performed')
        return report['depth_review'].get(self.plan['page'], [])

    def test_depth_flags_sparse_explanation_despite_large_budget(self):
        self.plan['budget']['teaching_minutes'] = 90
        row, = self.depth_rows()
        self.assertTrue(row['review'])
        self.assertEqual(row['blocks'], 1)
        self.assertIn('PLAN_DEPTH_REVIEW', {w['code'] for w in self.check()['warnings']})

    def test_excludes_boilerplate_hidden_controls_and_repeated_text(self):
        self.page.write_text('<main><section id="teach"><h2>Heading</h2>'
                             '<p>Rate</p><p><b>Rate</b></p><p hidden>Hidden</p>'
                             '<script>const x=1</script><p id="example"><button>Undo</button></p>'
                             '<div id="task" data-exercise="open"><p>Try</p></div>'
                             '</section></main>', encoding='utf-8')
        row, = self.depth_rows()
        self.assertEqual(row['blocks'], 1)
        self.assertTrue(any('控件' in x for x in row['review']))

    def test_transfer_requires_a_distinct_readable_variation_for_review(self):
        self.page.write_text('<main><section id="teach"><p>Compare equal units.</p>'
                             '<p id="example">Split 12 in half to get 6.</p>'
                             '<p id="new">Split 12 into thirds to get 4.</p></section>'
                             '<div id="task" data-exercise="open">Try</div></main>', encoding='utf-8')
        self.plan['concepts'][0]['depth'] = 4
        chapter = self.plan['chapters'][0]
        chapter['reasoning_chain'] = ['Identify the total', 'Divide equally']
        self.assertTrue(self.depth_rows()[0]['review'])
        chapter['variation_anchor'] = '#example'
        self.assertTrue(self.depth_rows()[0]['review'])
        chapter['variation_anchor'] = '#new'
        self.assertEqual(self.depth_rows()[0]['review'], [])
        chapter['variation_anchor'] = '#task'
        self.assertIn('PLAN_ANSWER_TEACHING', self.codes())
        chapter['variation_anchor'] = '#missing'
        self.assertIn('PLAN_ANCHOR', self.codes())

    def test_variation_cannot_borrow_future_or_hidden_content(self):
        path = self.course / 'lessons/0003-future.html'
        path.write_text('<main><p id="later">Compare another case.</p></main>', encoding='utf-8')
        self.plan['chapters'][0]['variation_anchor'] = 'lessons/0003-future.html#later'
        self.assertIn('PLAN_ORDER', self.codes())
        self.page.write_text(self.page.read_text(encoding='utf-8').replace(
            '</main>', '<details><p id="later">Try again</p></details></main>'), encoding='utf-8')
        self.plan['chapters'][0]['variation_anchor'] = '#later'
        self.assertIn('PLAN_STATIC', self.codes())

    def test_shared_example_and_short_answer_scope(self):
        self.plan['concepts'].append(dict(self.plan['concepts'][0], concept_id='scale'))
        self.plan['chapters'][0]['concept_ids'].append('scale')
        self.assertTrue(any('多个核心操作' in x for x in self.depth_rows()[0]['review']))
        self.plan['mode'] = 'qa'
        self.assertFalse(self.depth_rows())
        self.plan['mode'] = 'systematic'
        for concept in self.plan['concepts']:
            concept['importance'] = 'supporting'
        self.assertFalse(self.depth_rows())

    def test_legacy_warning_required_and_strict_errors(self):
        self.page.write_text('<main>Legacy course</main>', encoding='utf-8')
        result = check_teaching_plans(self.course)
        self.assertTrue(result['valid'])
        self.assertEqual(result['warnings'][0]['code'], 'PLAN_MISSING')
        self.assertFalse(check_teaching_plans(self.course, strict=True)['valid'])
        self.page.write_text('<main data-teaching-plan>New course</main>', encoding='utf-8')
        self.assertFalse(check_teaching_plans(self.course)['valid'])


if __name__ == '__main__':
    unittest.main()
