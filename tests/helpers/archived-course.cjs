// Optional compatibility checks use a disposable copy from local Git history.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
module.exports = function archivedCourse() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'teach-compat-'));
  process.once('exit', () => fs.rmSync(dir, {recursive: true, force: true}));
  execFileSync(process.env.TEACH_PRO_PYTHON || (process.platform === 'win32' ? 'python' : 'python3'),
    ['-B', path.join(__dirname, 'archived_course.py'), dir], {windowsHide:true});
  return path.join(dir, 'example', 'agent-security');
};
