const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const repo = path.resolve(__dirname,'..');
const demo = path.join(repo,'example/showcase/modern-ui-ux-handbook');
test('The UI handbook links each lesson and ships its local components', () => {
  const home = fs.readFileSync(path.join(demo,'index.html'),'utf8');
  const lessons = fs.readdirSync(path.join(demo,'lessons')).filter(f=>f.endsWith('.html'));
  assert.equal(lessons.length,86);
  for (const name of lessons) {
    assert.ok(home.includes('./lessons/'+name),name);
    const html = fs.readFileSync(path.join(demo,'lessons',name),'utf8');
    assert.ok(html.includes('data-course-key="ui-interaction-studio"'),name);
    for (const [,src] of html.matchAll(/<script[^>]* src="([^"]+)"/g)) {
      assert.ok(fs.existsSync(path.join(demo,'lessons',src)),src);
    }
  }
  for(const file of ['learner-submissions','learner-chats','.tutor-settings.json'])
    assert.ok(!fs.existsSync(path.join(demo,file)));
});
test('Fresh course builds include the current runtime and masked API key field', () => {
  const {execFileSync} = require('node:child_process');
  const temp = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'teach-runtime-test-'));
  const demo = path.join(temp,'course');
  try {
    execFileSync(process.env.TEACH_PRO_PYTHON || (process.platform === 'win32' ? 'python' : 'python3'),
      ['-X','utf8','-B',path.join(repo,'teach-pro/scripts/build_example.py'),demo,'--stage','lesson'], {windowsHide:true});
    for(const file of ['style.css','course.js','sync.js','tutor.js','tutor-settings.js','tutor-markdown.js'])assert.deepEqual(fs.readFileSync(path.join(demo,'assets',file)),fs.readFileSync(path.join(repo,'teach-pro/assets',file)));
    for(const file of ['serve_course.py','tutor_chat.py','credential_store.py'])assert.deepEqual(fs.readFileSync(path.join(demo,file)),fs.readFileSync(path.join(repo,'teach-pro/assets',file)));
    const entry = {win32:'cmd',darwin:'command',linux:'sh'}[process.platform];
    assert.deepEqual(fs.readdirSync(demo).filter(n=>n.startsWith('start-course.')),['start-course.'+entry]);
    const settings=fs.readFileSync(path.join(demo,'settings.html'),'utf8');assert(settings.includes('name="api_key" type="password"'));assert(settings.includes('name="remember_key" type="checkbox" checked'));
  } finally {
    fs.rmSync(temp, {recursive:true, force:true});
  }
});
