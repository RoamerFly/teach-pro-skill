const {recordTools}=require('./helpers/homework.cjs');
/* Homework dialog, existing fields, file sync and immediate Tutor context in a real browser. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const {spawn,execFileSync}=require('node:child_process');const {pathToFileURL}=require('node:url');const {chromium}=require('playwright');
const repo=path.resolve(__dirname,'..'),python=process.env.TEACH_PRO_PYTHON||'python';
const course=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'teach-homework-')),'course');
const qa=path.resolve(process.env.HOMEWORK_QA_DIR||'../competition-work/homework-browser');let runtime,browser;
const calls=[],errors=[],failures=[],remote=[];
const upstream=http.createServer((req,res)=>{let raw='';req.on('data',d=>raw+=d);req.on('end',()=>{calls.push(JSON.parse(raw));res.setHeader('Content-Type','text/event-stream');res.end('data: '+JSON.stringify({choices:[{delta:{content:'收到作业弹窗中的最新回答。'},finish_reason:'stop'}]})+'\n\ndata: [DONE]\n\n');});});
async function start(){runtime=spawn(python,['-X','utf8','-B','-u','serve_course.py','--session-only','--no-browser','--port','0'],{cwd:course,windowsHide:true});runtime.stderr.resume();return new Promise((resolve,reject)=>{let text='';const timer=setTimeout(()=>reject(Error('startup timeout')),10000);runtime.once('error',reject);runtime.stdout.on('data',d=>{text+=d;const m=text.match(/Course ready: (http:\/\/127\.0\.0\.1:\d+)\//);if(m){clearTimeout(timer);resolve(m[1]);}});});}
(async()=>{try{
 fs.mkdirSync(qa,{recursive:true});execFileSync(python,['-X','utf8','-B','scripts/build_interactive_example.py',course],{cwd:repo,windowsHide:true});
 const base=await start();await new Promise(r=>upstream.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({headless:true,executablePath:process.env.TEACH_PRO_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
 await context.route('**/*',r=>{const u=new URL(r.request().url());if(['http:','https:'].includes(u.protocol)&&u.hostname!=='127.0.0.1'){remote.push(u.href);return r.abort();}return r.continue();});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failures.push([r.status(),r.url()]);});
 const ready=async()=>page.waitForSelector('[data-homework-open]');
 const button=key=>page.locator(`[data-homework-open][data-homework-key="${key}"]`);
 const open=async key=>{if(await page.locator('.homework-dialog').evaluate(d=>d.open))await page.locator('.homework-close').click();await button(key).click();assert(await page.locator('.homework-dialog').evaluate(d=>d.open));};
 const close=async()=>{await page.locator('.homework-close').click();};
 await page.goto(base+'/lessons/0001-mean-and-median.html');await ready();
 assert.equal(await page.locator('textarea:visible').count(),0);assert(!(await page.locator('#lesson-questions').isVisible()));
 assert.equal(await page.locator('main [data-save-key]').count(),4);
 assert.equal(await button('lesson-0001-evidence').innerText(),'开始作答');
 const pendingColor=await button('lesson-0001-evidence').evaluate(b=>getComputedStyle(b).backgroundColor);
 await open('lesson-0001-outlier-prediction');
 const prediction=await page.locator('.homework-panel.is-current').innerText();
 assert(prediction.includes('10、20、20、30、70'));assert(prediction.includes('700元'));assert(prediction.includes('均值与中位数分别怎样变化'));
 assert.equal(prediction.split('探索前预测（选填）').length-1,1);
 await page.screenshot({path:path.join(qa,'prediction-complete-desktop.png'),animations:'disabled'});
 await page.locator('.homework-finish').click();assert.equal(await page.locator('.homework-dialog').evaluate(d=>d.open),false);
 await open('lesson-0001-evidence');assert((await page.locator('.homework-dialog').boundingBox()).width>1300);
 assert((await page.locator('.homework-panel.is-current').innerText()).includes('四位同学'));
 await page.locator('#lesson-evidence').fill('   ');assert.equal(await button('lesson-0001-evidence').innerText(),'开始作答');
 await page.locator('#lesson-evidence').fill('均值40、中位数25；替换后均值265，中位数25。');assert.equal(await button('lesson-0001-evidence').innerText(),'继续作答');
 const answeredColor=await button('lesson-0001-evidence').evaluate(b=>getComputedStyle(b).backgroundColor);assert.notEqual(pendingColor,answeredColor);
 await page.locator('.homework-finish').click();assert.equal(await page.evaluate(()=>document.activeElement.dataset.homeworkKey),'lesson-0001-evidence');
 await page.waitForFunction(()=>document.querySelector('.sync-status').dataset.state==='saved');
 let saved=JSON.parse(fs.readFileSync(path.join(course,'learner-submissions/0001-mean-and-median.json'),'utf8')).fields;
 assert(saved['lesson-0001-evidence'].includes('265'));
 await page.reload();await ready();assert.equal(await button('lesson-0001-evidence').innerText(),'已作答');
 await open('lesson-0001-evidence');assert((await page.locator('#lesson-evidence').inputValue()).includes('265'));
 await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>document.activeElement.dataset.homeworkKey),'lesson-0001-evidence');
 await open('lesson-0001-questions');await page.locator('#lesson-questions').fill('疑难：中间两个位置何时变化？');await page.locator('.homework-finish').click();assert.equal(await button('lesson-0001-questions').innerText(),'已记录疑难');
 // Programmatic experiment submission still targets the original field after it moves.
 await page.locator('#stats-tail').evaluate(e=>{e.value='700';e.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.locator('[data-action=record]').click();assert((await page.locator('#stats-record').inputValue()).includes('156'));assert.equal(await button('lesson-0001-outlier-record').innerText(),'已记录');
 // Quiz answering status means a submitted value; correctness feedback remains independent.
 await page.goto(base+'/practice/entry-assessment.html');await ready();assert.equal(await page.locator('textarea:visible').count(),0);
 await open('entry-mean');await page.locator('input[value=mean-20]').check();assert.equal(await button('entry-mean').innerText(),'继续作答');
 await page.locator('[data-quiz-submit]').click();assert.equal(await button('entry-mean').innerText(),'已作答');assert(await page.locator('[data-quiz-feedback]').evaluate(e=>e.classList.contains('is-wrong')));
 await page.locator('input[value=mean-30]').check();await page.locator('[data-quiz-submit]').click();assert(await page.locator('[data-quiz-feedback]').evaluate(e=>e.classList.contains('is-correct')));
 await page.locator('[data-homework-next]').click();await page.locator('#entry-explanation').fill('总额150除以五天，平均30。');await page.locator('.homework-finish').click();
 await page.waitForFunction(()=>document.querySelector('.sync-status').dataset.state==='saved');
 await page.goto(base+'/lessons/0002-gradient-descent.html');await ready();await open('lesson-0002-first-step');
 await page.locator('#gradient-short').fill('0');assert.equal(await button('lesson-0002-first-step').innerText(),'继续作答');
 await page.locator('#gradient-explain').fill('更新系数为0时到谷底，为负1时等幅交替。');assert.equal(await button('lesson-0002-first-step').innerText(),'继续作答');await close();
 // The configured local mock receives all current fields even if a different homework panel is active.
 await page.evaluate(async port=>{const {token}=await(await fetch('/api/tutor/bootstrap')).json();const r=await fetch('/api/tutor/config',{method:'POST',headers:{'Content-Type':'application/json','X-Teach-Token':token},body:JSON.stringify({kind:'custom',provider:'本机作业验证',model:'mock',api_key:'',mode:'local',base_url:`http://127.0.0.1:${port}/v1`,max_tokens:null,thinking:'disabled',remember_key:false})});if(!r.ok)throw Error(await r.text());},upstream.address().port);
 await page.goto(base+'/lessons/0001-mean-and-median.html');await ready();await open('lesson-0001-evidence');
 await page.locator('#lesson-evidence').fill('最新弹窗回答：先检查人数与中间位置。');await close();
 await page.locator('.tutor-open').click();await page.locator('#tutor-message').fill('解释我刚写的答案。');await page.locator('.tutor-send').click();await page.waitForFunction(()=>document.querySelector('.tutor-question').getAttribute('aria-busy')==='false');
 assert(calls.at(-1).messages.at(-1).content.includes('最新弹窗回答'));assert(calls.at(-1).messages.at(-1).content.includes('156'));assert(calls.at(-1).messages.at(-1).content.includes('中间两个位置何时变化'));await page.locator('[data-tutor-close]').click();
 page.once('dialog',d=>d.dismiss());await recordTools(page);await page.locator('[data-save-clear]').click();assert.equal(await button('lesson-0001-evidence').innerText(),'继续作答');
 page.once('dialog',d=>d.accept());await recordTools(page);await page.locator('[data-save-clear]').click();assert.equal(await button('lesson-0001-evidence').innerText(),'开始作答');assert.equal(await page.locator('#lesson-evidence').inputValue(),'');
 const download=page.waitForEvent('download');await recordTools(page);await page.locator('[data-save-export]').click();const data=JSON.parse(fs.readFileSync(await(await download).path(),'utf8'));assert.equal(data.fields['lesson-0001-evidence'],'');
 const layouts=[];
 for(const width of [1440,1024,800])for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:1000});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  await page.evaluate(()=>{const e=document.querySelector('#practice');window.scrollTo({top:e.getBoundingClientRect().top+scrollY-100,behavior:'instant'});});await page.screenshot({path:path.join(qa,`classroom-${width}-${theme}.png`),animations:'disabled'});
  await open('lesson-0001-evidence');await page.locator('#lesson-evidence').fill('这是用于界面检查的模拟回答。');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert(await page.locator('.homework-dialog').evaluate(d=>d.scrollWidth<=d.clientWidth+1));
  await page.screenshot({path:path.join(qa,`homework-${width}-${theme}.png`),animations:'disabled'});
  layouts.push({width,theme});await close();
 }
 await page.emulateMedia({media:'print'});
 // Print the authored question and blank workspace without the learner's private draft.
 assert(await page.locator('#practice h2').isVisible());
 assert(await page.locator('#practice .homework-paper').isVisible());
 assert(await page.locator('#practice .homework-paper-blank').evaluate(e => getComputedStyle(e,'::after').content.includes('作答区')));
 assert(await page.locator('#lesson-evidence').isHidden());
 await page.pdf({path:path.join(qa,'homework-print.pdf')});await page.emulateMedia({media:'screen',reducedMotion:'reduce'});
 const offline=await context.newPage();await offline.goto(pathToFileURL(path.join(course,'lessons/0001-mean-and-median.html')).href);await offline.locator('[data-homework-open][data-homework-key="lesson-0001-evidence"]').click();await offline.locator('#lesson-evidence').fill('离线弹窗作答。');await offline.reload();await offline.waitForFunction(()=>document.querySelector('[data-homework-key="lesson-0001-evidence"]')?.textContent==='继续作答');await offline.close();
 const nojs=await browser.newContext({javaScriptEnabled:false});const plain=await nojs.newPage();await plain.goto(pathToFileURL(path.join(course,'lessons/0001-mean-and-median.html')).href);assert(await plain.locator('#lesson-evidence').isVisible());await nojs.close();
 assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);assert.deepEqual(remote,[]);
 const result={passed:true,layouts,mockCalls:calls.length,errors,failedRequests:failures,externalRequests:remote};fs.writeFileSync(path.join(qa,'results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 }finally{await browser?.close();runtime?.kill();await new Promise(r=>upstream.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
