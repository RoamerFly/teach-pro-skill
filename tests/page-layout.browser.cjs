// Verify centered regions on actual generated pages and matching content/TOC numbers.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const {execFileSync}=require('node:child_process'), {pathToFileURL}=require('node:url'), {chromium}=require('playwright');
const repo=path.resolve(__dirname,'..'), qa=path.resolve(process.env.PAGE_LAYOUT_QA_DIR||'../competition-work/page-layout-browser');
const course=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'teach-page-layout-')),'course');
(async()=>{let browser;const errors=[],layouts=[];try{
  fs.mkdirSync(qa,{recursive:true});
  execFileSync(process.env.TEACH_PRO_PYTHON||'python',['-X','utf8','-B','teach-pro/scripts/build_interface_course.py',course],{cwd:repo,windowsHide:true});
  browser=await chromium.launch({headless:true,executablePath:process.env.TEACH_PRO_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  const page=await browser.newPage({reducedMotion:'reduce'});page.on('pageerror',e=>errors.push(e.message));
  for(const file of ['index.html','practice/entry-assessment.html','lessons/0001-actions-states-and-feedback.html']){
    for(const width of [2560,1440,1024,390,320]) for(const theme of ['light','dark']){
      await page.setViewportSize({width,height:1100});await page.goto(pathToFileURL(path.join(course,file)).href);await page.waitForSelector('.toc-number');
      await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
      assert.equal(await page.locator('main > .lesson-meta, main > .lesson-details, .course-hero .progress-panel, .lesson-toolbar .lesson-kind-label, .course-hero .hero-facts').count(),0);
      const result=await page.evaluate(()=>{
        const main=document.querySelector('main'),m=main.getBoundingClientRect();
        const regions=[...main.children].filter(e=>e.matches('header:not(.lesson-toolbar),section,article,aside,nav,.lesson-details,.content-panel-entry,.learning-input-section')&&!e.hidden&&getComputedStyle(e).display!=='none').map(e=>{const r=e.getBoundingClientRect();return {tag:e.tagName,id:e.id,center:Math.abs(r.x+r.width/2-m.x-m.width/2),width:r.width};});
        const numbers=[...document.querySelectorAll('[data-toc] a')].filter(a=>a.hash!=='#lesson-tutor').map(a=>{const target=document.getElementById(decodeURIComponent(a.hash.slice(1))),h=target?.matches('h2,h3,h4')?target:target?.querySelector('h2,h3,h4');return {id:target?.id,nav:a.querySelector('.toc-number')?.textContent,heading:h?.querySelector(':scope > .content-heading-number')?.textContent,count:h?.querySelectorAll(':scope > .content-heading-number').length};});
        let readingFrame=null;
        if(main.classList.contains('lesson-page')){
          const s=getComputedStyle(main,'::before'),w=parseFloat(s.width),left=m.left+parseFloat(s.left)-w/2;
          const body=main.querySelector('.lesson-body').getBoundingClientRect(),first=main.querySelector('#orientation').getBoundingClientRect(),last=main.querySelector('.lesson-pager').getBoundingClientRect();
          readingFrame={leftGutter:body.left-left,rightGutter:left+w-body.right,topInset:first.top-m.top-parseFloat(s.top),bottomInset:m.bottom-parseFloat(s.bottom)-last.bottom,border:parseFloat(s.borderTopWidth),background:s.backgroundColor,pointerEvents:s.pointerEvents};
        }
        return {regions,numbers,readingFrame,overflow:document.documentElement.scrollWidth>innerWidth+1};
      });
      assert(result.regions.length>=3);assert(result.regions.every(r=>r.center<2),JSON.stringify({file,width,theme,regions:result.regions}));
      assert(result.numbers.length>=1);assert(result.numbers.every(n=>n.nav===n.heading&&n.count===1),JSON.stringify(result.numbers));assert(!result.overflow);
      if(result.readingFrame){const f=result.readingFrame;assert(f.leftGutter>=4&&f.rightGutter>=4&&f.topInset>=0&&f.bottomInset>=0&&f.border===1&&f.pointerEvents==='none',JSON.stringify({width,theme,frame:f}));}
      if(width===1440)await page.screenshot({path:path.join(qa,`${path.basename(file,'.html')}-${theme}.png`)});
      layouts.push({file,width,theme,regionsCentered:true,matchingNumbers:true,readingFrame:result.readingFrame,overflow:false});
    }
  }
  await page.setViewportSize({width:1440,height:1100});
  await page.evaluate(()=>{
    const main=document.querySelector('main'), panel=document.createElement('div');panel.className='content-panel-entry';panel.id='centering-fixture';panel.textContent='独立扩展入口';main.append(panel);
    const linear=document.createElement('section');linear.className='reading-linear';linear.id='linear-fixture';linear.textContent='较窄的连续阅读内容';main.querySelector('.lesson-body').append(linear);
  });
  assert(await page.locator('#centering-fixture').evaluate(e=>{const r=e.getBoundingClientRect(),m=e.closest('main').getBoundingClientRect();return Math.abs(r.x+r.width/2-m.x-m.width/2)<2;}));
  assert(await page.locator('#linear-fixture').evaluate(e=>{const r=e.getBoundingClientRect(),m=e.closest('.lesson-body').getBoundingClientRect();return Math.abs(r.x+r.width/2-m.x-m.width/2)<2;}));
  // Reference pages use the same centered contract, independently of Tutor mounting.
  await page.goto(pathToFileURL(path.join(course,'practice/entry-assessment.html')).href);
  await page.evaluate(()=>{const m=document.querySelector('main');m.className='content reference-page';const a=document.createElement('article');a.className='reference-body';a.textContent='图文参考资料';m.append(a);});
  assert(await page.locator('.reference-page > .reference-body').evaluate(e=>{const r=e.getBoundingClientRect(),m=e.closest('main').getBoundingClientRect();return Math.abs(r.x+r.width/2-m.x-m.width/2)<2;}));
  await page.goto(pathToFileURL(path.join(course,'lessons/0001-actions-states-and-feedback.html')).href);
  const palettes=[];
  for(const visual of ['studio','systems','reading','field'])for(const theme of ['light','dark']){
    await page.evaluate(([v,t])=>{document.documentElement.dataset.visualTheme=v;document.documentElement.dataset.theme=t;},[visual,theme]);
    const colors=await page.evaluate(()=>{
      const bar=document.querySelector('.lesson-toolbar'),s=getComputedStyle(bar),root=getComputedStyle(document.documentElement),c=document.createElement('canvas').getContext('2d');
      const rgb=color=>{c.clearRect(0,0,1,1);c.fillStyle=color;c.fillRect(0,0,1,1);return [...c.getImageData(0,0,1,1).data].slice(0,3);};
      const lum=color=>rgb(color).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
      const fg=lum(getComputedStyle(bar.querySelector('.lead')).color),stops=['--toolbar-start','--toolbar-end'].map(p=>lum(root.getPropertyValue(p)));
      const surfaces=['--sidebar-start','--sidebar-end','--toolbar-start','--toolbar-end','--bg'].map(p=>lum(root.getPropertyValue(p)));
      const light=document.documentElement.dataset.theme==='light';
      const base=rgb(root.getPropertyValue('--bg')),nav=rgb(root.getPropertyValue('--sidebar-start')),top=rgb(root.getPropertyValue('--toolbar-start'));
      const a=nav.map((v,i)=>v-base[i]),b=top.map((v,i)=>v-base[i]);
      const direction=a.reduce((sum,v,i)=>sum+v*b[i],0)/(Math.hypot(...a)*Math.hypot(...b));
      const depthOrder=light?surfaces[4]>surfaces[2]&&surfaces[2]>surfaces[0]:surfaces[4]<surfaces[2]&&surfaces[2]<surfaces[0];
      const link=document.querySelector('.sidebar [data-toc] a');link.classList.add('is-active');
      const navContrast=['.toc-text','.toc-number'].map(sel=>{
        const el=link.querySelector(sel);let parent=el,bg='';
        while(parent){bg=getComputedStyle(parent).backgroundColor;if(bg!=='transparent'&&bg!=='rgba(0, 0, 0, 0)')break;parent=parent.parentElement;}
        const a=lum(getComputedStyle(el).color),b=lum(bg);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
      });
      return {distinct:s.backgroundImage!==getComputedStyle(document.querySelector('.sidebar')).backgroundImage&&String(rgb(root.getPropertyValue('--toolbar-start')))!==String(rgb(root.getPropertyValue('--bg'))),contrast:Math.min(...stops.map(bg=>(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05))),surfaces,sameAppearance:surfaces.every(l=>light?l>.6:l<.12),sameFamily:direction>.97,depthOrder,selectedNavContrast:Math.min(...navContrast)};
    });assert(colors.distinct);assert(colors.contrast>=4.5,JSON.stringify({visual,theme,...colors}));assert(colors.sameAppearance&&colors.sameFamily&&colors.depthOrder,JSON.stringify({visual,theme,...colors}));assert(colors.selectedNavContrast>=4.5,JSON.stringify({visual,theme,...colors}));palettes.push({visual,theme,...colors});
  }
  const original=fs.readFileSync(path.join(course,'lessons/0001-actions-states-and-feedback.html'),'utf8');
  const legacy=original.replace('<div class="lesson-toolbar-context">','<div class="lesson-toolbar-context"><span class="eyebrow">0001 · 阶段一</span><div class="hero-facts">逐课推进</div>')
    .replace('</header>','</header><dl class="lesson-meta"><dt>预计时间</dt><dd>45分钟</dd></dl><div class="lesson-details">已生成，待验证</div>');
  const legacyFile=path.join(course,'lessons/0001-legacy-notes.html');fs.writeFileSync(legacyFile,legacy);
  await page.goto(pathToFileURL(legacyFile).href);await page.waitForSelector('.lesson-toolbar-toggle');
  assert.equal(await page.locator('.lesson-toolbar .eyebrow, .lesson-toolbar .hero-facts, main > .lesson-meta, main > .lesson-details, .lesson-kind-label').count(),0);
  assert(await page.locator('.lesson-body').isVisible());assert(await page.locator('[data-save-key]').count()>0);
  await page.locator('.tutor-open').click();assert(await page.locator('#tutor-dialog').evaluate(d=>d.open));await page.keyboard.press('Escape');
  assert.deepEqual(errors,[]);fs.writeFileSync(path.join(qa,'results.json'),JSON.stringify({passed:true,layouts,directPanel:true,narrowReading:true,referenceRegion:true,legacyNotesRetired:true,palettes,errors},null,2));
  console.log('PASS: 30 generated page layouts; centered home, entry and lesson regions; matching heading numbers; extension and reference regions.');
}finally{await browser?.close();}})().catch(e=>{console.error(e);process.exitCode=1});
