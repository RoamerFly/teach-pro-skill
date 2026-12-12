/* Reproduce the wide-screen blank-right regression without desktop control or model calls. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const repo=path.resolve(__dirname,'..'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'teach-prose-'));
const qa=path.resolve(process.env.PROSE_QA_DIR||'../competition-work/prose-layout-browser');
const python=process.env.TEACH_PRO_PYTHON||'python',errors=[],requests=[],layouts=[];let browser;
const rects=selector=>Array.from(document.querySelector(selector).children,e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,right:r.right,bottom:r.bottom};});
async function checkParagraphEdges(page) {
  const gaps = await page.locator('#task-and-gap > p, #task-and-gap > .prose-flow > p').evaluateAll(nodes =>
    nodes.map(node => {
      const box = node.getBoundingClientRect();
      const section = node.closest('section').getBoundingClientRect();
      return Math.max(Math.abs(box.left - section.left), Math.abs(box.right - section.right));
    }));
  assert(gaps.length > 0 && gaps.every(gap => gap < 2), 'paragraphs must fill the reading column: ' + gaps);
}
(async()=>{try{
 fs.mkdirSync(qa,{recursive:true});
 for(const [builder,out] of [['build_deep_example.py','agent'],['build_interactive_example.py','interactive']])
  execFileSync(python,['-X','utf8','-B','teach-pro/scripts/'+builder,path.join(temp,out)],{cwd:repo,windowsHide:true});
 browser=await chromium.launch({headless:true,executablePath:process.env.TEACH_PRO_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const context=await browser.newContext();await context.route('**/*',r=>{if(/^https?:/.test(r.request().url())){requests.push(r.request().url());return r.abort();}return r.continue();});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const agent=pathToFileURL(path.join(temp,'agent/lessons/0001-agent-loop-and-runtime.html')).href;
 const gradient=pathToFileURL(path.join(temp,'interactive/lessons/0002-gradient-descent.html')).href;
 for(const width of [2118,1440,1024,768,390])for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:1100});await page.goto(agent);await page.waitForSelector('[data-homework-open]');
  await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  const content=await page.locator('.lesson-body').boundingBox();
  const pair=await page.evaluate(rects,'#data-and-authority .prose-grid');
  const code=await page.evaluate(rects,'#runtime-code .code-explainer');
  assert(pair[1].y>=pair[0].bottom);assert(Math.abs(pair[0].x-pair[1].x)<1);
  assert(code[1].y>=code[0].bottom);
  const reading=await page.locator('#task-and-gap').boundingBox();
  assert(Math.abs(reading.x-content.x)<2,'continuous sections align with content');
  assert(Math.abs(reading.width-content.width)<2,'continuous sections use available width');
  await checkParagraphEdges(page);
  const flow=page.locator('#task-and-gap .prose-flow');assert.equal(await flow.count(),1);assert.equal(await flow.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(/\s+/).length.toString()),'1');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert(await page.locator('#runtime-code pre').evaluate(e=>{const range=document.createRange();range.setStart(e.querySelector('code').firstChild,0);range.setEnd(e.querySelector('code').firstChild,1);return range.getBoundingClientRect().top>=e.querySelector('.copy-code').getBoundingClientRect().bottom;}),'copy button must not cover the first code line');
  assert.equal(await page.locator('.inline-concept').first().evaluate(e=>getComputedStyle(e).display),'inline');
  await page.locator('#runtime-code').evaluate(e=>window.scrollTo({top:e.offsetTop-90,behavior:'instant'}));
  await page.screenshot({path:path.join(qa,`code-${width}-${theme}.png`),animations:'disabled'});
  layouts.push({width,theme,contentWidth:content.width,comparison:'stacked',code:'stacked',proseAligned:true,noOverflow:true});
 }
 await page.setViewportSize({width:1440,height:1100});
 await page.goto(agent);await page.waitForSelector('.sidebar-collapse');await page.locator('.sidebar-collapse').click();
 const expandedWidth=(await page.locator('.lesson-body').boundingBox()).width;
 const expandedPair=await page.evaluate(rects,'#data-and-authority .prose-grid');assert(expandedPair[1].y>=expandedPair[0].bottom);
 assert(expandedWidth<=992.5,'collapsed navigation preserves the centered reading measure');await page.locator('.sidebar-collapse').click();
 await page.evaluate(()=>document.documentElement.style.fontSize='32px');
 const enlarged=await page.evaluate(rects,'#data-and-authority .prose-grid');assert(enlarged[1].y>=enlarged[0].bottom,'large text must stack');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.screenshot({path:path.join(qa,'large-text.png'),animations:'disabled'});
 await page.goto(gradient);await page.waitForSelector('[data-homework-open]');
 assert((await page.locator('#gradient-convergence .inline-formula').allTextContents()).some(t=>t.includes('xk = qk·x0')));
 assert.equal(await page.locator('#gradient-convergence .inline-formula sup').innerText(),'k');
 for(const width of [2118,390])for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:1100});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  const colors=await page.locator('.inline-formula').first().evaluate(e=>{const s=getComputedStyle(e);return [s.color,s.backgroundColor];});
  const luminance=c=>{const a=c.match(/[\d.]+/g).slice(0,3).map(v=>{v=Number(v)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return .2126*a[0]+.7152*a[1]+.0722*a[2];};
  const l=colors.map(luminance);assert((Math.max(...l)+.05)/(Math.min(...l)+.05)>=4.5,'formula contrast');
  await page.locator('#gradient-problem').evaluate(e=>window.scrollTo({top:e.offsetTop-90,behavior:'instant'}));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.screenshot({path:path.join(qa,`formula-${width}-${theme}.png`),animations:'disabled'});
 }
 await page.evaluate(()=>{const p=document.createElement('p');p.innerHTML='标识符与长式换行：<code>'+ 'very_long_identifier_'.repeat(12)+'</code>；<span class="inline-formula">'+ 'x_next='.repeat(30)+'</span>';document.querySelector('#gradient-problem .prose-grid>div').append(p);});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'long inline tokens must wrap');
 await page.goto(agent);await page.emulateMedia({media:'print'});
 assert.equal(await page.locator('.code-explainer').first().evaluate(e=>getComputedStyle(e).display),'block');
 await page.pdf({path:path.join(qa,'reading-print.pdf')});await page.emulateMedia({media:'screen'});
 const nojs=await browser.newContext({javaScriptEnabled:false,viewport:{width:2118,height:1100}}),staticPage=await nojs.newPage();
 await staticPage.goto(agent);assert.equal(await staticPage.locator('#agent-loop-answer').count(),1);
 await checkParagraphEdges(staticPage);
 const staticPair=await staticPage.evaluate(rects,'#failure-and-stop .prose-grid');assert(staticPair[1].y>=staticPair[0].bottom);
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 fs.writeFileSync(path.join(qa,'results.json'),JSON.stringify({passed:true,layouts,formulaLayouts:4,sidebarCollapse:true,largeText:true,longInlineTokens:true,print:true,noJavaScript:true,errors,networkRequests:requests},null,2));
 console.log('PASS: 10 Agent layouts, 4 formula layouts, large text, print, no-JS, no external requests.');
 }finally{await browser?.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
