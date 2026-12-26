"""Exercise the maintenance installer only in temporary profiles."""
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import install_local


class Install(unittest.TestCase):
    def test_backup_and_recovery(self):
        with tempfile.TemporaryDirectory() as tmp:
            home = Path(tmp).resolve()
            dest = home / 'skills/teach-pro'
            dest.mkdir(parents=True)
            old = b'---\nname: teach-pro\n---\nold'
            (dest / 'SKILL.md').write_bytes(old)
            real = install_local.inspect

            def fail_after_swap(path, files):
                if path == dest:
                    raise ValueError('simulated post-install failure')
                return real(path, files)

            with patch.object(install_local, 'inspect', fail_after_swap):
                with self.assertRaisesRegex(ValueError, 'simulated'):
                    install_local.install(home)
            self.assertEqual((dest / 'SKILL.md').read_bytes(), old)
            result = install_local.install(home)
            self.assertTrue(result['manual'] and result['anime'])
            self.assertEqual((Path(result['backup']) / 'SKILL.md').read_bytes(), old)
            self.assertTrue((dest / 'template-library/motion/capabilities.md').is_file())
            self.assertEqual(list((home / 'skills').iterdir()), [dest])

    def test_foreign_directory(self):
        with tempfile.TemporaryDirectory() as tmp:
            file = Path(tmp) / 'skills/teach-pro/SKILL.md'
            file.parent.mkdir(parents=True)
            file.write_text('name: another', encoding='utf8')
            with self.assertRaisesRegex(ValueError, 'not Teach Pro'):
                install_local.install(tmp)
            self.assertTrue(file.exists())
