/* Question provenance and full-lesson behavior in the actual browser, offline and HTTP. */
const {openHomework,closeHomework}=require('./helpers/homework.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync,spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');const {chromium}=require('playwright');
const repo=path.resolve(__dirname,'..'),python=process.env.TEACH_PRO_PYTHON||'python';
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'teach-depth-')),deep=path.join(temp,'deep'),interactive=path.join(temp,'interactive');
const qa=path.resolve(process.env.DEPTH_QA_DIR||'../competition-work/lesson-depth-browser');let browser,runtime;
const errors=[],failed=[],remote=[];
(async()=>{try{
 fs.mkdirSync(qa,{recursive:true});
 for(const [builder,out] of [['build_deep_example.py',deep],['build_interactive_example.py',interactive]])execFileSync(python,['-X','utf8','-B','teach-pro/scripts/'+builder,out],{cwd:repo,windowsHide:true});
 const source=path.join(interactive,'lessons/0001-mean-and-median.html');
 const legacy='<section id="legacy"><p>旧页预测：原样本5、9、13、21、52，把52替换为520后，中位数怎样变化？</p><div data-homework data-homework-optional><label for="legacy-prediction">探索前预测（选填）</label><textarea id="legacy-prediction" data-save-key="legacy-prediction"></textarea></div></section>';
 const fullLabel='<section id="label-only"><div data-homework data-homework-optional><label for="label-prediction">先预测：起点4，学习率0.5，更新后到哪里？</label><textarea id="label-prediction" data-save-key="label-prediction"></textarea></div></section>';
 fs.writeFileSync(source,fs.readFileSync(source,'utf8').replace('</article>',legacy+fullLabel+'</article>'));
 browser=await chromium.launch({headless:true,executablePath:process.env.TEACH_PRO_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const context=await browser.newContext({viewport:{width:1440,height:1000}});
 await context.route('**/*',r=>{const u=new URL(r.request().url());if(['http:','https:'].includes(u.protocol)&&u.hostname!=='127.0.0.1'){remote.push(u.href);return r.abort();}return r.continue();});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.url());});
 const questions=[['0001-mean-and-median.html','#stats-prediction',['10、20、20、30、70','700元','均值与中位数']],['0002-gradient-descent.html','#gradient-prediction',['起点x=3','η=1','执行三步','损失']],['0003-binary-search.html','#binary-prediction',['1、3、5、7、9、11、13','位置从0开始','排除']]];
 const results=[];
 for(const [filename,selector,parts] of questions){
  await page.goto(pathToFileURL(path.join(interactive,'lessons',filename)).href);await openHomework(page,selector);
  const text=await page.locator('.homework-panel.is-current').innerText();for(const part of parts)assert(text.includes(part),`${filename}: missing ${part}`);
  assert.equal(text.split('探索前预测（选填）').length-1,1);
  assert.equal(await page.locator(selector).count(),1);
  await page.locator(selector).fill('预测：先核对固定条件，再判断改变的结果。');await page.reload();await openHomework(page,selector);assert((await page.locator(selector).inputValue()).includes('预测：'));
  results.push({filename,completeQuestion:true,uniqueTitle:true,answerRestored:true});
  if(filename.startsWith('0001')){await page.screenshot({path:path.join(qa,'prediction-fixed-desktop.png'),animations:'disabled'});}
 }
 await page.goto(pathToFileURL(source).href);await openHomework(page,'#legacy-prediction');assert((await page.locator('.homework-panel.is-current').innerText()).includes('原样本5、9、13、21、52'));await closeHomework(page);
 await openHomework(page,'#label-prediction');assert((await page.locator('.homework-panel.is-current').innerText()).includes('起点4，学习率0.5'));
 runtime=spawn(python,['-X','utf8','-B','-u','serve_course.py','--session-only','--no-browser','--port','0'],{cwd:deep,windowsHide:true});runtime.stderr.resume();
 const base=await new Promise((resolve,reject)=>{let log='';const timer=setTimeout(()=>reject(Error('startup timeout')),10000);runtime.stdout.on('data',d=>{log+=d;const m=log.match(/Course ready: (http:\/\/127\.0\.0\.1:\d+)\//);if(m){clearTimeout(timer);resolve(m[1]);}});runtime.once('error',reject);});
 await page.goto(base+'/lessons/0001-agent-loop-and-runtime.html');await page.waitForSelector('[data-homework-open]');
 assert.equal(await page.locator('textarea:visible').count(),0);assert.equal(await page.locator('[data-exercise=open]').count(),1);
 const next=()=>page.locator('[data-loop-next]').click();
 for(let i=0;i<3;i++)await next();assert.equal(await page.locator('[data-loop-output=status]').innerText(),'摘要完成');assert.equal(await page.locator('[data-loop-output=calls]').innerText(),'2');
 await page.locator('[data-loop-back]').click();assert.equal(await page.locator('[data-loop-output=round]').innerText(),'2');assert.equal(await page.locator('[data-loop-next]').isDisabled(),false);
 await page.locator('[data-loop-scenario]').selectOption('injection');for(let i=0;i<3;i++)await next();assert.equal(await page.locator('[data-loop-output=status]').innerText(),'动作被拒绝');assert.equal(await page.locator('[data-loop-output=calls]').innerText(),'2');await next();assert.equal(await page.locator('[data-loop-output=status]').innerText(),'摘要完成');
 await page.locator('[data-loop-scenario]').selectOption('missing');for(let i=0;i<3;i++)await next();assert.equal(await page.locator('[data-loop-output=status]').innerText(),'待补资料');
 await page.locator('[data-loop-scenario]').selectOption('normal');await page.locator('[data-loop-budget]').selectOption('2');await next();await next();assert.equal(await page.locator('[data-loop-output=status]').innerText(),'预算结束');assert(await page.locator('[data-loop-next]').isDisabled());
 await page.locator('[data-loop-budget]').selectOption('4');await next();await next();
 for(const width of [1440,1024,390])for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:1000});await page.evaluate(t=>{document.documentElement.dataset.theme=t;const e=document.querySelector('#agent-loop-lab');window.scrollTo({top:e.getBoundingClientRect().top+scrollY-85,behavior:'instant'});},theme);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.screenshot({path:path.join(qa,`agent-loop-${width}-${theme}.png`),animations:'disabled'});
 }
 await page.setViewportSize({width:1440,height:1000});await openHomework(page,'#agent-loop-answer');const question=await page.locator('.homework-panel.is-current').innerText();assert(question.includes('最多4轮'));assert(question.includes('实际工具调用'));
 await page.locator('#agent-loop-answer').fill('第三轮不在允许工具中，实际调用两次；读取失败时需要补资料。');await page.locator('.homework-finish').click();
 await page.waitForFunction(()=>document.querySelector('.sync-status').dataset.state==='saved');
 const saved=JSON.parse(fs.readFileSync(path.join(deep,'learner-submissions/0001-agent-loop-and-runtime.json'),'utf8'));assert(saved.fields['lesson-0001-agent-loop-evidence'].includes('实际调用两次'));
 await page.reload();await openHomework(page,'#agent-loop-answer');assert((await page.locator('#agent-loop-answer').inputValue()).includes('实际调用两次'));await closeHomework(page);
 await page.emulateMedia({media:'print'});await page.pdf({path:path.join(qa,'agent-lesson-print.pdf')});await page.emulateMedia({media:'screen',reducedMotion:'reduce'});
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);assert.deepEqual(remote,[]);
 fs.writeFileSync(path.join(qa,'results.json'),JSON.stringify({passed:true,predictions:results,legacySibling:true,legacyLabel:true,deepScenarios:4,deepLayouts:6,errors,failed,remote},null,2));console.log('PASS: prediction provenance, legacy compatibility, full Agent lesson, 4 scenarios and 6 layouts.');
 }finally{await browser?.close();runtime?.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
