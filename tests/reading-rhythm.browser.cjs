/* Learner-controlled segmentation with full source context and static fallback. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const repo=path.resolve(__dirname,'..'),python=process.env.TEACH_PRO_PYTHON||'python';
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'teach-reading-')),qa=path.resolve(process.env.READING_QA_DIR||'../competition-work/reading-rhythm-browser');
let browser;const errors=[],remote=[],layouts=[];
(async()=>{try{
 fs.mkdirSync(qa,{recursive:true});for(const [builder,out] of [['build_deep_example.py','agent'],['build_interactive_example.py','interactive']])execFileSync(python,['-X','utf8','-B','teach-pro/scripts/'+builder,path.join(temp,out)],{cwd:repo,windowsHide:true});
 const file=path.join(temp,'agent/lessons/0001-agent-loop-and-runtime.html'),gradient=fs.readFileSync(path.join(temp,'interactive/lessons/0002-gradient-descent.html'),'utf8');
 const peer=gradient.slice(gradient.indexOf('<section id="gradient-update"'),gradient.indexOf('<section id="gradient-lab"'));
 fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('</article>',peer+'</article>'));
 const url=pathToFileURL(file).href;
 browser=await chromium.launch({headless:true,executablePath:process.env.TEACH_PRO_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const context=await browser.newContext({viewport:{width:1440,height:1000}});await context.route('**/*',r=>{if(/^https?:/.test(r.request().url())){remote.push(r.request().url());return r.abort();}return r.continue();});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.waitForSelector('#worked-trace.is-interactive');
 const root=page.locator('#worked-trace'),visible=()=>root.locator('[data-walkthrough-step]:visible').count();
 const fields=()=>page.locator('[data-save-key]').evaluateAll(es=>es.map(e=>[e.dataset.saveKey,e.value??null]));const original=await fields();
 assert.equal(await visible(),1);assert(await root.locator('[data-walkthrough-previous]').isDisabled());
 assert.equal(await root.locator('.table-wrap tbody tr:visible').count(),3,'complete overview stays visible');
 const focusedCharacters=(await root.locator('.walkthrough-panels').innerText()).length;
 await root.locator('[data-walkthrough-next]').click();assert.equal(await root.locator('[aria-current=step]').getAttribute('data-walkthrough-go'),'trace-read');assert(await root.locator('[data-walkthrough-node="trace-read"]').evaluate(e=>e.classList.contains('is-current')));
 assert.equal(await page.locator('#gradient-update [aria-current=step]').getAttribute('data-walkthrough-go'),'gradient-step-one','peer instances remain independent');
 await page.reload();await page.waitForSelector('#worked-trace.is-interactive');assert.equal(await root.locator('[aria-current=step]').getAttribute('data-walkthrough-go'),'trace-read','resume selected explanation');
 await root.locator('[data-walkthrough-go="trace-read"]').focus();await page.keyboard.press('End');assert.equal(await root.locator('[aria-current=step]').getAttribute('data-walkthrough-go'),'trace-finish');assert(await root.locator('[data-walkthrough-next]').isDisabled());
 await page.keyboard.press('Home');assert.equal(await root.locator('[aria-current=step]').getAttribute('data-walkthrough-go'),'trace-lookup');
 await page.keyboard.press('ArrowDown');assert.equal(await root.locator('[aria-current=step]').getAttribute('data-walkthrough-go'),'trace-read');
 await root.locator('[data-walkthrough-view]').click();assert.equal(await visible(),3);const fullCharacters=(await root.locator('.walkthrough-panels').innerText()).length;assert(fullCharacters>focusedCharacters*2);
 await page.reload();await page.waitForSelector('#worked-trace.is-interactive');assert.equal(await visible(),3,'expanded view resumes');
 await root.locator('[data-walkthrough-view]').click();assert.equal(await visible(),1);
 await page.goto(url+'#trace-finish');await page.waitForSelector('#worked-trace.is-interactive');assert(await page.locator('#trace-finish').isVisible(),'deep link opens its explanation');
 await root.locator('[data-walkthrough-go="trace-read"]').click();
 for(const width of [1920,1440,1024,400])for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:1000});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  await root.evaluate(e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-85,behavior:'instant'}));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.equal(await root.locator('.table-wrap tbody tr:visible').count(),3);
  const table=await root.locator('.table-wrap').boundingBox(),panel=await root.locator('.walkthrough-panels').boundingBox(),article=await page.locator('.lesson-body').boundingBox();
  if(width===400){assert((await root.locator('caption').boundingBox()).height<70,'zoomed split-window caption must remain horizontal');assert.equal(await root.locator('tbody td:visible').count(),8,'compact overview shows three outcomes plus current input and action');}
  if(article.width>=864)assert(panel.x>table.x+table.width);else assert(panel.y>=table.y+table.height);
  await page.screenshot({path:path.join(qa,`reading-${width}-${theme}.png`),animations:'disabled'});layouts.push({width,theme,noOverflow:true,overviewVisible:true});
 }
 await page.setViewportSize({width:1440,height:1000});await page.evaluate(()=>document.documentElement.style.fontSize='32px');
 const table=await root.locator('.table-wrap').boundingBox(),panel=await root.locator('.walkthrough-panels').boundingBox();assert(panel.y>=table.y+table.height,'large type stacks');await page.evaluate(()=>document.documentElement.style.fontSize='');
 await page.emulateMedia({media:'print'});assert.equal(await visible(),3);assert.equal(await root.locator('[data-walkthrough-controls]:visible').count(),0);await page.pdf({path:path.join(qa,'all-explanations-print.pdf')});await page.emulateMedia({media:'screen',reducedMotion:'reduce'});
 assert.deepEqual(await fields(),original,'reading controls never modify answer fields');
 const plain=await browser.newContext({javaScriptEnabled:false,viewport:{width:400,height:1000}}),staticPage=await plain.newPage();await staticPage.goto(url);
 assert.equal(await staticPage.locator('#worked-trace [data-walkthrough-step]:visible').count(),3);assert.equal(await staticPage.locator('#worked-trace [data-walkthrough-controls]:visible').count(),0);await plain.close();
 const blocked=await browser.newContext();await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));const ephemeral=await blocked.newPage();await ephemeral.goto(url);await ephemeral.locator('#worked-trace [data-walkthrough-next]').click();assert(await ephemeral.locator('#trace-read').isVisible());await blocked.close();
 assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
 fs.writeFileSync(path.join(qa,'results.json'),JSON.stringify({passed:true,layouts,focusedCharacters,fullCharacters,independentInstances:true,resume:true,keyboard:true,deepLink:true,fullOverview:true,noAssessmentWrites:true,largeText:true,print:true,noJavaScript:true,storageBlocked:true,errors,remote},null,2));
 console.log('PASS: 8 reading layouts, linked steps, keyboard, reading resume, complete print/no-JS context and unchanged answer fields.');
 }finally{await browser?.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
