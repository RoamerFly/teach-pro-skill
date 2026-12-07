import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

SKILL = Path(__file__).resolve().parents[1] / 'teach-pro'
sys.path.insert(0, str(SKILL / 'scripts'))
from render_planned_course import render_course
from check_course import check_course


class RenderCourseTests(unittest.TestCase):
    def setUp(self):
        workspace = tempfile.TemporaryDirectory()
        self.addCleanup(workspace.cleanup)
        self.root = Path(workspace.name)
        self.source = self.root / 'authoring'
        shutil.copytree(SKILL / 'references/examples/recipe-ratios', self.source)
        self.course = self.root / 'course'

    def test_series_navigation_and_assessment_free_start(self):
        manifest_path = self.source / 'course.json'
        manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
        first = manifest['lessons'][0]['id']
        second = first.replace('0001-', '0002-')
        manifest['lessons'].append(dict(manifest['lessons'][0], id=second))
        manifest_path.write_text(json.dumps(manifest), encoding='utf-8')
        for folder, suffix in [('bodies','.html'),('lesson-plans','.json')]:
            source = self.source / folder / (first+suffix)
            source.with_name(second+suffix).write_text(source.read_text(encoding='utf-8').replace('0001','0002'),encoding='utf-8')
        render_course(self.source,self.course)
        self.assertTrue(check_course(self.course,strict_plans=True)['structurally_valid'])
        self.assertIn('./'+second+'.html',(self.course / 'lessons' / (first+'.html')).read_text(encoding='utf-8'))
        self.assertNotIn('entry-assessment.html',(self.course / 'index.html').read_text(encoding='utf-8'))
        with self.assertRaises(FileExistsError):
            render_course(self.source,self.course)

    def test_bad_anchor_never_delivers_a_partial_course(self):
        plan_path = next((self.source / 'lesson-plans').glob('*.json'))
        plan = json.loads(plan_path.read_text(encoding='utf-8'))
        plan['exercises'][0]['answer_example_anchors']=['#absent']
        plan_path.write_text(json.dumps(plan),encoding='utf-8')
        with self.assertRaisesRegex(ValueError,'PLAN_ANCHOR'):
            render_course(self.source,self.course)
        self.assertFalse(self.course.exists())
