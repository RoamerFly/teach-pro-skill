/* Inspect authored lesson workspaces independently of the authoring tool. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

async function main() {
  const [courseRoot, output] = process.argv.slice(2).map(p => path.resolve(p));
  fs.mkdirSync(output, {recursive:true});
  const browser = await chromium.launch({executablePath:process.env.TEACH_PRO_BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  const results = [];
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const dir of fs.readdirSync(courseRoot)) {
      const lessons = path.join(courseRoot, dir, 'lessons');
      if (!fs.existsSync(lessons)) continue;
      for (const file of fs.readdirSync(lessons).filter(file => file.endsWith('.html'))) {
        await page.goto(pathToFileURL(path.join(lessons,file)).href);
        const labs = page.locator('.lesson-body [data-interactive]');
        assert(await labs.count() >= 1, file);
        for (const width of [1440,1280,1024,800]) {
          await page.setViewportSize({width,height:width===1440 ? 900 : width===1280 ? 800 : 844});
          for (const theme of ['light','dark']) {
            await page.evaluate(t => document.documentElement.dataset.theme=t, theme);
            await page.evaluate(() => new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
            const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1 ? [] :
              [...document.querySelectorAll('body *')].filter(n=>n.getBoundingClientRect().right>innerWidth+1)
              .slice(0,12).map(n=>n.tagName+'.'+n.className));
            assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),file+' '+width+' '+theme+' '+overflow.join(', '));
            assert.equal(await labs.locator('[data-interactive-error]:visible').count(), 0, file+' component initialization');
          }
        }
        await page.setViewportSize({width:1280,height:800});
        await page.evaluate(()=>document.documentElement.dataset.theme='light');
        await labs.first().scrollIntoViewIfNeeded();
        await page.screenshot({path:path.join(output,dir+'.png'),animations:'disabled'});
        // Verify the published lesson and its actual controls, including the same widget used twice.
        const press = (id,action) => page.locator('#'+id+' [data-action="'+action+'"]').click();
        const value = (id,key) => page.locator('#'+id+' [data-output="'+key+'"]').innerText();
        async function set(id,key,v) {
          await page.locator('#'+id+' [data-input="'+key+'"]').first().evaluate((node,raw)=>{
            node.value=raw;
            node.dispatchEvent(new Event('input',{bubbles:true}));
          },v);
        }
        if(dir==='statistics'){
          await set('stats-outlier','outlier','700');
          assert.equal(await value('stats-outlier','mean'),'156');
          assert.equal(await value('stats-outlier','median'),'20');
          await set('stats-variance-lab','x','20');
          assert(Math.abs(Number(await value('stats-variance-lab','result'))-800/3)<.01);
        } else if(dir==='gradient'){
          await press('gd-lab','step');
          assert.equal(await value('gd-lab','x'),'1.8');
          await press('gd-lab','back');
          assert.equal(await value('gd-lab','x'),'3');
          await page.locator('#gd-trace [data-walkthrough-next]').click();
        } else if(dir==='binary'){
          for(const id of ['bs-main-lab','bs-boundary-lab']){
            await press(id,'step');
            assert.equal(await value(id,'iteration'),'1');
            await press(id,'back');
            assert.equal(await value(id,'iteration'),'0');
          }
        } else if(dir==='report'){
          await set('doc-matrix-lab','matrix-a','[[1,0],[1,0]]');
          assert.equal(await page.locator('#doc-matrix-lab table').last().locator('td').first().innerText(),'1');
          await set('doc-projection-lab','matrix-b','[[1,0]]');
          assert(Math.abs(Number(await page.locator('#doc-projection-lab table').last().locator('td').first().innerText())-Math.sqrt(.2))<.00001);
        }
        for(const lab of await labs.all()){
          const annotation=lab.locator('[data-annotation]').last();
          if(await annotation.count()){
            const explanation=await annotation.getAttribute('data-annotation');
            await annotation.click();
            assert((await lab.locator('[data-output=annotation]').innerText()).includes(explanation));
          }
        }
        const plans = JSON.parse(fs.readFileSync(path.join(courseRoot,dir,'lesson-plans',file.replace(/\.html$/,'.json')),'utf8'));
        const offline=await browser.newContext({javaScriptEnabled:false});
        const plain=await offline.newPage();
        await plain.goto(page.url());
        for (const item of plans.interactions) {
          const fallback=plain.locator('#'+item.static_anchor.split('#').pop());
          assert(await fallback.isVisible(), file+' '+item.static_anchor);
        }
        await offline.close();
        results.push({file,interactions:plans.interactions.length,chapters:plans.chapters.length,exercises:plans.exercises.length,layouts:8});
      }
    }
    assert.equal(results.length,5);
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(results,null,2));
    console.log(JSON.stringify(results));
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
