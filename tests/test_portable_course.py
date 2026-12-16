"""Course portability checks. Use local fixtures, never download code during unit tests."""
import contextlib
import io
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
import venv

SKILL = Path(__file__).resolve().parents[1] / 'teach-pro'
sys.path.insert(0, str(SKILL / 'scripts'))
import portable_course as portable
import launchers
from render_planned_course import render_with_report


class PortableCourseTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.source = SKILL / 'references/examples/recipe-ratios'
        self.course = self.root / 'course moved'
        self.cache = self.root / 'cache'

    def test_missing_base_interpreter_does_not_block_startup(self):
        self.course.mkdir()
        runtime = self.course / '.teach-runtime'
        if os.name == 'nt':
            venv.EnvBuilder(with_pip=False).create(runtime)
            (runtime / 'pyvenv.cfg').write_text('home = Z:\\does-not-exist\\python311\n', 'ascii')
            launches = [[os.environ['COMSPEC'], '/d', '/c', 'start-course.cmd']]
        else:
            (runtime / 'bin').mkdir(parents=True)
            python = runtime / 'bin/python'
            python.write_text('#!/bin/sh\nexit 97\n', 'ascii')
            python.chmod(0o755)
            launches = [['sh', 'start-course.sh'], ['sh', 'start-course.command']]
        shutil.copyfile(SKILL / 'assets/serve_course.py', self.course / 'serve_course.py')
        for system in launchers.FILES:
            launchers.write_entry(self.course, system)
        env = dict(os.environ, PATH=str(Path(sys.executable).parent) + os.pathsep + os.environ['PATH'])
        for cmd in launches + [[sys.executable, 'serve_course.py']]:
            with self.subTest(cmd=cmd):
                p = subprocess.run(cmd + ['--help'], cwd=self.course, capture_output=True,
                                   env=env, stdin=subprocess.DEVNULL, timeout=20)
                self.assertEqual(p.returncode, 0, p.stderr)
                self.assertIn(b'Open the course with automatic local answer sync', p.stdout)
                self.assertTrue(runtime.is_dir())

    def test_strict_build_rejects_changed_cache_before_extracting(self):
        self.cache.mkdir()
        archive = self.cache / portable.SOURCES[0][0].rsplit('/', 1)[1]
        archive.write_bytes(b'wrong archive')
        with patch.object(portable, 'urlopen', side_effect=AssertionError), self.assertRaisesRegex(ValueError, 'SHA-256'):
            render_with_report(self.source, self.course, runtime='windows-x64', cache=self.cache)
        self.assertFalse(self.course.exists())
        self.assertEqual(archive.read_bytes(), b'wrong archive')

    def test_system_mode_is_offline_and_does_not_bundle_any_environment(self):
        with patch.object(portable, 'urlopen', side_effect=AssertionError):
            course, result = render_with_report(self.source, self.course, runtime='system')
        self.assertEqual(result['runtime'], 'system')
        self.assertFalse((course / '.teach-portable').exists())
        self.assertIn('.teach-portable/', (course / '.gitignore').read_text('utf-8'))

    def test_auto_mode_reports_failure_and_strict_mode_propagates_it(self):
        stderr = io.StringIO()
        with patch.object(sys, 'platform', 'win32'), patch.object(portable, 'install', side_effect=OSError('offline')), \
                contextlib.redirect_stderr(stderr):
            self.assertEqual(portable.attach(self.course, 'auto'), 'system')
            self.assertIn('offline', stderr.getvalue())
            with self.assertRaises(OSError):
                portable.attach(self.course, 'windows-x64')

    def test_existing_course_preserves_custom_launcher_and_portable_install(self):
        render_with_report(self.source, self.course, runtime='system')
        f = self.course / 'start-course.cmd'
        if not f.exists():
            launchers.write_entry(self.course, 'windows')
        original = f.read_bytes()
        f.write_bytes(b'custom command')
        with self.assertRaisesRegex(ValueError, 'Custom launcher'):
            portable.add_to_existing(self.course, target='windows-x64')
        self.assertEqual(f.read_bytes(), b'custom command')
        f.write_bytes(original)
        runtime = self.course / '.teach-portable'
        runtime.mkdir()
        with self.assertRaises(FileExistsError):
            portable.add_to_existing(self.course, target='windows-x64')
        self.assertEqual(f.read_bytes(), original)

    def test_cache_must_be_outside_output(self):
        with self.assertRaisesRegex(ValueError, 'cache outside'):
            render_with_report(self.source, self.course, runtime='windows-x64', cache=self.course / 'cache')
        self.assertFalse(self.course.exists())

    def test_download_retry_keeps_digest_gate_and_cache(self):
        import hashlib
        url = 'https://example.invalid/runtime.tar.gz'
        digest = hashlib.sha256(b'valid').hexdigest()
        with patch.object(portable.time, 'sleep'), patch.object(
                portable, 'urlopen', side_effect=[OSError('EOF'), io.BytesIO(b'valid')]) as get:
            self.assertEqual(portable.cached_bytes(self.cache, url, digest), b'valid')
            self.assertEqual(get.call_count, 2)
            self.assertEqual(portable.cached_bytes(self.cache, url, digest), b'valid')
            with self.assertRaisesRegex(ValueError, 'SHA-256'):
                portable.cached_bytes(self.cache, url, '0' * 64)
            self.assertEqual(get.call_count, 2)

    def test_archive_excludes_launchers_but_templates_generate_each_entry(self):
        self.assertFalse(any(p.suffix in {'.cmd', '.command', '.sh', '.bat', '.ps1'} for p in SKILL.rglob('*')))
        for target in portable.TARGETS:
            folder = self.root / target
            with self.subTest(target=target), patch.object(portable, 'install') as install:
                _, result = render_with_report(self.source, folder, runtime=target)
                self.assertEqual(result['runtime'], target)
                install.assert_called_once()
                files = list(folder.glob('start-course.*'))
                self.assertEqual([p.name for p in files], [result['launcher']])
                self.assertEqual(result['launcher'], launchers.FILES[target.split('-')[0]])
                data = files[0].read_bytes()
                self.assertIn(b'.teach-portable', data)
                self.assertEqual(b'\r\n' in data, target.startswith('windows'))
                if not target.startswith('windows') and os.name != 'nt':
                    self.assertTrue(os.access(files[0], os.X_OK))

    def test_upgrade_preserves_custom_unix_entry_and_unrelated_data(self):
        for target in ('macos-arm64', 'linux-x64'):
            folder = self.root / target
            folder.mkdir()
            entry = folder / launchers.FILES[target.split('-')[0]]
            entry.write_text('my own entry', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'Custom launcher'):
                portable.add_to_existing(folder, target=target)
            self.assertEqual(entry.read_text(), 'my own entry')
            entry.unlink()
            keep = folder / 'NOTES.md'
            keep.write_bytes(b'existing notes')
            with patch.object(portable, 'install'):
                portable.add_to_existing(folder, target=target)
            self.assertEqual(keep.read_bytes(), b'existing notes')
            self.assertIn(b'.teach-portable/', (folder / '.gitignore').read_bytes().splitlines())
            self.assertIn(b'python3.13', entry.read_bytes())
