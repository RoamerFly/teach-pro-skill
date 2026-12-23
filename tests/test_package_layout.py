"""Install the unified Skill and exercise its references and all course builders."""
import importlib.util
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unittest
from zipfile import ZipInfo

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('unified_package', ROOT / 'scripts/build_release.py')
package = importlib.util.module_from_spec(spec)
spec.loader.exec_module(package)


class PackageLayoutTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        names = subprocess.check_output(['git', 'ls-files', '-z', 'teach-pro'], cwd=ROOT).decode().split('\0')
        cls.files = {name: (ZipInfo(name), (ROOT / name).read_bytes()) for name in names if name}

    def install(self, root):
        package.build_files(self.files, root, 'synthetic-source', extract=True)
        return root / 'teach-pro'

    def test_one_layout_keeps_chinese_identity_and_standard_metadata(self):
        header = self.files['teach-pro/SKILL.md'][1].decode().split('\n---\n', 1)[0]
        self.assertEqual(set(re.findall(r'^(\w+):', header, re.M)), {'name', 'description', 'metadata'})
        self.assertIn('  name_cn: 学途智伴', header)
        self.assertIn('  description_cn:', header)
        self.assertIn('teach-pro/templates/quiz.html', self.files)
        self.assertIn('teach-pro/LOCAL-TUTOR-SPEC.md', self.files)
        self.assertFalse(any(n.startswith('teach-pro/assets/templates/') for n in self.files))
        package.validate_skill_files(self.files)

    def test_cross_document_and_example_links_keep_source_locations(self):
        html = self.files['teach-pro/HTML-OUTPUT-SPEC.md'][1].decode()
        self.assertIn('(./templates/quiz.html)', html)
        self.assertIn('(./COURSE-WORKSPACE-SPEC.md#本地同步)', html)
        example = self.files['teach-pro/references/examples/statistics-adaptive/README.md'][1].decode()
        self.assertIn('(../../../LESSON-DELIVERY-POLICY.md)', example)
        self.assertIn('(../../../SKILL.md)', example)

    def test_every_top_level_guide_is_reachable_from_the_entry(self):
        pending = ['teach-pro/SKILL.md']
        seen = set()
        while pending:
            key = pending.pop()
            if key in seen:
                continue
            seen.add(key)
            for name in re.findall(r'\]\((?:\./)?([A-Za-z0-9-]+\.md)(?:#[^)]*)?\)', self.files[key][1].decode()):
                pending.append('teach-pro/' + name)
        guides = {k for k in self.files if k.endswith('.md') and k.count('/') == 1}
        self.assertEqual(guides, seen)
        self.assertFalse(any('/fixtures/' in k for k in self.files))

    def test_broken_reference_and_missing_metadata_fail_before_writing(self):
        for edit, message in [(b'\n[Missing](./missing-file.md)\n', 'Broken'), (None, 'Missing Skill field')]:
            files = dict(self.files)
            info, data = files['teach-pro/SKILL.md']
            files['teach-pro/SKILL.md'] = info, data + edit if edit else data.replace(b'name: teach-pro', b'title: teach-pro', 1)
            with tempfile.TemporaryDirectory() as temp:
                target = Path(temp) / 'new'
                with self.assertRaisesRegex(ValueError, message):
                    package.build_files(files, target, 'synthetic-source')
                self.assertFalse(target.exists())

    def test_build_preserves_existing_delivery_and_rejects_source_output(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            marker = root / 'keep.txt'
            marker.write_bytes(b'user-owned-delivery')
            with self.assertRaises(FileExistsError):
                package.build_files(self.files, root, 'synthetic-source')
            self.assertEqual(marker.read_bytes(), b'user-owned-delivery')
        with self.assertRaisesRegex(ValueError, 'outside the Skill'):
            package.build_files(self.files, ROOT / 'teach-pro/never-create-package', 'synthetic-source')

    def test_standalone_skill_only_needs_its_own_files(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            skill = self.install(root / 'installed')
            course = root / 'course'
            result = subprocess.run(
                [sys.executable, '-E', '-S', '-B', '-X', 'utf8', 'scripts/render_planned_course.py',
                 'references/examples/recipe-ratios', str(course), '--runtime', 'system', '--json'],
                cwd=skill, check=True, capture_output=True)
            self.assertTrue(json.loads(result.stdout)['structurally_valid'])
            for name in ('index.html', 'settings.html', 'serve_course.py', 'assets/course.js', 'tutor_chat.py'):
                self.assertTrue((course / name).is_file(), name)
            self.assertEqual(len(list(course.glob('start-course.*'))), 1)

    def test_installed_package_builds_five_example_types(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            skill = self.install(root / 'installed')
            for stage, pages in [('assessment', 3), ('lesson', 4), ('interactive', 7), ('deep', 4), ('interface', 4)]:
                course = root / stage
                if stage in ('assessment', 'lesson'):
                    args = [str(ROOT / 'scripts/build_example.py'), str(course), '--stage', stage]
                else:
                    filename = 'build_interface_course.py' if stage == 'interface' else 'build_' + stage + '_example.py'
                    args = [str(ROOT / 'scripts' / filename), str(course)]
                subprocess.run([sys.executable, '-X', 'utf8', '-B', *args], check=True, capture_output=True,
                               env=dict(os.environ, EXAMPLE_SKILL_ROOT=str(skill)))
                checked = subprocess.run([sys.executable, '-X', 'utf8', '-B', str(skill / 'scripts/check_course.py'), str(course), '--json'], capture_output=True, text=True)
                self.assertEqual(checked.returncode, 0, checked.stdout + checked.stderr)
                self.assertEqual(len(list(course.rglob('*.html'))), pages)
                self.assertEqual((course / 'assets/style.css').read_bytes(), self.files['teach-pro/assets/style.css'][1])
                self.assertFalse((course / 'learner-submissions').exists())

    def test_installed_representative_courses_include_reviewable_plans(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            skill = self.install(root / 'installed')
            courses = root / 'courses'
            subprocess.run([sys.executable, '-X', 'utf8', '-B',
                            str(ROOT / 'scripts/build_representative_courses.py'), str(courses)],
                           env=dict(os.environ, EXAMPLE_SKILL_ROOT=str(skill)), capture_output=True, check=True)
            reports = json.loads((courses / 'validation.json').read_text(encoding='utf-8'))
            for topic in ('statistics', 'gradient', 'binary', 'english', 'report'):
                self.assertEqual(reports[topic]['issues'], [], topic)
                plan = Path('lesson-plans') / f'0001-{topic}.json'
                self.assertEqual(json.loads((courses/topic/plan).read_text(encoding='utf-8')),
                                 json.loads((ROOT/'example/fixtures/reconstructed'/plan).read_text(encoding='utf-8')))
            self.assertTrue((courses/'report/reference/report-source.html').is_file())

    def test_installed_adaptive_example_keeps_three_working_branches(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            skill = self.install(root / 'installed')
            output = root / 'showcase'
            subprocess.run([sys.executable, '-X', 'utf8', '-B', str(ROOT / 'scripts/build_adaptive_example.py'), str(output)],
                           env=dict(os.environ, EXAMPLE_SKILL_ROOT=str(skill)), check=True, capture_output=True)
            for name, pages in [('start', 5), ('case-a', 6), ('case-b', 7)]:
                course = output / name
                result = subprocess.run([sys.executable, '-X', 'utf8', '-B', str(skill / 'scripts/check_course.py'), str(course), '--json'], capture_output=True, text=True)
                self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
                self.assertEqual(len(list(course.rglob('*.html'))), pages)


if __name__ == '__main__':
    unittest.main()
