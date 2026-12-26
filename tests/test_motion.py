"""Offline teaching examples and the narrow, optional runtime boundary."""
from hashlib import sha256
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

SKILL = Path(__file__).resolve().parents[1] / 'teach-pro'
sys.path.insert(0, str(SKILL / 'scripts'))
from course_runtime import install_runtime
import local_components
from local_components import assemble
from check_course import check_course


EXTENSION = SKILL.parent / 'extensions/anime'


def source(name):
    return (EXTENSION / 'template-library/motion' / name.removeprefix('components/')).read_text('utf8')


class MotionTests(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.course = Path(folder.name)
        install_runtime(self.course, 'probe')
        self.vendor = self.course / 'assets/vendor/anime'

    @patch.object(local_components, 'SKILL', EXTENSION)
    def test_all_recipes_share_the_pinned_runtime(self):
        kinds = sorted(f.parent.name for f in (EXTENSION / 'template-library/motion').glob('local-*/component.json'))
        body, styles, scripts = assemble(''.join(f'<!-- component: {k} demo-{i} -->'
                                                for i,k in enumerate(kinds)), source, self.course)
        self.assertEqual(len(kinds), 7)
        self.assertEqual(body.count('data-interactive='), len(kinds))
        self.assertEqual(scripts.count('anime.umd.min.js'), 1)
        self.assertEqual(styles.count('component.css'), len(kinds))
        self.assertEqual(scripts.count('component.js'), len(kinds))

    def test_static_courses_keep_the_original_runtime(self):
        self.assertFalse(self.vendor.exists())
        self.assertEqual(assemble('text', source, self.course), ('text', '', ''))
        def classic(name):
            if name.endswith('.json'):
                meta = json.loads(source(name))
                del meta['motion']
                return json.dumps(meta)
            return source(name)
        _, _, tags = assemble('<!-- component: local-roll test -->', classic, self.course)
        self.assertNotIn('anime', tags)
        self.assertFalse(self.vendor.exists())

    @patch.object(local_components, 'SKILL', EXTENSION)
    def test_existing_custom_runtime_is_preserved(self):
        self.vendor.mkdir(parents=True)
        custom = self.vendor / 'anime.umd.min.js'
        custom.write_bytes(b'custom')
        with self.assertRaisesRegex(ValueError, '已有不同'):
            local_components.install_anime(self.course)
        self.assertEqual(custom.read_bytes(), b'custom')

    def test_only_reviewed_dependency_can_be_selected(self):
        with self.assertRaisesRegex(ValueError, 'motion'):
            assemble('<!-- component: local-roll test -->',
                     lambda name: source(name).replace('"anime"', '"../../custom.js"'), self.course)

    def test_base_reports_missing_extension_only_on_demand(self):
        with patch.object(local_components, 'SKILL', self.course):
            self.assertEqual(assemble('text', source, self.course), ('text', '', ''))
            with self.assertRaisesRegex(ValueError, 'teach-pro-anime.zip'):
                assemble('<!-- component: local-trip train -->', source, self.course)
            self.vendor.mkdir(parents=True)
            (self.vendor / 'anime.umd.min.js').write_bytes(b'not the reviewed version')
            with self.assertRaisesRegex(ValueError, '校验失败'):
                local_components.anime_files()

    @patch.object(local_components, 'SKILL', EXTENSION)
    def test_single_copy_multiple_pages_and_license(self):
        for slug in ('a', 'b'):
            body, _, tags = assemble('<!-- component: local-roll a --><!-- component: local-roll b -->'
                                     '<!-- component: local-trip c -->', source, self.course)
            self.assertEqual(tags.count('anime.umd.min.js'), 1)
            self.assertEqual(tags.count('component.js'), 2)
            self.assertLess(tags.index('anime.umd.min.js'), tags.index('component.js'))
            lesson = self.course / 'lessons' / (slug + '.html')
            lesson.parent.mkdir(exist_ok=True)
            lesson.write_text(body + tags, encoding='utf8')
        for filename, expected in {
            'anime.umd.min.js': '9df840054841d06180fd6c745210647316baaef08b63b066497c38c4590defd2',
            'anime.LICENSE': '3f3e835a9952cfc2a6ca836fb95b3257c981f24fa3ef51249055acb09931897b'
        }.items():
            self.assertEqual(sha256((self.vendor / filename).read_bytes()).hexdigest(), expected)
        (self.vendor / 'anime.LICENSE').unlink()
        self.assertEqual(sum(i['code'] == 'MOTION_LICENSE' for i in check_course(self.course)['issues']), 2)
