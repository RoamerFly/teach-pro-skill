/* Course, prototype, animation controls and immediate Tutor in an isolated workspace. */
const {openHomework,closeHomework}=require('./helpers/homework.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const {execFileSync,spawn}=require('node:child_process'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const repo=path.resolve(__dirname,'..'),python=process.env.TEACH_PRO_PYTHON||'python';
const course=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'teach-interface-')),'course');
const qa=path.resolve(process.env.INTERFACE_QA_DIR||'../competition-work/interface-course-browser');
const errors=[],remote=[],failed=[],calls=[],layouts=[];let runtime,browser;
const mock=http.createServer((req,res)=>{let body='';req.on('data',d=>body+=d);req.on('end',()=>{calls.push(JSON.parse(body));res.setHeader('Content-Type','text/event-stream');res.end('data: '+JSON.stringify({choices:[{delta:{content:'根据你对录音工具的设计，先核对任务与数据状态，再确认恢复入口。'},finish_reason:'stop'}]})+'\n\ndata: [DONE]\n\n');});});
(async()=>{try{
 fs.mkdirSync(qa,{recursive:true});execFileSync(python,['-X','utf8','-B','teach-pro/scripts/build_interface_course.py',course],{cwd:repo,windowsHide:true});
 runtime=spawn(python,['-X','utf8','-B','-u','serve_course.py','--session-only','--no-browser','--port','0'],{cwd:course,windowsHide:true});runtime.stderr.resume();
 const base=await new Promise((resolve,reject)=>{let log='';const timer=setTimeout(()=>reject(Error('startup timeout')),10000);runtime.stdout.on('data',d=>{log+=d;const m=log.match(/Course ready: (http:\/\/127\.0\.0\.1:\d+)\//);if(m){clearTimeout(timer);resolve(m[1]);}});runtime.once('error',reject);});
 await new Promise(r=>mock.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({headless:true,executablePath:process.env.TEACH_PRO_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const context=await browser.newContext({viewport:{width:1440,height:1050}});await context.route('**/*',r=>{const u=new URL(r.request().url());if(['http:','https:'].includes(u.protocol)&&u.hostname!=='127.0.0.1'){remote.push(u.href);return r.abort();}return r.continue();});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push([r.status(),r.url()]);});
 await page.goto(base+'/index.html');assert.equal(await page.locator('.phase-card').count(),6);assert.equal(await page.locator('.lesson-card').count(),1);await page.screenshot({path:path.join(qa,'course-home.png'),animations:'disabled'});
 await page.goto(base+'/practice/entry-assessment.html');await openHomework(page,'#entry-ui-observation');await page.locator('#entry-ui-observation').fill('模拟学员观察：聊天软件关闭后，我从通知区域重新打开。');await closeHomework(page);
 await page.waitForFunction(()=>document.querySelector('.sync-status').dataset.state==='saved');assert(JSON.parse(fs.readFileSync(path.join(course,'learner-submissions/entry-assessment.json'),'utf8')).fields['entry-ui-observation'].includes('模拟学员观察'));
 const slug='0001-actions-states-and-feedback',url=base+'/lessons/'+slug+'.html';await page.goto(url);await page.waitForSelector('#prototype.is-interactive');
 const root=page.locator('#prototype'),act=async action=>root.locator(`[data-ui-action="${action}"]`).click();
 assert.equal(await page.locator('textarea:visible').count(),0);assert.equal(await root.locator('[data-output=progress]').innerText(),'40%');
 await act('minimize');assert.equal(await root.locator('[data-output=surface]').innerText(),'任务栏');await act('tick');assert.equal(await root.locator('[data-output=progress]').innerText(),'60%');await act('restore');
 await root.locator('[data-ui-reset]').click();await act('close');assert(await root.locator('[data-ui-choice]').isVisible());await page.keyboard.press('Escape');assert(!(await root.locator('[data-ui-choice]').isVisible()));
 await act('close');await root.locator('[data-ui-remember]').check();await act('background');assert.equal(await root.locator('[data-output=surface]').innerText(),'通知区域');assert.equal(await root.locator('[data-output=process]').innerText(),'运行中');
 await act('tick');assert.equal(await root.locator('[data-output=progress]').innerText(),'60%');await act('restore');await act('close');assert(!(await root.locator('[data-ui-choice]').isVisible()));assert.equal(await root.locator('[data-output=surface]').innerText(),'通知区域');
 await act('clear-preference');await act('restore');await act('close');await act('quit');assert.equal(await root.locator('[data-output=task]').innerText(),'已暂停');assert(await root.locator('[data-ui-action=tick]').isDisabled());
 await act('launch');assert((await root.locator('[data-output=job-label]').innerText()).includes('已暂停'));await act('resume');await act('tick');assert.equal(await root.locator('[data-output=progress]').innerText(),'80%');await act('tick');assert.equal(await root.locator('[data-output=task]').innerText(),'已完成');assert((await root.locator('[data-output=job-label]').innerText()).includes('已完成'));
 await root.locator('[data-ui-reset]').click();await root.locator('[data-ui-play]').click();await page.waitForFunction(()=>document.querySelector('#prototype [data-output=frame]').textContent.startsWith('演示 1 /'));
 await root.locator('[data-ui-pause]').click();const paused=await root.locator('[data-output=frame]').innerText();await page.waitForTimeout(1900);assert.equal(await root.locator('[data-output=frame]').innerText(),paused);
 await root.locator('[data-ui-play]').click();await page.waitForFunction(()=>document.querySelector('#prototype [data-output=frame]').textContent.startsWith('演示 4 /'));
 assert.equal(await root.locator('[data-output=surface]').innerText(),'前台窗口');assert.equal(await root.locator('[data-output=progress]').innerText(),'60%');assert(await root.locator('[data-ui-pause]').isDisabled());
 await root.locator('[data-ui-back]').click();assert.equal(await root.locator('[data-output=surface]').innerText(),'通知区域');assert((await root.locator('[data-output=frame]').innerText()).startsWith('演示 3 /'));await root.locator('[data-ui-play]').click();await page.waitForFunction(()=>document.querySelector('#prototype [data-output=frame]').textContent.startsWith('演示 4 /'));
 await root.locator('[data-action=record]').click();assert((await page.locator('#ui-observation').inputValue()).includes('60%'));
 await openHomework(page,'#ui-design-answer');assert((await page.locator('.homework-panel.is-current').innerText()).includes('录音工具'));await page.locator('#ui-design-answer').fill('模拟设计：后台录音时显示录音状态，从通知区域恢复；停止时先保存文件，取消保持录音。');await closeHomework(page);
 await page.waitForFunction(()=>document.querySelector('.sync-status').dataset.state==='saved');const saved=JSON.parse(fs.readFileSync(path.join(course,'learner-submissions',slug+'.json'),'utf8')).fields;
 assert(saved['lesson-0001-ui-design-answer'].includes('模拟设计'));assert(saved['lesson-0001-ui-observation'].includes('60%'));
 await page.reload();await page.waitForSelector('#prototype.is-interactive');await openHomework(page,'#ui-design-answer');assert((await page.locator('#ui-design-answer').inputValue()).includes('取消保持录音'));await closeHomework(page);
 await page.evaluate(async port=>{const {token}=await(await fetch('/api/tutor/bootstrap')).json();const r=await fetch('/api/tutor/config',{method:'POST',headers:{'Content-Type':'application/json','X-Teach-Token':token},body:JSON.stringify({kind:'custom',provider:'本机原型验收',model:'mock',api_key:'',mode:'local',base_url:`http://127.0.0.1:${port}/v1`,max_tokens:null,thinking:'disabled',remember_key:false})});if(!r.ok)throw Error(await r.text());},mock.address().port);
 await page.reload();await openHomework(page,'#ui-design-answer');await page.locator('#ui-design-answer').fill('最新模拟设计：录音保持后台运行，停止后保存文件并提供打开入口。');await closeHomework(page);
 await page.locator('.tutor-open').click();await page.locator('#tutor-message').fill('结合我刚写的设计解释恢复路径。');await page.locator('.tutor-send').click();await page.waitForFunction(()=>document.querySelector('.tutor-question').getAttribute('aria-busy')==='false');
 const sent=calls.at(-1).messages.map(m=>m.content).join('\n');for(const part of ['最新模拟设计','60%','状态模型','记住偏好','退出就暂停'])assert(sent.includes(part),part);await page.locator('[data-tutor-close]').click();
 for(const width of [1920,1440,1024,390])for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:1050});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  await root.locator('[data-ui-reset]').click();await act('close');await root.evaluate(e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-85,behavior:'instant'}));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:path.join(qa,`prototype-${width}-${theme}.png`),animations:'disabled'});
  layouts.push({width,theme,noOverflow:true});await act('cancel');
 }
 await page.setViewportSize({width:1440,height:1050});await page.locator('#three-results').evaluate(e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-85,behavior:'instant'}));await page.screenshot({path:path.join(qa,'state-diagrams.png'),animations:'disabled'});
 await page.evaluate(()=>document.documentElement.style.fontSize='32px');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.evaluate(()=>document.documentElement.style.fontSize='');
 await page.emulateMedia({media:'print'});assert.equal(await page.locator('#choice-flow [data-walkthrough-step]:visible').count(),3);await page.pdf({path:path.join(qa,'lesson-print.pdf')});await page.emulateMedia({media:'screen',reducedMotion:'reduce'});
 const file=pathToFileURL(path.join(course,'lessons',slug+'.html')).href;const offline=await context.newPage();await offline.goto(file);await offline.locator('[data-ui-action=close]').click();await offline.locator('[data-ui-action=background]').click();assert.equal(await offline.locator('#prototype [data-output=surface]').innerText(),'通知区域');await offline.close();
 const plain=await browser.newContext({javaScriptEnabled:false});const staticPage=await plain.newPage();await staticPage.goto(file);assert(await staticPage.locator('#prototype noscript').isVisible());assert.equal(await staticPage.locator('.ui-state-map > div').count(),3);assert(await staticPage.locator('[data-ui-action=close]').isDisabled());await plain.close();
 assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);assert.deepEqual(failed,[]);
 fs.writeFileSync(path.join(qa,'results.json'),JSON.stringify({passed:true,layouts,animationPauseResume:true,statePaths:7,assessmentFile:true,observationAndDesignFile:true,refreshRestore:true,immediateTutor:true,offline:true,noJavaScript:true,largeText:true,print:true,errors,remote,failed},null,2));
 console.log('PASS: interaction-design course, 8 layouts, prototype paths, controlled animation, file restore and immediate Tutor.');
 }finally{await browser?.close();runtime?.kill();await new Promise(r=>mock.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
