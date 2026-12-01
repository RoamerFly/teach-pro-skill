const {openHomework,closeHomework,recordTools}=require('./helpers/homework.cjs');
/* Actual browser and loopback service; synthetic data/model only, no paid APIs. */
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const os=require('node:os');const http=require('node:http');
const {spawn,execFileSync}=require('node:child_process');const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const repo=path.resolve(__dirname,'..'),python=process.env.TEACH_PRO_PYTHON||'python';
const qa=path.resolve(process.env.INTERACTIVE_QA_DIR||'../competition-work/interactive-browser');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'teach-interactive-')),course=path.join(root,'course');
const slug='0001-mean-and-median',calls=[],errors=[],failed=[],external=[];let browser,runtime;
const mock=http.createServer((req,res)=>{let body='';req.on('data',d=>body+=d);req.on('end',()=>{calls.push(JSON.parse(body));res.setHeader('Content-Type','text/event-stream');res.end('data: '+JSON.stringify({choices:[{delta:{content:'已结合当前预测与实验记录。'},finish_reason:'stop'}]})+'\n\ndata: [DONE]\n\n');});});
async function start(){
 runtime=spawn(python,['-X','utf8','-B','-u','serve_course.py','--session-only','--no-browser','--port','0'],{cwd:course,windowsHide:true});runtime.stderr.resume();
 return new Promise((resolve,reject)=>{let text='';const timer=setTimeout(()=>reject(new Error('service startup timeout')),10000);runtime.once('error',reject);runtime.stdout.on('data',d=>{text+=d;const m=text.match(/Course ready: (http:\/\/127\.0\.0\.1:\d+)\//);if(m){clearTimeout(timer);resolve(m[1]);}});});
}
async function set(page,selector,value){await page.locator(selector).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));},value);}
async function exportFields(page){const wait=page.waitForEvent('download');await recordTools(page);await page.locator('[data-save-export]').click();const download=await wait;return JSON.parse(fs.readFileSync(await download.path(),'utf8')).fields;}
(async()=>{
 try{
  fs.mkdirSync(qa,{recursive:true});execFileSync(python,['-X','utf8','-B','teach-pro/scripts/build_interactive_example.py',course],{cwd:repo,windowsHide:true});
  const base=await start();await new Promise(resolve=>mock.listen(0,'127.0.0.1',resolve));
  browser=await chromium.launch({headless:true,executablePath:process.env.TEACH_PRO_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
  await context.route('**/*',route=>{const u=new URL(route.request().url());if(['http:','https:'].includes(u.protocol)&&u.hostname!=='127.0.0.1'){external.push(u.href);return route.abort();}return route.continue();});
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push([r.status(),r.url()]);});
  await page.goto(base+'/lessons/'+slug+'.html');
  await page.waitForFunction(()=>document.querySelector('.sync-status')?.dataset.state==='ready');
  assert.equal(await page.locator('textarea:visible').count(),0);await openHomework(page,'#lesson-evidence');
  const long=Array.from({length:24},(_,i)=>`这是第${i+1}行真实作答，用来验证自动长高。`).join('\n');
  await page.locator('#lesson-evidence').fill(long);assert((await page.locator('#lesson-evidence').boundingBox()).height>=200);
  await page.waitForFunction(()=>document.querySelector('.sync-status')?.dataset.state==='saved');await page.reload();
  await page.waitForFunction(()=>document.querySelector('#lesson-evidence').value.includes('第24行'));
  await openHomework(page,'#lesson-evidence');assert((await page.locator('#lesson-evidence').boundingBox()).height>=200);
  await page.locator('#lesson-evidence').fill('均值是总额分摊，中位数是排序的中间位置。');
  await openHomework(page,'#stats-prediction');await page.locator('#stats-prediction').fill('均值变大；人数和居中值不变时，中位数保持20。');
  await closeHomework(page);await set(page,'#stats-tail','700');assert.equal(await page.locator('[data-output=mean]').innerText(),'156');
  assert.equal(await page.locator('[data-output=median]').innerText(),'20');
  await page.locator('[data-action=record]').click();assert((await page.locator('#stats-record').inputValue()).includes('156'));
  await page.waitForFunction(()=>document.querySelector('.sync-status')?.dataset.state==='saved');
  const disk=JSON.parse(fs.readFileSync(path.join(course,'learner-submissions',slug+'.json'),'utf8')).fields;
  const exported=await exportFields(page);assert.deepEqual(exported,disk);
  await page.reload();assert.equal(await page.locator('#stats-tail').inputValue(),'700');
  assert((await page.locator('#stats-record').inputValue()).includes('156'));
  // Configure only this isolated service with an in-process mock provider.
  await page.evaluate(async port=>{
   const {token}=await (await fetch('/api/tutor/bootstrap')).json();
   const response=await fetch('/api/tutor/config',{method:'POST',headers:{'Content-Type':'application/json','X-Teach-Token':token},body:JSON.stringify({kind:'custom',provider:'交互验证',model:'mock',api_key:'',mode:'local',base_url:`http://127.0.0.1:${port}/v1`,max_tokens:null,thinking:'disabled',remember_key:false})});
   if(!response.ok)throw Error(await response.text());
  },mock.address().port);
  await page.reload();await page.locator('.tutor-open').click();
  const ask=async text=>{await page.locator('#tutor-message').fill(text);await page.locator('.tutor-send').click();await page.waitForFunction(()=>document.querySelector('.tutor-question').getAttribute('aria-busy')==='false');};
  // Immediate UI edit is deliberately ahead of the debounced file write.
  await page.evaluate(()=>{const a=document.querySelector('#stats-prediction');a.value='最新未同步预测：检查中间位置';a.dispatchEvent(new Event('input',{bubbles:true}));});
  await ask('解释我的最新预测和记录。');assert(calls.at(-1).messages.at(-1).content.includes('最新未同步预测'));
  assert(calls.at(-1).messages.at(-1).content.includes('实验记录'));assert(calls.at(-1).messages[0].content.includes('x_next'));
  await page.locator('[data-tutor-close]').click();
  // Cancelling clear changes nothing; confirming clears formal records, not exploration.
  page.once('dialog',d=>d.dismiss());await recordTools(page);await page.locator('[data-save-clear]').click();assert((await page.locator('#stats-record').inputValue()).includes('156'));
  page.once('dialog',d=>d.accept());await recordTools(page);await page.locator('[data-save-clear]').click();assert.equal(await page.locator('#stats-record').inputValue(),'');assert.equal(await page.locator('#stats-tail').inputValue(),'700');
  await page.locator('.tutor-open').click();await ask('查看当前空答案。');
  const record=JSON.parse(fs.readFileSync(path.join(course,'learner-chats',slug+'.json'),'utf8'));
  const users=record.messages.filter(m=>m.role==='user');assert(users.at(-1).learner_answers.items.every(v=>!v.answer));
  await page.locator('[data-tutor-close]').click();
  // Multiple registered instances are isolated, and native keyboard inputs work.
  await page.evaluate(()=>{const copy=document.querySelector('#outlier-lab').cloneNode(true);copy.id='second-lab';copy.removeAttribute('data-remember');for(const n of copy.querySelectorAll('[id]'))n.id='copy-'+n.id;for(const n of copy.querySelectorAll('label[for]'))n.htmlFor='copy-'+n.htmlFor;for(const n of copy.querySelectorAll('[data-save-key]'))n.removeAttribute('data-save-key');document.querySelector('.lesson-body').append(copy);TeachInteractive.mount(copy);});
  await set(page,'#copy-stats-tail','100');assert.equal(await page.locator('#second-lab [data-output=mean]').innerText(),'36');assert.equal(await page.locator('#outlier-lab [data-output=mean]').innerText(),'156');
  await page.locator('#stats-tail').focus();await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('#stats-tail').inputValue(),'690');
  // Invalid data disables recording until a valid calculation recovers.
  await page.locator('#stats-base').fill('invalid');assert(await page.locator('#outlier-lab [data-interactive-error]').isVisible());assert(await page.locator('#outlier-lab [data-action=record]').isDisabled());
  await page.locator('#stats-base').fill('10,20,20,30');assert(!(await page.locator('#outlier-lab [data-action=record]').isDisabled()));
  await page.goto(base+'/lessons/0002-gradient-descent.html');await set(page,'#gradient-rate','1');
  for(let i=0;i<3;i++)await page.locator('[data-action=step]').click();assert.equal(await page.locator('[data-output=x]').innerText(),'-3');assert.equal(await page.locator('[data-output=loss]').innerText(),'9');
  await page.locator('[data-action=back]').click();assert.equal(await page.locator('[data-output=x]').innerText(),'3');
  await set(page,'#gradient-rate','.5');await page.locator('[data-action=step]').click();assert.equal(await page.locator('[data-output=x]').innerText(),'0');
  await page.locator('#gradient-curvature').selectOption('2');await set(page,'#gradient-rate','.25');await page.locator('[data-action=step]').click();assert.equal(await page.locator('[data-output=x]').innerText(),'0');
  await set(page,'#gradient-rate','1.5');for(let i=0;i<20;i++){if(await page.locator('[data-action=step]').isDisabled())break;await page.locator('[data-action=step]').click();}assert(!(await page.locator('svg circle.lab-current').getAttribute('cx')).includes('NaN'));
  await page.locator('[data-action=reset]').click();assert.equal(await page.locator('[data-output=iteration]').innerText(),'0');
  await openHomework(page,'#gradient-short');await page.locator('#gradient-short').fill('0');await closeHomework(page);await page.waitForFunction(()=>document.querySelector('.sync-status')?.dataset.state==='saved');
  assert.equal(JSON.parse(fs.readFileSync(path.join(course,'learner-submissions/0002-gradient-descent.json'),'utf8')).fields['lesson-0002-first-step'],'0');
  await page.goto(base+'/lessons/0003-binary-search.html');await page.locator('[data-action=step]').click();assert((await page.locator('[data-output=state]').innerText()).includes('low = 4'));
  await page.locator('[data-action=back]').click();assert((await page.locator('[data-output=state]').innerText()).includes('low = 0'));
  await page.locator('#binary-target').fill('8');for(let i=0;i<3;i++)await page.locator('[data-action=step]').click();assert((await page.locator('[data-output=explanation]').innerText()).includes('区间为空'));assert(await page.locator('[data-action=step]').isDisabled());
  await page.locator('#binary-values').fill('9,1');assert(await page.locator('[data-interactive-error]').isVisible());await page.locator('#binary-values').fill('1,3,5,7,9');assert(!(await page.locator('[data-action=step]').isDisabled()));
  await page.goto(base+'/lessons/0004-reading-evidence.html');await page.getByRole('button',{name:'一周后的同一测验',exact:true}).click();assert((await page.locator('[data-output=annotation]').innerText()).includes('长期保持'));await page.locator('[data-action=reset]').click();assert.equal(await page.locator('[aria-pressed=true][data-annotation]').count(),0);
  await page.getByRole('button',{name:'40名自愿参加的学生',exact:true}).click();
  await page.getByRole('button',{name:'随机分为两组',exact:true}).focus();await page.keyboard.press('Enter');
  assert.equal(await page.locator('[aria-pressed=true][data-annotation]').count(),1);assert(await page.locator('#reading-note-comparison').isVisible());assert(!(await page.locator('#reading-note-sample').isVisible()));
  await page.keyboard.press('Enter');assert.equal(await page.locator('[aria-pressed=true][data-annotation]').count(),0);assert(await page.locator('[data-annotation-default]').isVisible());
  await openHomework(page,'#reading-answer');await page.locator('#reading-answer').fill('本课程参与学生中，提取练习组在一周后测验的平均分更高。我想继续观察一个月后的保持。');await closeHomework(page);
  await page.waitForFunction(()=>document.querySelector('.sync-status').dataset.state==='saved');
  assert(JSON.parse(fs.readFileSync(path.join(course,'learner-submissions/0004-reading-evidence.json'),'utf8')).fields['lesson-0004-reading-evidence'].includes('一个月后'));
  await page.reload();await openHomework(page,'#reading-answer');assert((await page.locator('#reading-answer').inputValue()).includes('一个月后'));await closeHomework(page);
  await page.locator('.tutor-open').click();await ask('原文的随机分组是什么意思？结合我刚写的概括解释。');
  const readingRequest=calls.at(-1).messages.map(m=>m.content).join('\n');
  for(const part of ['40名自愿参加的学生','随机分为两组','一周后的同一测验','随机分组描述参与者进入研究后的分配方式','我想继续观察一个月后'])assert(readingRequest.includes(part),part);
  await page.locator('[data-tutor-close]').click();
  await page.evaluate(()=>{const legacy=document.createElement('section');legacy.id='legacy-annotation';legacy.dataset.interactive='annotation';legacy.innerHTML='<button data-annotation="第一段旧讲解" aria-pressed="false">旧短语一</button><button data-annotation="第二段旧讲解" aria-pressed="false">旧短语二</button><p data-output="annotation">旧版初始提示</p>';document.querySelector('.lesson-body').append(legacy);TeachInteractive.mount(legacy);});
  const legacy=page.locator('#legacy-annotation');await legacy.getByRole('button',{name:'旧短语一'}).click();await legacy.getByRole('button',{name:'旧短语二'}).click();assert.equal(await legacy.locator('[aria-pressed=true]').count(),1);assert.equal(await legacy.locator('[data-output=annotation]').innerText(),'第二段旧讲解');
  const layout=[];
  for(const [filename,label] of [[slug+'.html','statistics'],['0002-gradient-descent.html','gradient'],['0003-binary-search.html','binary'],['0004-reading-evidence.html','reading']]){
   await page.goto(base+'/lessons/'+filename);
   for(const width of [1440,1024,390])for(const theme of ['light','dark']){
    await page.setViewportSize({width,height:1000});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${label} ${width} ${theme} overflows`);
    await page.locator('[data-homework-open]').first().waitFor();const height=(await page.locator('[data-homework-open]').first().boundingBox()).height;assert(height<=55);
    if(label==='reading'&&await page.locator('[data-annotation]').first().getAttribute('aria-pressed')!=='true')await page.locator('[data-annotation]').first().click();
    await page.locator('.learning-lab, .reading-workshop').first().scrollIntoViewIfNeeded();await page.screenshot({path:path.join(qa,`${label}-${width}-${theme}.png`),animations:'disabled'});
    layout.push({label,width,theme,answerButtonHeight:height});
   }
  }
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('[data-action=reset]').click();await page.locator('[data-annotation]').first().click();assert.equal(await page.locator('[aria-pressed=true][data-annotation]').count(),1);
  await page.emulateMedia({media:'print'});await page.pdf({path:path.join(qa,'reading-print.pdf')});assert(await page.locator('blockquote').isVisible());assert.equal(await page.locator('[data-annotation-note]:visible').count(),3);
  // Direct file mode: local interactions still operate, no fetches to the mock.
  const offline=await context.newPage();await offline.goto(pathToFileURL(path.join(course,'lessons','0002-gradient-descent.html')).href);await offline.locator('[data-action=step]').click();assert.equal(await offline.locator('[data-output=x]').innerText(),'1.8');await offline.close();
  const nojs=await browser.newContext({javaScriptEnabled:false});const plain=await nojs.newPage();await plain.goto(pathToFileURL(path.join(course,'lessons','0002-gradient-descent.html')).href);assert(await plain.locator('noscript').isVisible());assert(await plain.locator('[data-action=step]').isDisabled());assert((await plain.locator('body').innerText()).includes('梯度2x=6'));await plain.goto(pathToFileURL(path.join(course,'lessons','0004-reading-evidence.html')).href);assert.equal(await plain.locator('[data-annotation-note]:visible').count(),3);assert((await plain.locator('blockquote').innerText()).includes('40名自愿参加的学生'));await nojs.close();
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);assert.deepEqual(external,[]);
  fs.writeFileSync(path.join(qa,'browser-results.json'),JSON.stringify({passed:true,mockCalls:calls.length,errors,failed,external,layout,course},null,2));console.log(JSON.stringify({passed:true,mockCalls:calls.length,viewports:layout.length,qa},null,2));
 }finally{await browser?.close();runtime?.kill();await new Promise(resolve=>mock.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
