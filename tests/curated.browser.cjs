/* Offline author references, keyboard and pointer, repeated instance and static output. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const directory = path.resolve(__dirname, '../teach-pro/template-library/showcases');
const out = path.resolve(process.argv[2]);
async function verify(page, id, root, capture) {
  const reading = root.locator('[data-reading]');
  const note = async (pattern, name) => {
    assert.match(await reading.innerText(), pattern);
    if (capture) await root.screenshot({path:path.join(out, id + '-' + name + '.png')});
  };
  if (id === 'shadow') {
    const range = root.locator('input');
    await note(/影长 1.5 m/, 'initial');
    await range.focus(); await page.keyboard.press('End');
    await note(/影长 3 m/, 'changed');
    assert.equal(await root.locator('[data-shadow]').getAttribute('d'), 'M318 180H456');
    await page.keyboard.press('Home'); await note(/影长 0 m/, 'boundary');
    const handle = await root.locator('[data-board] rect').boundingBox();
    const svg = await root.locator('svg').boundingBox();
    await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
    await page.mouse.down(); await page.mouse.move(handle.x + handle.width / 2 + svg.width / 4,handle.y + handle.height / 2,{steps:8}); await page.mouse.up();
    assert(Number(await range.inputValue()) > 0);
  } else if (id === 'merge') {
    const next = root.locator('[data-next]'), output = root.locator('[data-output-cards] > li');
    await note(/第 0\/4 步/, 'initial');
    await next.click(); await root.locator('select').selectOption('right');
    assert.deepEqual(await output.allTextContents(), ['2C']);
    assert.equal(await root.locator('[data-trace-board]').getAttribute('data-last-lane'), 'right');
    await note(/取右队/, 'changed');
    await next.click(); await next.click(); await next.click();
    assert.deepEqual(await output.allTextContents(), ['2C', '2A', '3D', '5B']);
    assert(await next.isDisabled()); await note(/另一队已经取空/, 'boundary');
    await root.locator('[data-back]').click(); assert.deepEqual(await output.allTextContents(), ['2C', '2A', '3D']);
  } else {
    await note(/条件未发生/, 'initial');
    const witness = root.locator('[data-record="丙"]');
    await witness.focus(); await page.keyboard.press('Enter');
    await note(/这是一条反例/, 'changed');
    await root.locator('select').selectOption('reverse'); await note(/相容/, 'boundary');
    await root.locator('[data-record="乙"]').click(); await note(/这是一条反例/, 'reverse');
  }
  await root.locator('[data-reset]').click();
}
async function run() {
  fs.mkdirSync(out,{recursive:true});
  const browser = await chromium.launch({executablePath:process.env.TEACH_PRO_BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  const log = [];
  try {
    const page = await browser.newPage({offline:true,reducedMotion:'reduce'}), errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    for (const [width,height,theme] of [[1440,900,'light'],[1280,720,'dark'],[800,650,'dark'],[800,650,'light']]) {
      await page.setViewportSize({width,height});
      for (const id of ['shadow','merge','witness']) {
        const url = pathToFileURL(path.join(directory, 'curated/local-'+id, 'demo.html')).href;
        await page.goto(url); await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
        const root=page.locator('#reference');
        await verify(page,id,root,width===1440);
        if(width===800 && theme==='dark') await root.screenshot({path:path.join(out,id+'-split-dark.png')});
        await root.evaluate(n=>{
          TeachInteractive.destroy(n); const other=n.cloneNode(true); other.id='second'; n.after(other);
          TeachInteractive.mount(n); TeachInteractive.mount(n); TeachInteractive.mount(other);
        });
        const other=page.locator('#second'), before=await other.locator('[data-reading]').innerText();
        await verify(page,id,root,false);
        assert.equal(await other.locator('[data-reading]').innerText(),before);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        log.push({id,width,height,theme,states:'initial,changed,boundary,reset,remount,isolated'});
      }
    }
    await page.goto(pathToFileURL(path.join(directory,'index.html')).href);
    await page.getByRole('button',{name:'原创操作'}).click();
    assert.equal(await page.locator('[data-family]:visible a').count(),3);
    const plain=await browser.newPage({javaScriptEnabled:false,offline:true});
    for(const id of ['shadow','merge','witness']){
      const url=pathToFileURL(path.join(directory,'curated/local-'+id,'demo.html')).href;
      await plain.goto(url);assert((await plain.locator('figure').innerText()).length>110);
      assert.equal(await plain.locator('[data-tools]').isVisible(),false);
      await page.goto(url);await page.emulateMedia({media:'print'});assert.equal(await page.locator('[data-tools]').isVisible(),false);
    }
    assert.deepEqual(errors,[]);console.log(JSON.stringify({browser:browser.version(),cases:log,errors,staticPrint:3},null,2));
  } finally {await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
