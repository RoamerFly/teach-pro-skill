/* Verify aligned fluid reading and real content dialogs without desktop control. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {openContent,closeContent}=require('./helpers/content.cjs');const {openHomework,closeHomework}=require('./helpers/homework.cjs');
const repo=path.resolve(__dirname,'..'),python=process.env.TEACH_PRO_PYTHON||'python';
const course=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'teach-panels-')),'course'),qa=path.resolve(process.env.PANELS_QA_DIR||'../competition-work/content-panels-browser');
let browser;const errors=[],requests=[],layouts=[];
(async()=>{try{
 fs.mkdirSync(qa,{recursive:true});execFileSync(python,['-X','utf8','-B','scripts/build_interface_course.py',course],{cwd:repo,windowsHide:true});
 const lessonPath=path.join(course,'lessons/0001-actions-states-and-feedback.html');fs.writeFileSync(lessonPath,fs.readFileSync(lessonPath,'utf8').replace('<div data-homework-response><label for="ui-design-answer">','<section class="answer" data-content-panel data-panel-title="额外核对"><h3>额外核对</h3><p>答案哨兵不应进入题干</p></section><div data-homework-response><label for="ui-design-answer">'));
 const file=pathToFileURL(lessonPath).href;
 browser=await chromium.launch({headless:true,executablePath:process.env.TEACH_PRO_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const context=await browser.newContext({viewport:{width:2560,height:1300}});await context.route('**/*',r=>{if(/^https?:/.test(r.request().url())){requests.push(r.request().url());return r.abort();}return r.continue();});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(file);await page.waitForFunction(()=>document.querySelector('main')?.dataset.contentPanelsReady==='true');
 assert.equal(await page.locator('main details:not(.record-tools)').count(),0,'classroom disclosures become dialog buttons');
 assert.equal(await page.locator('#window-example > [data-content-open]').count(),1);
 assert.equal(await page.locator('#start .reading-card').count(),0);assert.equal(await page.locator('#concepts .reading-card').count(),1);assert(await page.locator('main').evaluate(e=>Math.abs(parseFloat(getComputedStyle(e).fontSize)-1.1*parseFloat(getComputedStyle(document.documentElement).fontSize))<.01),'wide desktop uses the 1.1rem reading size');
 const original=await page.locator('#prototype').evaluate(el=>{window.originalPrototype=el;return el.querySelector('[data-output=progress]').textContent;});
 const modal=await openContent(page,'#window-example');assert.equal(await modal.locator('#prototype').count(),1);assert(await modal.locator('.content-dialog-close').evaluate(e=>e===document.activeElement));
 await modal.locator('[data-ui-action=tick]').click();assert.equal(await modal.locator('[data-output=progress]').innerText(),'60%');
 await modal.locator('[data-ui-play]').click();await page.waitForFunction(()=>document.querySelector('#prototype [data-output=frame]').textContent.startsWith('演示 1 /'));
 await page.keyboard.press('Escape');assert(!await modal.evaluate(d=>d.open));assert(await page.locator('#window-example > button').evaluate(e=>e===document.activeElement));
 const paused=await page.locator('#prototype [data-output=frame]').innerText();await page.waitForTimeout(1900);assert.equal(await page.locator('#prototype [data-output=frame]').innerText(),paused,'closing pauses the optional animation');
 await openContent(page,'#window-example');assert(await page.locator('#prototype').evaluate(el=>el===window.originalPrototype),'live model is moved, never cloned');await closeContent(page);
 await openHomework(page,'#ui-design-answer');assert(!(await page.locator('.homework-panel.is-current .homework-question').first().innerText()).includes('答案哨兵'));const answer=page.locator('.homework-panel.is-current .content-panel-open').first();await answer.click();const nested=page.locator('.content-dialog[open]').last();assert((await nested.innerText()).includes('目标是否具体'));await page.keyboard.press('Escape');assert(await page.locator('.homework-dialog').evaluate(d=>d.open));
 // A short hint's width follows the viewport, even when its body uses inline-size containment.
 const demo=await context.newPage();
 await demo.goto(pathToFileURL(path.join(repo,'example/showcase/studio/ui/lessons/0001-buttons.html')).href);
 await demo.locator('[data-homework-open]').first().click();
 const task=demo.locator('.homework-dialog[open]');
 await task.locator('#mail-spec').fill('草稿');
 for(const [width,height] of [[1440,875],[800,650],[640,400]]) {
  await demo.setViewportSize({width,height});
  for(const [i,label] of ['查看提示','查看示范与核对依据'].entries()) {
   const opener=task.getByRole('button',{name:label,exact:true});
   await opener.click();
   const panel=task.locator('.content-dialog[open]');
   const box=await panel.boundingBox();
   assert(box.width>=Math.min(640,width*.85) && box.width<=width && box.height<=height*.91);
   assert(Math.abs(box.x+box.width/2-width/2)<2);
   assert(await panel.evaluate(el=>{
    const body=el.querySelector('.content-dialog-body');
    return body.scrollWidth<=body.clientWidth+1 && body.clientHeight>=48 &&
     el.querySelector('footer').getBoundingClientRect().bottom<=innerHeight;
   }));
   if(i===0){
    assert(box.height<height*.7);
    await panel.locator('footer button').click();
   }else await demo.keyboard.press('Escape');
   await demo.waitForFunction(el=>el===document.activeElement,await opener.elementHandle());
   assert.equal(await task.locator('#mail-spec').inputValue(),'草稿');
  }
 }
 await demo.close();
 await page.locator('#ui-design-answer').fill('隔离测试：保存失败后保留内容并提供重试。');await closeHomework(page);await page.reload();await page.waitForFunction(()=>document.querySelector('main')?.dataset.contentPanelsReady==='true');await openHomework(page,'#ui-design-answer');assert((await page.locator('#ui-design-answer').inputValue()).includes('隔离测试'));await closeHomework(page);
 for(const width of [2560,1920,1440,1024,390,320])for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:1100});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);await page.evaluate(()=>scrollTo(0,0));
  const measure=await page.evaluate(()=>{const main=document.querySelector('main').getBoundingClientRect(),body=document.querySelector('.lesson-body').getBoundingClientRect(),first=document.querySelector('#start').getBoundingClientRect(),flow=document.querySelector('#start .prose-flow');return {mainRight:main.right,width:innerWidth,bodyWidth:body.width,firstWidth:first.width,aligned:Math.abs(first.x-body.x)<2,columns:getComputedStyle(flow).gridTemplateColumns.split(/\s+/).length.toString(),overflow:document.documentElement.scrollWidth>innerWidth+1};});
  assert(measure.aligned);assert(Math.abs(measure.bodyWidth-measure.firstWidth)<2);assert(measure.mainRight>=width-2);assert(!measure.overflow);assert.equal(measure.columns,'1');assert(measure.bodyWidth<=992.5);
  await page.screenshot({path:path.join(qa,`reading-${width}-${theme}.png`),animations:'disabled'});
  const d=await openContent(page,'#window-example');assert(await d.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1&&r.width>innerWidth*.6}));assert.equal(await page.locator('.content-dialog-body').first().evaluate(e=>getComputedStyle(e).overflowY),'auto');
  await page.screenshot({path:path.join(qa,`dialog-${width}-${theme}.png`),animations:'disabled'});await closeContent(page);layouts.push({...measure,theme});
 }
 await page.setViewportSize({width:1440,height:1100});await page.evaluate(()=>document.documentElement.style.fontSize='32px');assert.equal(await page.locator('#start .prose-flow').evaluate(e=>(getComputedStyle(e).display==='grid'?getComputedStyle(e).gridTemplateColumns.split(/\s+/).length:1).toString()),'1');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.evaluate(()=>document.documentElement.style.fontSize='');await page.locator('.sidebar-collapse').click();assert(await page.locator('#start').evaluate(e=>Math.abs(e.getBoundingClientRect().x-document.querySelector('.lesson-body').getBoundingClientRect().x)<2));
 await page.emulateMedia({media:'print'});assert(await page.locator('#prototype').isVisible());assert.equal(await page.locator('.answer:visible, [data-homework-feedback]:visible, .homework-dialog:visible').count(),0);assert.equal(await page.locator('#start .prose-flow').evaluate(e=>(getComputedStyle(e).display==='grid'?getComputedStyle(e).gridTemplateColumns.split(/\s+/).length:1).toString()),'1');await page.pdf({path:path.join(qa,'print.pdf')});
 const plain=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:900}});const staticPage=await plain.newPage();await staticPage.goto(file);assert(await staticPage.locator('#window-example #prototype noscript').isVisible());await plain.close();
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);fs.writeFileSync(path.join(qa,'results.json'),JSON.stringify({passed:true,layouts,nativeDialog:true,focusReturn:true,animationPause:true,sameLiveNode:true,nestedAnswer:true,answerRestore:true,largeText:true,print:true,noJS:true,errors,requests},null,2));console.log('PASS: fluid reading, 12 layouts, content dialogs, preserved model, nested answer, save/restore, focus, print and static fallback.');
 }finally{await browser?.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
