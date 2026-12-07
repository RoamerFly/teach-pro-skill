const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

async function main() {
  const root = path.resolve(process.argv[2]);
  const url = pathToFileURL(path.join(root,'course/lessons/0001-binary.html')).href;
  const browser = await chromium.launch({executablePath:process.env.TEACH_PRO_BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  try {
    const page = await browser.newPage({reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(process.env.TEACH_VIEW_HTTP || url);
    const view = page.locator('#view-interval');
    const current = view.locator('[data-view-state]:visible');
    const shots = path.join(root,'screens');
    fs.mkdirSync(shots,{recursive:true});
    for (const width of [1440,390,320]) {
      await page.setViewportSize({width,height:900});
      for (const theme of ['light','dark']) {
        await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
        await view.getByRole('button').first().click();
        assert.equal(await current.locator('.view-current').getAttribute('width'),'84');
        await view.screenshot({path:path.join(shots,width+'-'+theme+'-initial.png')});
        await view.getByRole('button').last().focus();
        await page.keyboard.press('Space');
        assert.equal(await current.locator('.view-current').getAttribute('width'),'36');
        assert.equal(await current.locator('.view-current').getAttribute('x'),'48');
        assert.match(await current.innerText(),/保留 3/);
        assert.equal(await page.locator('#view-trace [aria-pressed=true]').innerText(),'初始');
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        await view.screenshot({path:path.join(shots,width+'-'+theme+'-after.png')});
      }
    }
    await page.emulateMedia({media:'print'});
    assert.equal(await current.count(),2);
    const mobile = await browser.newContext({hasTouch:true, viewport:{width:390,height:844}});
    const touch = await mobile.newPage();
    await touch.goto(process.env.TEACH_VIEW_HTTP || url);
    await touch.locator('#view-trace button').last().tap();
    assert.equal(await touch.locator('#view-trace [data-view-state]:visible rect.view-current').getAttribute('x'),'48');
    await mobile.close();
    const offline = await browser.newContext({javaScriptEnabled:false,offline:true});
    const plain = await offline.newPage();
    await plain.goto(url);
    assert.equal(await plain.locator('#view-interval [data-view-state]:visible').count(),2);
    assert.deepEqual(errors,[]);
    console.log('PASS: six viewport/theme pairs, keyboard, independent instances, reset, geometry, print, file and no-JS offline');
  } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
