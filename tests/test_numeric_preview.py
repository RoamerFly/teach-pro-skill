"""Focused boundary tests for the shared numeric models and preview CLI."""

import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


SKILL = Path(__file__).resolve().parents[1] / 'teach-pro'
NODE = shutil.which('node')


@unittest.skipUnless(NODE, 'Node is required for the JavaScript model tests')
class NumericModelsTests(unittest.TestCase):
    def run_model(self, assertions):
        script = """
const assert = require('node:assert/strict');
const { statistics, gradientStep, compareStatistics } = require(process.argv[1]);
""" + assertions
        run = subprocess.run([NODE, '-e', script, str(SKILL / 'assets' / 'interactive.js')],
                             encoding='utf-8', capture_output=True, timeout=15)
        self.assertEqual(run.returncode, 0, run.stdout + run.stderr)

    def test_statistics_scales_and_signed_values(self):
        self.run_model("""
const max = Number.MAX_VALUE, min = Number.MIN_VALUE;
for (let count = 1; count <= 100; count++) {
  for (const value of [max, -max, min, 0]) {
    const result = statistics(Array(count).fill(value));
    assert.equal(result.mean, value);
    assert.equal(result.median, value);
    assert.equal(result.range, 0);
  }
}
const signed = statistics([-max, max, 3]);
assert.equal(signed.mean, 1);
assert.equal(signed.median, 3);
assert.equal(signed.range, Infinity);
assert.equal(statistics([max, max, -max, -max]).mean, 0);
assert.equal(statistics([max, max, -max]).total, max);
assert.equal(statistics([3, 1, 8, 4]).median, 3.5);
const change = compareStatistics([0, 0, 2], 5);
assert.equal(change.meanShift, 1);
assert.equal(change.medianShift, 0);
""")

    def test_nonfinite_inputs_and_gradient_boundary(self):
        self.run_model("""
for (const input of ['', '1e309', Infinity, NaN]) {
  assert.throws(() => statistics([input]), /有限数字/);
  assert.throws(() => gradientStep(input, 0.1), /有限数字/);
}
const finite = gradientStep(1.3e154, 0.2);
assert(Object.values(finite).every(Number.isFinite));
assert.throws(() => gradientStep(1e155, 0.2), /计算范围/);
assert.throws(() => gradientStep(1, Number.MAX_VALUE), /计算范围/);
assert.throws(() => gradientStep(1, -0.1), /学习率/);
assert.throws(() => gradientStep(1, 0.1, 0), /曲率/);
assert.equal(gradientStep(-20, 0, 2).loss, 800);
const diverging = gradientStep(3, 1.2);
assert(Math.abs(diverging.x) > 3 && diverging.loss > 9);
assert.equal(diverging.gradient, 6);
""")


class PreviewPathTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix='teach-preview-')
        self.addCleanup(temp.cleanup)
        self.base = Path(temp.name)
        self.course = self.base / '课程 空格'
        self.course.mkdir()
        (self.course / 'COURSE.md').write_text('# 课程', encoding='utf-8')
        (self.course / 'index.html').write_text('<h1>课程</h1>', encoding='utf-8')

    def cli(self, *arguments):
        # No site-packages: prove the standard-library path and no-browser status.
        run = subprocess.run([sys.executable, '-S', '-X', 'utf8', str(SKILL / 'scripts' / 'preview_course.py'),
                              str(self.course), '--json', *map(str, arguments)],
                             encoding='utf-8', capture_output=True, timeout=15)
        return run.returncode, json.loads(run.stdout)

    def test_inventory_and_nested_output_no_optional_browser(self):
        code, report = self.cli()
        self.assertEqual((code, report['browser']['status']), (0, 'unverified'))
        output = self.base / '截图 空格' / '缺失父级' / '本次'
        code, report = self.cli('--browser-out', output)
        self.assertEqual((code, report['browser']['status']), (3, 'unverified'))
        self.assertEqual(list(output.iterdir()), [])
        self.assertEqual(self.cli('--browser-out', output)[0], 2)

    def test_refuses_existing_files_and_protected_paths(self):
        existing = self.base / 'existing'
        existing.write_bytes(b'keep original')
        self.assertEqual(self.cli('--browser-out', existing)[0], 2)
        self.assertEqual(existing.read_bytes(), b'keep original')
        for target in (self.course / 'missing' / 'forbidden',
                       self.base / 'unused' / '..' / self.course.name / 'forbidden',
                       SKILL / 'forbidden-preview-target'):
            self.assertEqual(self.cli('--browser-out', target)[0], 2)
            self.assertFalse(target.resolve().exists())

    def test_refuses_protected_parent_link_and_dangling_target_link(self):
        alias = self.base / 'alias'
        dangling = self.base / 'dangling'
        try:
            alias.symlink_to(self.course, target_is_directory=True)
            dangling.symlink_to(self.base / 'does-not-exist', target_is_directory=True)
        except OSError as error:
            self.skipTest(f'directory symlink unavailable: {error}')
        self.assertEqual(self.cli('--browser-out', alias / 'missing' / 'forbidden')[0], 2)
        self.assertFalse((self.course / 'missing').exists())
        self.assertEqual(self.cli('--browser-out', dangling)[0], 2)
        self.assertTrue(dangling.is_symlink())
        self.assertFalse((self.base / 'does-not-exist').exists())

    def test_rejects_invalid_operation_before_creating_parents(self):
        steps = self.base / 'steps.json'
        steps.write_text('[{"action":"eval","selector":"body"}]', encoding='utf-8')
        output = self.base / 'missing' / 'out'
        self.assertEqual(self.cli('--browser-out', output, '--steps', steps)[0], 2)
        self.assertFalse(output.parent.exists())

