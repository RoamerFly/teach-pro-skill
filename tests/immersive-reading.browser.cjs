// Real DOM verification of the shared toolbar, saved preferences and restore paths.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const repo = path.resolve(__dirname, '..');
const qa = path.resolve(process.env.IMMERSIVE_QA_DIR || '../competition-work/immersive-reading-browser');
const course = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'teach-immersive-')), 'course');
(async () => {
  let browser;
  const errors = [], layouts = [];
  try {
    fs.mkdirSync(qa, {recursive: true});
    execFileSync(process.env.TEACH_PRO_PYTHON || 'python', ['-X', 'utf8', '-B', 'teach-pro/scripts/build_interface_course.py', course], {cwd: repo, windowsHide: true});
    browser = await chromium.launch({headless: true, executablePath: process.env.TEACH_PRO_BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
    const context = await browser.newContext();
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    const file = pathToFileURL(path.join(course, 'lessons/0001-actions-states-and-feedback.html')).href;
    const bar = page.locator('.lesson-toolbar'), toggle = page.locator('.lesson-toolbar-toggle'), shell = page.locator('.page-shell');
    const immersive = async () => /\bis-immersive\b/.test(await shell.getAttribute('class'));
    const open = async () => {await page.goto(file); await page.waitForSelector('.lesson-toolbar-toggle:not([hidden])');};
    for (const width of [2560, 1440, 1024, 390, 320]) for (const theme of ['light', 'dark']) {
      await page.setViewportSize({width, height: 1000});
      await open();
      await page.evaluate(t => {localStorage.clear(); document.documentElement.dataset.theme = t;}, theme);
      // Reload to apply cleared reading preferences without changing this capture's theme.
      await open(); await page.evaluate(t => document.documentElement.dataset.theme = t, theme);
      const geometry = await page.evaluate(() => {
        const bar = document.querySelector('.lesson-toolbar'), toggle = bar.querySelector('.lesson-toolbar-toggle');
        const r = bar.getBoundingClientRect(), t = toggle.getBoundingClientRect();
        const style=getComputedStyle(toggle),canvas=document.createElement('canvas').getContext('2d');
        const lum=color=>{canvas.clearRect(0,0,1,1);canvas.fillStyle=color;canvas.fillRect(0,0,1,1);return [...canvas.getImageData(0,0,1,1).data].slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);};
        const line=lum(style.borderTopColor),surface=lum(style.backgroundColor);
        return {center: Math.abs(t.x + t.width / 2 - r.x - r.width / 2),
          contained:t.left>=r.left&&t.right<=r.right&&t.top>=r.top+1&&t.bottom<=r.bottom-1,
          outlined:['Top','Right','Bottom','Left'].every(side=>parseFloat(style['border'+side+'Width'])===1),borderContrast:(Math.max(line,surface)+.05)/(Math.min(line,surface)+.05),
          palette: getComputedStyle(bar).backgroundImage !== getComputedStyle(document.querySelector('.sidebar')).backgroundImage,
          overlap: bar.querySelector('.lesson-toolbar-context').getBoundingClientRect().bottom > t.top + 1};
      });
      assert(geometry.center < 1); assert(geometry.palette); assert(!geometry.overlap);assert(geometry.contained&&geometry.outlined&&geometry.borderContrast>=3,JSON.stringify(geometry));
      await toggle.focus(); await page.keyboard.press('Enter');
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
      assert(await page.locator('.lesson-toolbar-context').isHidden());
      assert.equal((await bar.boundingBox()).height,0);
      assert(await bar.evaluate(e=>{const s=getComputedStyle(e);return s.backgroundImage==='none'&&s.backgroundColor==='rgba(0, 0, 0, 0)'&&s.boxShadow==='none'&&parseFloat(s.borderBottomWidth)===0;}));
      assert(await toggle.evaluate(e=>{const b=e.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight&&b.left>=0&&b.right<=innerWidth&&document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('.lesson-toolbar-toggle')===e;}));
      assert(await toggle.evaluate(e=>document.querySelector('#orientation h2').getBoundingClientRect().top>e.getBoundingClientRect().bottom));
      if (width > 900) {
        assert(!await immersive());
        await page.locator('.sidebar-collapse').click();
      }
      await page.waitForFunction(() => document.querySelector('.page-shell').classList.contains('is-immersive'));
      assert(await immersive());
      const fit = await page.evaluate(() => {
        const b = document.querySelector('.lesson-body').getBoundingClientRect(),main=document.querySelector('.lesson-page'),m=main.getBoundingClientRect(),s=getComputedStyle(main,'::before');
        const w=parseFloat(s.width),left=m.left+parseFloat(s.left)-w/2;
        return {center: Math.abs(b.x + b.width / 2 - innerWidth / 2), overflow: document.documentElement.scrollWidth > innerWidth + 1,
          frameFits:left<=b.left-4&&left+w>=b.right+4&&Math.abs(parseFloat(s.top)-document.querySelector('.lesson-toolbar').getBoundingClientRect().height-parseFloat(getComputedStyle(document.documentElement).fontSize)*.45)<1};
      });
      assert(fit.center < 2); assert(!fit.overflow); assert(fit.frameFits,JSON.stringify(fit));
      await page.evaluate(()=>scrollTo({top:700,behavior:'instant'}));
      assert(await toggle.evaluate(e=>{const b=e.getBoundingClientRect();return b.top>=0&&b.top<10&&document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('.lesson-toolbar-toggle')===e;}));
      await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
      if ([1440, 390].includes(width)) await page.screenshot({path: path.join(qa, `immersive-${width}-${theme}.png`)});
      await page.reload(); await page.waitForSelector('.lesson-toolbar-toggle');
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false'); assert(await immersive());
      if (width > 900) {
        await page.locator('.sidebar-collapse').click();
        await page.waitForFunction(() => !document.querySelector('.page-shell').classList.contains('is-immersive'));
        assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
        assert(await page.locator('.sidebar-scroll').isVisible());
        const navTutor = page.locator('[data-toc] a[href="#lesson-tutor"]');
        await navTutor.click(); assert(await page.locator('#tutor-dialog').evaluate(d => d.open));
        await page.keyboard.press('Escape'); assert(await navTutor.evaluate(e => e === document.activeElement));
      } else {
        await page.locator('.nav-toggle').click();
        await page.waitForFunction(() => !document.querySelector('.page-shell').classList.contains('is-immersive'));
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => document.querySelector('.page-shell').classList.contains('is-immersive'));
      }
      await toggle.click(); assert.equal(await toggle.getAttribute('aria-expanded'), 'true'); assert(!await immersive());
      await page.locator('.tutor-open').click(); assert(await page.locator('#tutor-dialog').evaluate(d => d.open));
      await page.keyboard.press('Escape'); assert(await page.locator('.tutor-open').evaluate(e => e === document.activeElement));
      if ([1440, 390].includes(width)) await page.screenshot({path: path.join(qa, `expanded-${width}-${theme}.png`)});
      layouts.push({width, theme, palette: true, centered: true, independentRestore: true, persisted: true, tutor: true});
    }
    await page.setViewportSize({width: 1440, height: 1000});
    await page.evaluate(() => localStorage.clear()); await open();
    await page.locator('.sidebar-collapse').click(); await toggle.click();
    await page.emulateMedia({media: 'print'});
    assert(await page.locator('.lesson-toolbar-context').isVisible()); assert(await toggle.isHidden());
    assert.equal(await page.locator('.lesson-toolbar h1').evaluate(e => getComputedStyle(e).color), 'rgb(0, 0, 0)');
    assert.equal(await page.locator('.lesson-page').evaluate(e=>getComputedStyle(e,'::before').content),'none');
    await page.emulateMedia({media: 'screen'});
    await page.setViewportSize({width: 390, height: 1000});
    await toggle.click(); await page.setViewportSize({width: 1440, height: 1000});
    await page.emulateMedia({colorScheme: 'dark'});
    await page.evaluate(() => document.documentElement.dataset.theme = 'auto');
    const automaticPalette = await bar.evaluate(e => getComputedStyle(e).backgroundImage);
    await page.evaluate(() => document.documentElement.dataset.theme = 'dark');
    assert.equal(await bar.evaluate(e => getComputedStyle(e).backgroundImage), automaticPalette);
    await page.evaluate(() => document.documentElement.style.fontSize = '24px');
    assert(!await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1));
    const blocked = await browser.newContext();
    await blocked.addInitScript(() => Object.defineProperty(window, 'localStorage', {get() {throw new Error('blocked');}}));
    const fallback = await blocked.newPage(); fallback.on('pageerror', e => errors.push(e.message));
    await fallback.goto(file); await fallback.locator('.lesson-toolbar-toggle').click();
    assert.equal(await fallback.locator('.lesson-toolbar-toggle').getAttribute('aria-expanded'), 'false');
    await blocked.close();
    const staticContext = await browser.newContext({javaScriptEnabled: false});
    const staticPage = await staticContext.newPage(); await staticPage.goto(file);
    assert(await staticPage.locator('.lesson-toolbar h1').isVisible());
    assert.equal(await staticPage.locator('.lesson-toolbar-toggle:visible').count(), 0); await staticContext.close();
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(qa, 'results.json'), JSON.stringify({passed: true, layouts, printRestoration: true, systemTheme: true, enlargedText: true, blockedStorage: true, staticReading: true, errors}, null, 2));
    console.log('PASS: 10 theme/viewport layouts, immersion, independent restore, persistence, keyboard, Tutor, print, system theme and storage fallback.');
  } finally {await browser?.close();}
})().catch(e => {console.error(e); process.exitCode = 1;});
