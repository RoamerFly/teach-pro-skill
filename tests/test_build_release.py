"""Core and optional overlay, stable version checks, extraction boundaries and checksums."""
import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from zipfile import ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('build_release', ROOT / 'scripts/build_release.py')
release = importlib.util.module_from_spec(spec)
spec.loader.exec_module(release)


class BuildReleaseTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        names = subprocess.check_output(['git','ls-files','-z','teach-pro'], cwd=ROOT).decode().split('\0')
        cls.files = {name: (ZipInfo(name), (ROOT/name).read_bytes()) for name in names if name}
        cls.version = next(line.split(':', 1)[1].strip() for line in
                           cls.files['teach-pro/VERSION.md'][1].decode().splitlines() if line.startswith('- Version:'))

    def test_single_package_preserves_source_licenses_modes_and_checksums(self):
        with tempfile.TemporaryDirectory() as temporary:
            output = Path(temporary) / 'release'
            manifest = release.build_files(self.files, output, 'test-source', 'v'+self.version, extract=True)
            self.assertEqual(manifest['version'], self.version)
            self.assertEqual(manifest['layout'], 'unified')
            self.assertEqual(manifest['channel'], 'stable')
            entry = manifest['archive']
            self.assertEqual([p.name for p in output.glob('*.zip')], [f'Teach-Pro-{self.version}-skill.zip'])
            archive_path = output / entry['file']
            self.assertEqual(entry['sha256'], hashlib.sha256(archive_path.read_bytes()).hexdigest())
            with ZipFile(archive_path) as archive:
                self.assertIsNone(archive.testzip())
                self.assertEqual(set(archive.namelist()), set(self.files))
                self.assertNotIn('teach-pro/assets/teach-pro.png', archive.namelist())
                self.assertFalse(any(b'teach-pro.png' in archive.read(n) for n in archive.namelist()))
                for name, (_, source) in self.files.items():
                    self.assertEqual(archive.read(name), source, name)
                    if name.endswith(('.sh', '.command')):
                        self.assertEqual((archive.getinfo(name).external_attr >> 16) & 0o777, 0o755)
            self.assertTrue((output / 'teach-pro/SKILL.md').is_file())
            for line in (output/'SHA256SUMS').read_text().splitlines():
                sha, name = line.split('  ',1)
                self.assertEqual(sha, hashlib.sha256((output/name).read_bytes()).hexdigest())

    def test_rejects_reintroduced_development_and_brand_assets(self):
        for path in ('CHANGELOG.md', 'assets/teach-pro.png', 'scripts/test_scene_contracts.py',
                     'scripts/build_example.py', 'tests/regression.py', 'references/examples/reconstructed/binary.html'):
            with self.subTest(path=path), self.assertRaisesRegex(ValueError, 'Repository-only file'):
                release.validate_skill_files({**self.files, 'teach-pro/' + path: (None, b'example')})

    def test_import_limits_and_front_matter(self):
        entry = 'teach-pro/SKILL.md'
        base = {entry: (None, b'---\r\nname: teach-pro\r\ndescription: demo\r\n---\r\n')}
        exact = dict(base)
        for i in range(10):
            exact[f'teach-pro/{i}'] = None, b'x' * (1_000_000 - (len(base[entry][1]) if i == 0 else 0))
        release.validate_skill_files(exact)
        with self.assertRaisesRegex(ValueError, '10 MB'):
            release.validate_skill_files({**exact, 'teach-pro/extra': (None, b'x')})
        with self.assertRaisesRegex(ValueError, '1 MB: teach-pro/assets/large.png'):
            release.validate_skill_files({**base, 'teach-pro/assets/large.png': (None, b'x' * 1_000_001)})
        many = {**base, **{f'teach-pro/{i}': (None, b'') for i in range(299)}}
        release.validate_skill_files(many)
        with self.assertRaisesRegex(ValueError, '300 files'):
            release.validate_skill_files({**many, 'teach-pro/extra': (None, b'')})
        release.check_zip_size(10_000_000)
        with self.assertRaisesRegex(ValueError, 'Compressed'):
            release.check_zip_size(10_000_001)
        with self.assertRaisesRegex(ValueError, 'Missing Skill field'):
            release.validate_skill_files({entry: (None, b'---\nname: teach-pro\n---\ndescription: body')})
        with self.assertRaisesRegex(ValueError, 'delimiters'):
            release.validate_skill_files({entry: (None, b'name: teach-pro\ndescription: text')})

    def test_package_checks_entry_filenames_commands_anchors_and_example_assets(self):
        for name, addition in [
            ('SKILL.md', ' `preview_course.py`'),
            ('SKILL.md', ' NOTES.md'),
            ('SKILL.md', ' [section](AUTHORING.md#missing-heading)'),
            ('AUTHORING.md', ' python scripts/missing.py course'),
            ('AUTHORING.md', ' assets/missing.css'),
            ('AUTHORING.md', ' python teach-pro/scripts/check_course.py course'),
            ('template-library/showcases/index.html', '<img src="missing.png">'),
        ]:
            with self.subTest(name=name, addition=addition):
                path = 'teach-pro/' + name
                info, data = self.files[path]
                with self.assertRaisesRegex(ValueError, 'Unresolved|Broken'):
                    release.validate_skill_files({**self.files, path: (info, data + addition.encode())})
        for missing in ('scripts/preview_course.py', 'assets/serve_course.py'):
            files = dict(self.files)
            del files['teach-pro/' + missing]
            with self.assertRaisesRegex(ValueError, 'Unresolved|Broken'):
                release.validate_skill_files(files)

    def test_rejects_more_credential_formats(self):
        for value in [b'github_pat_' + b'x'*48, b'AKIA' + b'X'*16, b'AIza' + b'x'*35]:
            with self.assertRaisesRegex(ValueError, 'Credential-like'):
                release.check_member('teach-pro/example.md', value)

    def test_overlay_installs_next_to_skill_md_and_preserves_core(self):
        ext = {p.relative_to(ROOT).as_posix(): (None, p.read_bytes())
               for p in (ROOT / 'extensions/anime').rglob('*') if p.is_file()}
        sources = {**self.files, **ext}
        with tempfile.TemporaryDirectory() as temporary:
            output = Path(temporary)
            result = release.build_files(sources, output, 'test', extract=True)
            installed = output / 'teach-pro'
            check = [sys.executable, '-X', 'utf8', '-B', 'scripts/local_components.py']
            def ready():
                return json.loads(subprocess.check_output(check, cwd=installed))['anime']
            self.assertFalse(ready())
            extension = output / result['extension']['file']
            self.assertEqual(extension.name, 'teach-pro-anime.zip')
            with ZipFile(extension) as archive:
                self.assertEqual({str(Path(n).parts[0]) for n in archive.namelist()}, {'assets','template-library'})
                archive.extractall(installed)
            self.assertTrue(ready())
            for name, (_, data) in self.files.items():
                self.assertEqual((output/name).read_bytes(), data)
            for name in ('assets/vendor/anime/anime.LICENSE', 'SKILL.md'):
                bad = dict(sources)
                bad['extensions/anime/' + name] = (None, b'invalid')
                with self.assertRaises(ValueError):
                    release.extension_archive(bad, self.files)

    def test_same_source_builds_identical_archives(self):
        with tempfile.TemporaryDirectory() as temporary:
            first = release.build_files(self.files, Path(temporary)/'a', 'source')
            second = release.build_files(self.files, Path(temporary)/'b', 'source')
            self.assertEqual(first,second)
            self.assertEqual(first['archive']['file'], 'teach-pro.zip')
            self.assertEqual(first['channel'], 'development')

    def test_snapshot_uses_git_blob_bytes_for_licenses_json_and_markdown(self):
        revision, files = release.snapshot('HEAD')
        for name in ['extensions/anime/assets/vendor/anime/anime.umd.min.js', 'extensions/anime/assets/vendor/anime/anime.LICENSE',
                     'teach-pro/UPSTREAM-LICENSE', 'teach-pro/assets/vendor/marked.LICENSE',
                     'teach-pro/references/examples/statistics-adaptive/cases.json', 'teach-pro/SKILL.md']:
            blob = subprocess.check_output(['git', 'show', revision + ':' + name], cwd=ROOT)
            self.assertEqual(files[name][1], blob, name)

    def test_package_timestamp_does_not_depend_on_source_archive_timezone(self):
        with tempfile.TemporaryDirectory() as temp:
            shifted = {name: (ZipInfo(name, (2030, 6, 1, 8, 0, 0)), data)
                       for name, (_, data) in self.files.items()}
            first = release.build_files(self.files, Path(temp) / 'a', 'same-source')
            second = release.build_files(shifted, Path(temp) / 'b', 'same-source')
            self.assertEqual(first, second)

    def test_tag_mismatch_is_rejected_before_writing(self):
        with tempfile.TemporaryDirectory() as temporary:
            target=Path(temporary)/'release'
            with self.assertRaises(ValueError): release.build_files(self.files,target,'source','v9999.0.0')
            self.assertFalse(target.exists())

    def test_prerelease_version_is_rejected(self):
        files=dict(self.files)
        info,data=files['teach-pro/VERSION.md']
        files['teach-pro/VERSION.md']=(info,data.replace(self.version.encode(),(self.version+'-preview.1').encode()))
        with tempfile.TemporaryDirectory() as temporary, self.assertRaises(ValueError):
            release.build_files(files,Path(temporary)/'release','source')

    def test_private_data_and_traversal_paths_are_excluded(self):
        for name in ['../escape','/absolute','C:/drive','teach-pro/learner-chats/a.json','teach-pro/.env','teach-pro/__pycache__/a.pyc']:
            with self.subTest(name=name), self.assertRaises(ValueError):release.check_member(name,b'{}')
        with self.assertRaises(ValueError):release.check_member('teach-pro/config.txt',b'sk-'+b'x'*32)

    def test_extraction_rejects_traversal_without_writing(self):
        with tempfile.TemporaryDirectory() as temporary:
            root=Path(temporary)
            with ZipFile(root/'bad.zip','w') as archive:archive.writestr('../escape','x')
            with self.assertRaises(ValueError):release.extract_archive(root/'bad.zip',root/'out')
            self.assertFalse((root/'escape').exists())


if __name__=='__main__':unittest.main()
