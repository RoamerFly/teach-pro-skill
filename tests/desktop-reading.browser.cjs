// Run against a complete generated course; Chromium's own tabs API sets browser zoom.
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const {spawn} = require('node:child_process');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const [course, dest] = process.argv.slice(2).map(p => path.resolve(p));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'teach-desktop-'));
const extension = path.join(tmp,'zoom-extension');
fs.mkdirSync(extension); fs.mkdirSync(dest,{recursive:true});
fs.writeFileSync(path.join(extension,'manifest.json'),JSON.stringify({
  manifest_version:3, name:'Local course zoom test', version:'1.0',
  permissions:['tabs'], background:{service_worker:'worker.js'}
}));
fs.writeFileSync(path.join(extension,'worker.js'),'chrome.runtime.onInstalled.addListener(()=>{});');
async function run() {
  const server = spawn(process.env.TEACH_PRO_PYTHON || 'python',['-X','utf8','-Bu','serve_course.py','--no-browser','--session-only','--port','0'],{cwd:course,windowsHide:true});
  server.stderr.resume();
  let context;
  try {
    const base = await new Promise((ok,fail)=>{
      let output='';const timer=setTimeout(()=>fail(Error('startup timeout')),15000);
      server.once('error',fail); server.stdout.on('data',part=>{
        output+=part;const url=output.match(/Course ready: (http:\/\/127\.0\.0\.1:\d+)\//);
        if(url){clearTimeout(timer);ok(url[1]);}
      });
    });
    context = await chromium.launchPersistentContext(path.join(tmp,'profile'),{
      executablePath:process.env.TEACH_PRO_BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      headless:true,viewport:null,ignoreDefaultArgs:['--disable-extensions'],
      args:['--disable-extensions-except='+extension,'--load-extension='+extension,'--window-size=1440,940']
    });
    const page=context.pages()[0], errors=[], bad=[], metrics=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400 && !r.url().includes('/api/'))bad.push(r.status()+' '+r.url());});
    const lesson=fs.readdirSync(path.join(course,'lessons')).find(x=>x.endsWith('.html'));
    await page.goto(base+'/lessons/'+encodeURIComponent(lesson));
    const worker=context.serviceWorkers()[0] || await context.waitForEvent('serviceworker',{timeout:8000});
    async function zoom(value) {
      const actual=await worker.evaluate(async ({base,value})=>{
        const tab=(await chrome.tabs.query({})).find(t=>t.url?.startsWith(base));
        await chrome.tabs.setZoom(tab.id,value); return chrome.tabs.getZoom(tab.id);
      },{base,value});
      assert.equal(actual,value);
    }
    async function measure(label) {
      const result=await page.evaluate(()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,
        overflow:document.documentElement.scrollWidth-innerWidth}));
      metrics.push({label,...result}); assert(result.overflow<=1,JSON.stringify(metrics.at(-1)));
      const client = await context.newCDPSession(page);
      try {
        const capture = await client.send('Page.captureScreenshot',{captureBeyondViewport:false});
        fs.writeFileSync(path.join(dest,label+'.png'),Buffer.from(capture.data,'base64'));
      } finally { await client.detach(); }
    }
    for(const value of [1,1.25,1.5,2]){
      await zoom(value); await page.waitForTimeout(150); await measure('zoom-'+value);
    }
    assert(metrics[3].width < metrics[0].width*.53 && metrics[3].dpr > 1.9*metrics[0].dpr);
    await zoom(1);
    for(const [width,height] of [[1920,1080],[1440,900],[1280,720],[1024,768],[800,650]]){
      await page.setViewportSize({width,height}); await page.reload();
      await measure('window-'+width+'x'+height);
    }
    const edge=page.locator('.sidebar-collapse'), bar=page.locator('.lesson-toolbar-toggle');
    if(await edge.getAttribute('aria-expanded')==='true') await edge.click();
    await bar.focus();await page.keyboard.press('Space');
    await page.waitForSelector('.is-immersive');
    await page.reload(); await page.waitForSelector('.is-immersive');
    await bar.click();await edge.click(); assert(await page.locator('.sidebar-scroll').isVisible());
    await page.locator('.sidebar-settings').click();await page.locator('.sidebar-back').click();
    await page.waitForURL('**/lessons/**');
    await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
    await page.evaluate(()=>document.documentElement.dataset.theme='auto');
    await page.screenshot({path:path.join(dest,'desktop-dark.png')});
    await page.emulateMedia({media:'print'}); assert(await page.locator('h1').first().isVisible());
    assert.deepEqual(bad,[]);assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(dest,'measurements.json'),JSON.stringify({browser:context.browser().version(),metrics,errors,bad},null,2));
    console.log('PASS',JSON.stringify(metrics));
  } finally {
    if(context)await context.close();server.kill();
    fs.rmSync(tmp,{recursive:true,force:true,maxRetries:4,retryDelay:100});
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
