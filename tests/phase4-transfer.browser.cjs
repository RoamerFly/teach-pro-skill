/* Independent checks against the compiled challenge pages. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
async function main(){
  const [dir,out]=process.argv.slice(2).map(p=>path.resolve(p));fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.TEACH_PRO_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  try{
    const page=await browser.newPage({reducedMotion:'reduce'});
    const errors=[];page.on('pageerror', e=>errors.push(e.message));
    const url=id=>pathToFileURL(path.join(dir,id,'lessons','0001-'+id+'.html')).href;
    for(const width of [1280,800]){
      await page.setViewportSize({width,height:850});
      for(const id of ['trail-scale','stage-spotlight','paper-weave','letter-voices']){
        await page.goto(url(id));await page.evaluate(w=>document.documentElement.dataset.theme=w===800?'dark':'light',width);
        let target=page.locator('.lesson-body');
        const live=target.locator('[data-scene-frame=live]');
        if(id==='trail-scale'||id==='stage-spotlight'){
          const field=target.locator('input[type=number]').first();
          await field.fill(id==='trail-scale'?'4':'7.5');await field.press('Tab');
          const text=await live.locator('.scene-reading').innerText();
          if(id==='trail-scale') assert.match(text,/1000/);
          else {assert.equal(await live.locator('svg').count(),2);assert.match(text,/3\s*米/);}
          target=target.locator('.learning-view');
        }else if(id==='paper-weave'){
          const instances=target.locator('[data-interactive=local-paper-loom]');
          assert.equal(await instances.count(),2);
          const a=instances.first(),b=instances.last(),read=x=>x.locator('[data-reading]').innerText();
          const before=await read(b);assert.match(before,/0 对同面/);
          await a.locator('[data-row]').nth(1).focus();await page.keyboard.press('Space');
          assert.match(await read(a),/8 对同面/);assert.match(await read(a),/3 格/);
          assert.equal(await read(b),before);
          await a.evaluate(n=>{TeachInteractive.destroy(n);TeachInteractive.mount(n);});assert.equal(await read(a),before);
          await a.locator('[data-all]').click();assert.match(await read(a),/左上角露经/);
          target=a;
        }else{
          assert.equal(await target.locator('[data-interactive],[data-view-kind]').count(),0);
          target=target.locator('section').first();
        }
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id+' overflow');
        await target.screenshot({path:path.join(out,id+'-'+width+'.png'),animations:'disabled'});
      }
    }
    const plain=await browser.newPage({javaScriptEnabled:false,offline:true});await plain.goto(url('paper-weave'));
    assert.equal(await plain.locator('[data-interactive=local-paper-loom] tbody td').count(),32);
    assert.deepEqual(errors,[]);console.log('PASS four independent courses: new numeric inputs, dual-view binding, local instance isolation, remount, static reading and 2 responsive widths');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
