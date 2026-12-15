"""Keep desktop authoring instructions and the preview command in sync."""
import contextlib
import io
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import Mock, patch

SKILL = Path(__file__).resolve().parents[1] / 'teach-pro'
sys.path.insert(0, str(SKILL / 'scripts'))
import preview_course


class DesktopAuthoringTests(unittest.TestCase):
    def test_scope_is_explicit_in_the_authoring_path(self):
        for name in ('SKILL.md', 'AUTHORING.md', 'QUALITY-CHECKLIST.md',
                     'TEACHING-QUALITY-GATES.md'):
            text = (SKILL / name).read_text('utf-8')
            self.assertIn('800×650', text, name)
            self.assertIn('桌面', text, name)
        for path in [*SKILL.glob('*.md'), *SKILL.glob('templates/*.html'),
                     *SKILL.glob('template-library/**/*.md'), SKILL / 'scripts/check_course.py']:
            self.assertNotRegex(path.read_text('utf-8'), r'手机|平板|移动端|窄屏|窄窗口', path)

    def test_each_step_keeps_full_and_visible_desktop_views(self):
        tab = Mock()
        tab.evaluate.return_value = 30
        result = preview_course.capture_state(tab, Path('out'), 'step-01')
        self.assertEqual(result, {'viewport_image': 'step-01-viewport.png',
                                  'full_image': 'step-01.png', 'overflow_x_px': 30})
        self.assertEqual([c.kwargs for c in tab.screenshot.call_args_list], [
            {'path': Path('out/step-01-viewport.png')},
            {'path': Path('out/step-01.png'), 'full_page': True}])

    def test_preview_dimensions_and_manual_steps(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / 'course'
            root.mkdir()
            (root / 'index.html').write_text('<main>lesson</main>', encoding='utf-8')
            (root / 'COURSE.md').touch()
            for flags, expected in [([], (1280, 900)), (['--width', '800', '--height', '650'], (800, 650))]:
                out = Path(tmp) / str(expected[0])
                stream = io.StringIO()
                with patch.object(sys, 'argv', ['preview', str(root), '--json', '--browser-out', str(out), *flags]), \
                     patch.object(preview_course, 'capture', return_value={'status': 'captured'}) as capture, \
                     contextlib.redirect_stdout(stream):
                    self.assertEqual(preview_course.main(), 0)
                self.assertEqual(capture.call_args.args[3:], (expected[0], [], expected[1]))
                self.assertIn('800×650', json.loads(stream.getvalue())['manual'][0])
            with patch.object(sys, 'argv', ['preview', str(root), '--json', '--height', '0']), \
                 contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(preview_course.main(), 2)
