/* Rich questions and multiple response regions in one task; no real model or desktop. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const {execFileSync,spawn}=require('node:child_process'),{chromium}=require('playwright');
const repo=path.resolve(__dirname,'..'),python=process.env.TEACH_PRO_PYTHON||'python';
const course=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'teach-rich-question-')),'course');
const qa=path.resolve(process.env.RICH_QUESTION_QA_DIR||'../competition-work/homework-rich-question');
const errors=[],failed=[],remote=[],calls=[];let runtime,browser;
const mock=http.createServer((req,res)=>{let body='';req.on('data',d=>body+=d);req.on('end',()=>{calls.push(JSON.parse(body));res.setHeader('Content-Type','text/event-stream');res.end('data: '+JSON.stringify({choices:[{delta:{content:'已读取本次图表作答和计算结果。'},finish_reason:'stop'}]})+'\n\ndata: [DONE]\n\n');});});
const fixtures=`
<section id="rich-image"><h2>图形与数值解释</h2>
 <div data-homework data-homework-title="读图并解释">
  <figure><svg data-homework-question class="rich-test-diagram" viewBox="0 0 400 120" role="img" aria-label="横条表示40，蓝色部分占一半；求蓝色部分代表的值">
   <defs><linearGradient id="rich-gradient"><stop stop-color="#3157d5"/><stop offset="1" stop-color="#74d4aa"/></linearGradient><clipPath id="rich-clip"><rect width="200" height="65"/></clipPath><g id="rich-shape"><rect width="400" height="65" fill="url(#rich-gradient)"/></g></defs>
   <use href="#rich-shape" clip-path="url(#rich-clip)" y="25"/></svg></figure>
  <div data-homework-response><label for="rich-result">数值</label><input id="rich-result" type="number" data-save-key="rich-result"></div>
  <div data-homework-response><label for="rich-reason">依据</label><textarea id="rich-reason" data-save-key="rich-reason"></textarea></div>
  <label for="rich-extra">另一种表达（兼容未包裹字段）</label><input id="rich-extra" data-save-key="rich-extra">
 </div></section>
<section id="rich-formula"><h2>条件与公式共同构成题干</h2><div data-homework data-homework-title="解释更新结果">
 <p data-homework-question>已知a=1、起点x=3、η=0.2，解释下面的更新式并计算下一位置。<button data-annotation="符号含义">学习率η</button>控制步长。</p>
 <p data-homework-question><span id="rich-math-guide">下标next代表更新后的位置。</span><math aria-describedby="rich-math-guide"><mrow><msub><mi>x</mi><mi>next</mi></msub><mo>=</mo><mo>(</mo><mn>1</mn><mo>−</mo><mn>2</mn><mi>η</mi><mi>a</mi><mo>)</mo><mi>x</mi></mrow></math></p>
 <div data-homework-response><label for="rich-math-answer">计算解释</label><textarea id="rich-math-answer" data-save-key="rich-math-answer"></textarea></div>
</div></section>
<section id="rich-quiz"><h2>题干在选项之外</h2><p id="rich-external">蓝色部分占总量40的一半，应得到多少？</p>
 <div data-quiz data-save-key="rich-quiz" aria-describedby="rich-external"><div class="quiz-options">
 <label><input type="radio" name="rich-choice" value="20">20</label><label><input type="radio" name="rich-choice" value="40">40</label></div></div></section>
<section id="rich-quiz-image"><h2>选择题内的图形</h2><div data-quiz data-save-key="rich-quiz-image" data-homework-title="识别蓝色部分">
 <p>图中蓝色部分占整体的多少？</p><svg viewBox="0 0 200 60" role="img" aria-label="200单位横条的前100单位为蓝色"><rect width="200" height="60" fill="#d9e0eb"/><rect width="100" height="60" fill="#3157d5"/></svg>
 <div class="quiz-options"><label><input type="radio" name="rich-image-choice" value="half">一半</label><label><input type="radio" name="rich-image-choice" value="all">全部</label></div><div data-quiz-feedback></div></div></section>`;
(async()=>{try{
 fs.mkdirSync(qa,{recursive:true});execFileSync(python,['-X','utf8','-B','teach-pro/scripts/build_example.py',course,'--stage','lesson'],{cwd:repo,windowsHide:true});
 const filename=path.join(course,'lessons/0001-mean-and-median.html');fs.writeFileSync(filename,fs.readFileSync(filename,'utf8').replace('</article>',fixtures+'</article>'));
 runtime=spawn(python,['-X','utf8','-B','-u','serve_course.py','--session-only','--no-browser','--port','0'],{cwd:course,windowsHide:true});runtime.stderr.resume();
 const base=await new Promise((resolve,reject)=>{let log='';const timer=setTimeout(()=>reject(Error('startup timeout')),10000);runtime.stdout.on('data',d=>{log+=d;const m=log.match(/Course ready: (http:\/\/127\.0\.0\.1:\d+)\//);if(m){clearTimeout(timer);resolve(m[1]);}});runtime.once('error',reject);});
 await new Promise(r=>mock.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({headless:true,executablePath:process.env.TEACH_PRO_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const context=await browser.newContext({viewport:{width:1440,height:1000}});await context.route('**/*',r=>{const u=new URL(r.request().url());if(['http:','https:'].includes(u.protocol)&&u.hostname!=='127.0.0.1'){remote.push(u.href);return r.abort();}return r.continue();});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.url());});
 const open=async key=>{if(await page.locator('.homework-dialog').evaluate(e=>e.open))await page.locator('.homework-close').click();await page.locator(`[data-homework-open][data-homework-key="${key}"]`).click();};
 await page.goto(base+'/lessons/0001-mean-and-median.html');await page.waitForSelector('[data-homework-open]');
 assert.equal(await page.locator('main input[data-save-key]:visible, main textarea[data-save-key]:visible').count(),0,'all grouped answers must be inside the dialog');
 await open('rich-result');
 assert.equal(await page.locator('.homework-panel.is-current .homework-question svg').count(),1,'image-only question must remain visible');
 assert.equal(await page.locator('.homework-panel.is-current svg.rich-test-diagram').count(),1,'SVG-root question retains its presentation class');
 assert(await page.locator('#rich-result').isVisible());assert(await page.locator('#rich-reason').isVisible());
 const links=await page.locator('.homework-panel.is-current > .homework-question').evaluate(root=>{
  const use=root.querySelector('use'),shape=root.querySelector(use.getAttribute('href'));
  return {shape:!!shape,clip:!!root.querySelector('#'+use.getAttribute('clip-path').match(/#([^)]*)/)[1]),gradient:!!root.querySelector('#'+shape.querySelector('rect').getAttribute('fill').match(/#([^)]*)/)[1])};});
 assert.deepEqual(links,{shape:true,clip:true,gradient:true});
 await page.locator('#rich-result').fill('20');assert.equal(await page.locator('[data-homework-open][data-homework-key="rich-result"]').innerText(),'开始作答');
 await page.locator('#rich-reason').fill('总量40，一半是20。');await page.locator('.homework-finish').click();
 assert(await page.locator('.homework-dialog').evaluate(e=>e.open));await page.locator('#rich-extra').fill('40×1/2=20');await page.locator('.homework-finish').click();
 await open('rich-math-answer');assert((await page.locator('.homework-panel.is-current').innerText()).includes('起点x=3'));assert.equal(await page.locator('.homework-panel.is-current math').count(),1);
 assert((await page.locator('.homework-panel.is-current').innerText()).includes('学习率η'));assert.equal(await page.locator('.homework-panel.is-current .homework-question button').count(),0);
 assert(await page.locator('.homework-panel.is-current math').evaluate(e=>e.closest('.homework-question').contains(document.getElementById(e.getAttribute('aria-describedby')))));
 await page.screenshot({path:path.join(qa,'formula-question-desktop.png'),animations:'disabled'});
 await page.locator('#rich-math-answer').fill('更新系数0.6，下一位置1.8。');await page.locator('.homework-finish').click();
 await open('rich-quiz');assert((await page.locator('.homework-panel.is-current').innerText()).includes('总量40的一半'));await page.locator('input[name="rich-choice"][value="20"]').check();await page.locator('.homework-finish').click();
 assert.equal(await page.locator('#rich-quiz-image > .homework-entry svg').count(),1,'classroom quiz retains its diagram');
 assert.equal(await page.locator('[data-quiz-feedback]').count(),1,'feedback remains a single live region');
 await open('rich-quiz-image');assert.equal(await page.locator('.homework-panel.is-current svg').count(),1);await page.locator('input[name="rich-image-choice"][value="half"]').check();await page.locator('.homework-finish').click();
 assert(await page.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.length===new Set(ids).size;}),'copied questions must have unique IDs');
 await page.waitForFunction(()=>document.querySelector('.sync-status').dataset.state==='saved');
 const fields=JSON.parse(fs.readFileSync(path.join(course,'learner-submissions/0001-mean-and-median.json'),'utf8')).fields;
 for(const [k,v] of Object.entries({'rich-result':'20','rich-reason':'总量40，一半是20。','rich-extra':'40×1/2=20','rich-math-answer':'更新系数0.6，下一位置1.8。','rich-quiz':'20','rich-quiz-image':'half'}))assert.equal(fields[k],v);
 await page.reload();await page.waitForSelector('[data-homework-open]');await open('rich-result');assert.equal(await page.locator('#rich-reason').inputValue(),'总量40，一半是20。');await page.locator('.homework-close').click();
 await page.evaluate(async port=>{const {token}=await(await fetch('/api/tutor/bootstrap')).json();const r=await fetch('/api/tutor/config',{method:'POST',headers:{'Content-Type':'application/json','X-Teach-Token':token},body:JSON.stringify({kind:'custom',provider:'本机图表验证',model:'mock',api_key:'',mode:'local',base_url:`http://127.0.0.1:${port}/v1`,max_tokens:null,thinking:'disabled',remember_key:false})});if(!r.ok)throw Error(await r.text());},mock.address().port);
 await page.reload();await page.waitForSelector('[data-homework-open]');await open('rich-result');await page.locator('#rich-reason').fill('最新解释：蓝色横条覆盖一半，40乘0.5得到20。');await page.locator('.homework-close').click();
 await page.locator('.tutor-open').click();await page.locator('#tutor-message').fill('检查我的图表作答和计算。');await page.locator('.tutor-send').click();await page.waitForFunction(()=>document.querySelector('.tutor-question').getAttribute('aria-busy')==='false');
 assert(calls.at(-1).messages.at(-1).content.includes('最新解释：蓝色横条'));assert(calls.at(-1).messages.at(-1).content.includes('下一位置1.8'));assert(calls.at(-1).messages.map(m=>m.content).join('\n').includes('横条表示40，蓝色部分占一半'));await page.locator('[data-tutor-close]').click();
 for(const width of [1440,390])for(const theme of ['light','dark']){await page.setViewportSize({width,height:1000});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);await open('rich-result');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:path.join(qa,`rich-question-${width}-${theme}.png`),animations:'disabled'});}
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);assert.deepEqual(remote,[]);
 fs.writeFileSync(path.join(qa,'results.json'),JSON.stringify({passed:true,imageOnly:true,svgReferences:true,multipleQuestionBlocks:true,multipleResponseRegions:true,externalQuizQuestion:true,classroomQuizImage:true,uniqueIDs:true,fileRestore:true,immediateTutor:true,layouts:4,errors,failed,remote},null,2));
 console.log('PASS: rich questions, SVG/MathML references, grouped fields, quizzes, file restore, immediate Tutor and 4 layouts.');
 }finally{await browser?.close();runtime?.kill();await new Promise(r=>mock.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
