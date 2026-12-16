"""Boundary regression for the shared closed-interval binary search model."""

import shutil
import subprocess
import unittest
from pathlib import Path


NODE = shutil.which("node")
INTERACTIVE = Path(__file__).resolve().parents[1] / "teach-pro" / "assets" / "interactive.js"


@unittest.skipUnless(NODE, "Node is required for the JavaScript model tests")
class BinaryModelTests(unittest.TestCase):
    def run_model(self, assertions):
        script = """
const assert = require('node:assert/strict');
const { binaryStart, binaryStep } = require(process.argv[1]);
function finish(array, target) {
  let state = binaryStart(array, target), iterations = 0;
  while (!state.done) {
    const next = binaryStep(state);
    assert(next.done || next.high - next.low < state.high - state.low);
    state = next;
    iterations++;
  }
  return { state, iterations };
}
""" + assertions
        result = subprocess.run(
            [NODE, "-e", script, str(INTERACTIVE)],
            capture_output=True, encoding="utf-8", check=False, timeout=15,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_rejects_invalid_inputs(self):
        self.run_model("""
for (const array of [[], [2, 1], Array(33).fill(1)]) {
  assert.throws(() => binaryStart(array, 1), /1 .*32.*升序/);
}
for (const bad of ['', 'words', Infinity, NaN, '1e999', null]) {
  assert.throws(() => binaryStart([bad], 1), /有限数字/);
  assert.throws(() => binaryStart([1], bad), /有限数字/);
}
""")

    def test_hit_duplicate_and_missing_preserve_closed_interval(self):
        self.run_model("""
const hit = finish([1, 3, 5, 7, 9, 11, 13], 11);
assert.equal(hit.iterations, 2);
assert.equal(hit.state.found, 5);
const duplicate = finish([1, 3, 3, 3, 7], 3);
assert.equal(duplicate.state.found, 2);
assert.equal(duplicate.state.array[duplicate.state.found], 3);
const missing = finish([1, 3, 5, 7, 9, 11, 13], 8);
assert.equal(missing.state.found, null);
assert(missing.state.low > missing.state.high);
assert.deepEqual(binaryStep(missing.state), missing.state);
""")

    def test_single_and_maximum_length(self):
        self.run_model("""
const single = finish([7], 7);
assert.equal(single.iterations, 1);
assert.equal(single.state.found, 0);
for (const target of [6, 8]) {
  const miss = finish([7], target);
  assert.equal(miss.iterations, 1);
  assert.equal(miss.state.found, null);
}
const max = finish(Array.from({ length: 32 }, (_, i) => i), 31);
assert.equal(max.state.found, 31);
assert.equal(max.iterations, 6);
""")
