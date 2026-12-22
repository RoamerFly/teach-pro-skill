"""Teaching decisions and evidence invalidation, independent of browser availability."""
import tempfile
from pathlib import Path
import unittest

from test_decision_reading import advice, row
from readability import fingerprint


class PresentationTests(unittest.TestCase):
    def test_inaccessible_attempt_is_not_an_ability_observation(self):
        for reason in ('missing', 'ambiguous', 'blocked', 'unverified'):
            for result in ('gap', 'correct'):
                attempt = row('application', result=result, presentation=reason)
                self.assertEqual(advice([attempt])['observations'][0]['role'], 'unused')
                current = row('transfer', result='correct', presentation='available')
                self.assertEqual(advice([current, attempt])['state'], advice([current])['state'])
        self.assertEqual(advice([row('application', result='gap')])['state'], 'gap')

    def test_dependencies_and_action_sequence_are_bound(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            for name in ('assets', 'lessons', 'lesson-plans', 'media'):
                (root / name).mkdir()
            page = root / 'lessons/lesson.html'
            versions = set()
            for file in (page, root/'lesson-plans/lesson.json', root/'assets/base.css',
                         root/'assets/demo.js', root/'media/illustration.svg'):
                file.write_bytes(b'abc')
            actions = [dict(action='click', selector='#next'), dict(action='click', selector='#reset')]
            for file in root.rglob('*'):
                if file.is_file():
                    versions.add(fingerprint(page, actions))
                    file.write_bytes(b'def')
            versions.add(fingerprint(page, actions))
            versions.add(fingerprint(page, actions[::-1]))
            self.assertEqual(len(versions), 7)
            alias = root / 'assets' / '..' / 'lessons' / page.name
            self.assertEqual(fingerprint(page, actions), fingerprint(alias, actions))
            self.assertEqual(fingerprint(page, [dict(action='fill', selector='input', value='a')]),
                             fingerprint(page, [dict(action='fill', selector='input', value='b')]))
