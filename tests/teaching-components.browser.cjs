/* Synthetic reference only. No learner data, services or external requests. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const repo=path.resolve(__dirname,'..'),fixture='teach-pro/references/examples/interactive/components.html';
const qa=path.resolve(process.env.COMPONENT_QA_DIR||path.join(repo,'evals/artifacts/teaching-components'));
const errors=[],external=[],results=[];
const server=http.createServer((req,res)=>{
 const requested=path.resolve(repo,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!requested.startsWith(repo+path.sep)||!fs.existsSync(requested)||fs.statSync(requested).isDirectory()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',requested.endsWith('.js')?'text/javascript':requested.endsWith('.css')?'text/css':'text/html');res.end(fs.readFileSync(requested));
});
let browser;
async function input(page,selector,value){await page.locator(selector).fill(value);}
async function noOverflow(page){assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'whole-page horizontal overflow');}
(async()=>{try{
 fs.mkdirSync(qa,{recursive:true});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 browser=await chromium.launch({headless:true,executablePath:process.env.TEACH_PRO_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const context=await browser.newContext({viewport:{width:1440,height:900}});
 await context.route('**/*',route=>{const u=new URL(route.request().url());if(['http:','https:'].includes(u.protocol)&&u.hostname!=='127.0.0.1'){external.push(u.href);return route.abort();}return route.continue();});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 for(const url of [pathToFileURL(path.join(repo,fixture)).href,`http://127.0.0.1:${server.address().port}/${fixture}`]){
  await page.goto(url);assert.equal(await page.locator('.learning-lab.is-interactive').count(),5);
  await input(page,'#parameter-x-number','3');assert.equal(await page.locator('#parameter-demo [data-output=result]').innerText(),'7');assert.equal(await page.locator('#parameter-x').inputValue(),'3');
  await page.locator('#parameter-model').selectOption('quadratic');assert.equal(await page.locator('#parameter-demo [data-output=result]').innerText(),'19');
  await page.locator('#parameter-x').focus();await page.keyboard.press('ArrowRight');assert.equal(await page.locator('#parameter-x-number').inputValue(),'3.5');
  await input(page,'#parameter-a','0');assert((await page.locator('#parameter-demo [data-output=state]').innerText()).includes('临界'));
  await input(page,'#parameter-x-number','6');assert(await page.locator('#parameter-demo [data-interactive-error]').isVisible());
  await page.locator('#parameter-demo [data-action=reset]').click();assert.equal(await page.locator('#parameter-demo [data-output=result]').innerText(),'5');
  await input(page,'#comparison-tail','700');assert.equal(await page.locator('#comparison-demo [data-output=mean]').innerText(),'156');assert.equal(await page.locator('#comparison-demo [data-output=median-shift]').innerText(),'0');
  const bounds=await page.locator('#comparison-demo svg').evaluate(svg=>[...svg.querySelectorAll('circle')].map(n=>Number(n.getAttribute('cy'))));assert(bounds.every(y=>y>=29&&y<=211));
  const editor=page.locator('#matrix-demo .matrix-editor').first();
  await editor.getByRole('spinbutton').first().fill('2');
  assert.equal(await page.locator('#matrix-demo [data-matrix-result] td').first().innerText(),'22');
  await page.locator('#matrix-demo [data-action=reset]').click();
  for (const summary of await page.locator('#matrix-demo .matrix-editor summary').all()) await summary.click();
  await input(page,'#matrix-a','[[1,0,0],[0,1,0],[0,0,1]]');await page.locator('#matrix-operation').selectOption('cooccurrence');assert.equal(await page.locator('#matrix-demo [data-output=sum]').innerText(),'1');
  assert.equal(await page.locator('#matrix-demo table').count(),5);
  await page.locator('#matrix-demo table').nth(1).locator('td').nth(1).focus();
  assert.match(await page.locator('#matrix-demo [data-output=substitution]').innerText(), /全部有序配对.*1 × 1 = 1/);assert.equal(await page.locator('#matrix-demo table').last().locator('td').nth(1).innerText(),'0.166667');
  await page.locator('#matrix-demo table').last().locator('td').nth(1).focus();assert((await page.locator('#matrix-demo [data-output=cell]').innerText()).includes('第 1 行第 2 列'));
  await input(page,'#matrix-a','[[0.2,0.8],[0.6,0.4]]');await input(page,'#matrix-b','[[0.75,0.25]]');await page.locator('#matrix-operation').selectOption('projection');assert.equal(await page.locator('#matrix-demo table').last().locator('td').first().innerText(),'0.529059');
  assert((await page.locator('#matrix-demo [data-output=substitution]').innerText()).includes('0.75×√0.2'));
  await input(page,'#matrix-a','not json');assert.equal(await page.locator('#matrix-demo [data-output=substitution]').isVisible(),false);assert(await page.locator('#matrix-demo [data-interactive-error]').isVisible());await page.locator('#matrix-demo [data-action=reset]').click();assert.equal(await page.locator('#matrix-demo table td').first().innerText(),'17');
  await page.locator('#stepper-demo [data-action=step]').click();assert((await page.locator('#stepper-demo [data-output=variables]').innerText()).includes('新total=2'));assert.equal(await page.locator('#stepper-demo [data-code-line="3"]').getAttribute('class'),'is-current');
  await page.locator('[data-step-go=trace-two]').focus();await page.keyboard.press('End');assert((await page.locator('#stepper-demo [data-output=step-status]').innerText()).includes('第 3/3'));
  await page.locator('#stepper-demo [data-action=back]').click();await page.locator('#stepper-demo [data-action=reset]').click();
  await page.locator('#stepper-demo [data-action=play]').click();await page.waitForFunction(()=>document.querySelector('#stepper-demo [data-output=step-status]').textContent.includes('第 2/3'));await page.locator('#stepper-demo [data-action=play]').click();assert.equal(await page.locator('#stepper-demo [data-action=play]').innerText(),'播放');
  await page.locator('[data-node=node-matrix]').focus();await page.keyboard.press('ArrowRight');assert.equal(await page.locator('[data-node=node-transpose]').getAttribute('aria-pressed'),'true');
  // Repeated mount is inert; destroy removes listeners and restores static results, then remount works once.
  await page.evaluate(()=>{const root=document.querySelector('#stepper-demo');TeachInteractive.mount(root);TeachInteractive.destroy(root);TeachInteractive.mount(root);});
  await page.locator('#stepper-demo [data-action=reset]').click();await page.locator('#stepper-demo [data-action=step]').click();assert((await page.locator('#stepper-demo [data-output=step-status]').innerText()).includes('第 2/3'));
  await page.evaluate(()=>{const original=document.querySelector('#comparison-demo'),copy=original.cloneNode(true);copy.id='comparison-copy';copy.querySelectorAll('[id]').forEach(n=>n.id='copy-'+n.id);copy.querySelectorAll('label[for]').forEach(n=>n.htmlFor='copy-'+n.htmlFor);original.after(copy);TeachInteractive.mount(copy);});
  await input(page,'#copy-comparison-tail','170');assert.equal(await page.locator('#comparison-copy [data-output=mean]').innerText(),'50');assert.equal(await page.locator('#comparison-demo [data-output=mean]').innerText(),'156');
  if(url.startsWith('http')){await input(page,'#parameter-x-number','4');await page.reload();assert.equal(await page.locator('#parameter-x-number').inputValue(),'4');assert.equal(await page.locator('#parameter-demo [data-output=result]').innerText(),'9');}
  results.push({mode:url.startsWith('file')?'file':'HTTP',interactions:'parameters, matrix steps, comparison, keyboard, playback, destroy/remount, multi-instance, errors/reset passed'});
 }
 await page.locator('#parameter-demo [data-action=reset]').click();
 for(const [width,height] of [[1440,900],[1280,800],[800,650],[1024,768]])for(const theme of ['light','dark']){
  await page.setViewportSize({width,height});await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);await noOverflow(page);
  await page.locator('#matrix-demo').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(qa,`matrix-${width}-${theme}.png`)});
  results.push({width,height,theme,wholePageOverflow:false});
 }
 await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#stepper-demo [data-action=reset]').click();await page.locator('#stepper-demo [data-action=step]').click();
 await page.emulateMedia({media:'print'});assert(await page.locator('#trace-two').isVisible());assert(await page.locator('#trace-five').isVisible());assert.equal(await page.locator('#stepper-demo [data-action=step]').isVisible(),false);await page.pdf({path:path.join(qa,'components-print.pdf')});
 const staticContext=await browser.newContext({javaScriptEnabled:false,viewport:{width:800,height:844}}),staticPage=await staticContext.newPage();await staticPage.goto(pathToFileURL(path.join(repo,fixture)).href);assert(await staticPage.locator('#trace-five').isVisible());assert(await staticPage.locator('#node-product').isVisible());assert(await staticPage.locator('#matrix-demo').innerText().then(t=>t.includes('0.529059')));assert(await staticPage.locator('#parameter-demo [data-action=reset]').isDisabled());await noOverflow(staticPage);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);fs.writeFileSync(path.join(qa,'results.json'),JSON.stringify({results,errors,external,noJS:true,print:true,reducedMotion:true},null,2));console.log(JSON.stringify({passed:true,checks:results.length,qa}));
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}})().catch(e=>{console.error(e);process.exitCode=1;});
