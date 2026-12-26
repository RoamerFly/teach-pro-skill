"""Media authoring, allowlist parity and transactional course rendering."""
import hashlib
import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest

SKILL = Path(__file__).resolve().parents[1] / 'teach-pro'
sys.path.insert(0, str(SKILL / 'scripts'))
from render_planned_course import install_media, MEDIA, render_with_report


class CourseMedia(unittest.TestCase):
    def test_declared_files_only(self):
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp).resolve()
            course = source / 'out'
            course.mkdir()
            media = source / 'media'
            media.mkdir()
            (media / 'demo.png').write_bytes(b'test')
            (media / 'empty.png').touch()
            (media / 'draft.wav').write_bytes(b'private')
            report = install_media(source, course, ['demo.png'])
            self.assertEqual(report, [dict(file='media/demo.png', size=4, sha256=hashlib.sha256(b'test').hexdigest())])
            self.assertFalse((course / 'media/draft.wav').exists())
            for bad in ['demo.png', ['../demo.png'], ['.hidden.jpg'], ['empty.png'], ['missing.ogg'],
                        ['code.js'], ['C:/x.wav'], ['draft.wav','DRAFT.WAV']]:
                with self.assertRaises(ValueError):
                    install_media(source, course, bad)
            self.assertIn('.wav', MEDIA)

    def test_media_contract_and_atomic_build(self):
        from test_tutor_defaults import server
        self.assertEqual(MEDIA, server.MEDIA)
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            source, target = root / 'author', root / 'course'
            shutil.copytree(SKILL / 'references/examples/recipe-ratios', source)
            manifest = source / 'course.json'
            data = json.loads(manifest.read_text(encoding='utf8'))
            data['media'] = ['现场 1.vtt', '未到场.png']
            manifest.write_text(json.dumps(data), encoding='utf8')
            (source / 'media').mkdir()
            caption = source / 'media/现场 1.vtt'
            caption.write_bytes('WEBVTT\n\n00:00.000 --> 00:01.000\n每杯量\n'.encode())
            with self.assertRaisesRegex(ValueError, '未到场'):
                render_with_report(source, target)
            self.assertFalse(target.exists())
            data['media'].pop()
            manifest.write_text(json.dumps(data), encoding='utf8')
            _, report = render_with_report(source, target)
            self.assertEqual((target / 'media' / caption.name).read_bytes(), caption.read_bytes())
            self.assertEqual(report['media'][0]['sha256'], hashlib.sha256(caption.read_bytes()).hexdigest())
