const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const skill = path.resolve(__dirname,'../teach-pro');
const evidence = path.resolve(process.argv[2]);
const gallery = 'template-library/showcases/';
const cases = {
  lever: ['平衡','6 N·格'], overlap: ['刚好相接','共同使用 0 小时'],
  mean: ['增加三厘米','得到 5 厘米'], bundle: ['五张','付款 12 元'],
  cut: ['越过边界','= -2 厘米'], sentence: ['加入地点','开关为 1'],
  route: ['交付印制','印制使用确认过的校样'], bend: ['拉高控制点','曲线抬高 40 格']
};
async function main() {
  fs.mkdirSync(evidence,{recursive:true});
  const server = http.createServer((req,res)=>{
    const file = path.resolve(skill,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if(!file.startsWith(skill+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {res.writeHead(404);return res.end();}
    res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript'})[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch({executablePath:process.env.TEACH_PRO_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  try {
    const page = await browser.newPage({reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    for(const [name,[button,expected]] of Object.entries(cases)) {
      for(const [width,theme] of [[1280,'light'],[800,'dark'],[800,'light'],[1280,'dark']]) {
        await page.setViewportSize({width,height:860});
        const file=gallery+name+'.html';
        await page.goto(width===1280?pathToFileURL(path.join(skill,file)).href:'http://127.0.0.1:'+server.address().port+'/'+file);
        await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
        const root=page.locator('.learning-view');
        const frame=root.locator('[data-scene-frame=live]');
        assert.equal(await root.locator('.scene-controls').count(),1);
        const before=await frame.locator('svg').evaluateAll(nodes=>nodes.map(n=>n.outerHTML));
        const base=path.join(evidence,name+'-'+width+'-'+theme);
        if (width===1280&&theme==='light'||name==='lever') await root.screenshot({path:base+'-initial.png'});
        await root.getByRole('button',{name:button,exact:true}).focus();
        await page.keyboard.press('Space');
        assert((await frame.innerText()).includes(expected),name+' '+expected);
        assert.notDeepEqual(await frame.locator('svg').evaluateAll(nodes=>nodes.map(n=>n.outerHTML)),before);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+name);
        if(width===800&&theme==='dark'||name==='lever') await root.screenshot({path:base+'-changed.png'});
        if (name==='lever') {
          assert.equal(await frame.locator('svg').nth(1).locator('rect').last().getAttribute('width'),'120');
          await root.locator('input[type=range]').focus(); await page.keyboard.press('ArrowRight');
          assert.equal(await frame.locator('svg').nth(1).locator('rect').last().getAttribute('width'),'140');
          assert((await frame.innerText()).includes('7 N·格'));
        }
        await root.getByRole('button',{name:'复位',exact:true}).click();
        assert.deepEqual(await frame.locator('svg').evaluateAll(nodes=>nodes.map(n=>n.outerHTML)),before);
        await root.evaluate(n=>{TeachInteractive.destroy(n);TeachInteractive.mount(n);});
        assert.equal(await root.locator('.scene-controls').count(),1);
      }
    }
    await page.emulateMedia({media:'print'});
    assert(await page.locator('[data-scene-frame=example]').first().isVisible());
    assert.equal(await page.locator('.scene-controls').isVisible(),false);
    const plain=await browser.newPage({javaScriptEnabled:false,offline:true});
    await plain.goto(pathToFileURL(path.join(skill,gallery,'lever.html')).href);
    assert.equal(await plain.locator('[data-view-state]:visible').count(),3);
    assert.deepEqual(errors,[]);
    console.log('PASS: 8 scenes × 4 theme/width combinations, file/HTTP, keyboard, derived graphics, reset/remount, print and offline static examples; browser '+browser.version());
  } finally {await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
