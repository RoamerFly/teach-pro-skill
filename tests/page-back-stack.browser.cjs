// Course-local Back consumes page visits; anchors and reloads do not become pages.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../example/agent-security'),qa=path.resolve(process.env.PAGE_BACK_QA_DIR||'../competition-work/page-back-browser');
const first='lessons/0001-llm-to-agent-api-call.html',second='lessons/0002-react-reasoning-loop.html',supplement='lessons/0002-s01-injection-without-thought.html';
const server=http.createServer((req,res)=>{
  const relative=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname).slice(1)||'index.html',file=path.resolve(root,relative);
  if(!file.startsWith(root+path.sep)||!['.html','.css','.js','.svg','.json'].includes(path.extname(file))||!fs.existsSync(file)){res.writeHead(404,{'Content-Type':'application/json'});res.end('{}');return;}
  res.setHeader('Content-Type',({'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.json':'application/json'})[path.extname(file)]+'; charset=utf-8');res.end(fs.readFileSync(file));
});
(async()=>{let browser;const errors=[],remote=[],checks=[];try{
  fs.mkdirSync(qa,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));
  browser=await chromium.launch({headless:true,executablePath:process.env.TEACH_PRO_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  for(const protocol of ['file','http']){
    const base=protocol==='file'?pathToFileURL(root+path.sep).href:`http://127.0.0.1:${server.address().port}/`;
    const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
    await context.route('**/*',r=>{const u=new URL(r.request().url());if(/^https?:$/.test(u.protocol)&&u.hostname!=='127.0.0.1'){remote.push(u.href);return r.abort();}return r.continue();});
    const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
    const ready=async()=>{await page.waitForSelector('.sidebar-back');};
    const stack=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem(Object.keys(sessionStorage).find(k=>k.startsWith('course-page-stack:')))));
    const at=async file=>{await page.waitForURL(u=>u.pathname.endsWith('/'+file));await ready();};
    const clickLesson=async file=>{await page.locator(`.course-list a[href$="${file.split('/').pop()}"]`).click();await at(file);};
    const back=async file=>{await page.locator('.sidebar-back').click();await at(file);};
    const hiddenRail=()=>page.evaluate(()=>{const rail=document.querySelector('.sidebar'),r=rail.getBoundingClientRect(),s=getComputedStyle(rail),main=document.querySelector('main').getBoundingClientRect(),b=document.querySelector('.sidebar-collapse').getBoundingClientRect();return r.width===0&&r.height===0&&main.left<1&&s.backgroundImage==='none'&&s.backgroundColor==='rgba(0, 0, 0, 0)'&&parseFloat(s.borderRightWidth)===0&&b.left>=3&&b.right<=innerWidth;});
    const hiddenToolbar=()=>page.locator('.lesson-toolbar').evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e),b=e.querySelector('.lesson-toolbar-toggle').getBoundingClientRect();return r.height===0&&s.backgroundImage==='none'&&s.backgroundColor==='rgba(0, 0, 0, 0)'&&s.boxShadow==='none'&&b.width>0&&b.height>0;});
    await page.goto(protocol==='http'?base:base+'index.html');await ready();assert(await page.locator('.sidebar-back').isDisabled());
    assert((await page.locator('.sidebar-back').getAttribute('aria-label')).includes('上一页'));
    assert.equal(await page.locator('.sidebar-home').count(),1);assert.equal(await page.locator('.sidebar-home').getAttribute('aria-current'),'page');
    const actionStyles=[];
    for(const visual of ['studio','systems','reading','field'])for(const theme of ['light','dark']){
      await page.evaluate(([v,t])=>{document.documentElement.dataset.visualTheme=v;document.documentElement.dataset.theme=t;},[visual,theme]);
      const style=await page.evaluate(()=>{
        const back=document.querySelector('.sidebar-back'),home=document.querySelector('.sidebar-home'),settings=document.querySelector('.sidebar-settings'),row=home.parentElement.getBoundingClientRect(),b=back.getBoundingClientRect(),h=home.getBoundingClientRect(),s=settings.getBoundingClientRect();
        const c=document.createElement('canvas').getContext('2d');const lum=color=>{c.clearRect(0,0,1,1);c.fillStyle=color;c.fillRect(0,0,1,1);return [...c.getImageData(0,0,1,1).data].slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);};
        return {oppositeEdges:Math.abs(b.left-row.left)<1&&Math.abs(s.right-row.right)<1&&s.left>h.right,sameSize:Math.abs(b.top-h.top)<1&&Math.abs(s.top-h.top)<1&&b.width===h.width&&b.height===h.height&&h.width===s.width&&h.height===s.height,
          borders:[back,home,settings].map(el=>{const s=getComputedStyle(el),a=lum(s.borderTopColor),bg=lum(s.backgroundColor);return {width:parseFloat(s.borderTopWidth),opacity:s.opacity,contrast:(Math.max(a,bg)+.05)/(Math.min(a,bg)+.05)};})};
      });assert(style.oppositeEdges&&style.sameSize,JSON.stringify(style));assert(style.borders.every(b=>b.width===1&&b.opacity==='1'&&b.contrast>=3),JSON.stringify({visual,theme,...style}));actionStyles.push({visual,theme,...style});
      if(visual==='systems')await page.locator('.sidebar').screenshot({path:path.join(qa,`${protocol}-sidebar-${theme}.png`)});
    }
    await page.evaluate(()=>{document.documentElement.dataset.visualTheme='systems';document.documentElement.dataset.theme='light';});
    await clickLesson(first);assert.equal((await stack()).entries.length,2);
    assert.equal(await page.locator('.sidebar-home').getAttribute('aria-current'),null);
    const anchor=page.locator('[data-toc] a[href^="#"]:not([href="#lesson-tutor"])').first();await anchor.click();
    assert.equal((await stack()).entries.length,2);await page.reload();await ready();assert.equal((await stack()).entries.length,2);
    await page.evaluate(()=>scrollTo({top:750,behavior:'instant'}));
    await clickLesson(second);assert.equal((await stack()).entries.length,3);
    await page.evaluate(()=>scrollTo({top:650,behavior:'instant'}));
    await page.locator('.course-settings-nav a').click();await at('settings.html');assert.equal((await stack()).entries.length,4);
    await back(second);assert.equal((await stack()).cursor,2);await page.waitForFunction(()=>Math.abs(scrollY-650)<6);
    await back(first);assert.equal((await stack()).cursor,1);await page.waitForFunction(()=>Math.abs(scrollY-750)<6);
    await back('index.html');assert.equal((await stack()).cursor,0);assert(await page.locator('.sidebar-back').isDisabled());
    await clickLesson(first);await page.locator('.course-settings-nav a').click();await at('settings.html');
    await page.locator('.sidebar-back').click();await at(first);assert.equal((await stack()).cursor,1);
    await back('index.html');assert(await page.locator('.sidebar-back').isDisabled());
    await clickLesson(first);await clickLesson(second);await back(first);await clickLesson(supplement);
    const branch=await stack();assert.equal(branch.entries.length,3);assert(!branch.entries.some(e=>e.href.endsWith(second)));
    await back(first);await back('index.html');
    await clickLesson(first);await clickLesson(second);await page.goBack();await at(first);assert.equal((await stack()).cursor,1);
    await page.goForward();await at(second);assert.equal((await stack()).cursor,2);await page.reload();await ready();assert.equal((await stack()).entries.length,3);
    for(const width of [2560,1440,1024]){
      await page.setViewportSize({width,height:900});await page.evaluate(()=>scrollTo({top:1200,behavior:'instant'}));
      const geometry=await page.evaluate(()=>{const s=document.querySelector('.sidebar').getBoundingClientRect(),b=document.querySelector('.sidebar-collapse').getBoundingClientRect(),r=document.querySelector('.sidebar-back').getBoundingClientRect(),list=document.querySelector('.sidebar-scroll').getBoundingClientRect();return {inside:b.left>=s.left+3&&b.right<=s.right-3,directoryClear:b.left>=list.right+2,middle:Math.abs(b.y+b.height/2-innerHeight/2),backTop:r.top,hit:[.1,.5,.9].every(x=>document.elementFromPoint(b.x+b.width*x,b.y+b.height/2)?.closest('.sidebar-collapse')!==null)};});
      assert(geometry.inside&&geometry.directoryClear&&geometry.middle<2&&geometry.hit&&geometry.backTop<40,JSON.stringify(geometry));
      await page.locator('.sidebar-collapse').click();assert.equal(await page.locator('.sidebar-collapse').getAttribute('aria-expanded'),'false');assert(await page.locator('.sidebar-back').isVisible());assert(await page.locator('.sidebar-home').isVisible());
      const collapsed=await page.locator('.sidebar-collapse').boundingBox();assert(Math.abs(collapsed.y+collapsed.height/2-450)<2&&await hiddenRail());await page.locator('.sidebar-collapse').click();
    }
    await page.setViewportSize({width:1440,height:900});await page.evaluate(()=>scrollTo(0,0));
    await page.evaluate(()=>document.documentElement.style.fontSize='24px');
    assert(await page.locator('.sidebar-collapse').evaluate(b=>{const r=b.getBoundingClientRect(),s=document.querySelector('.sidebar').getBoundingClientRect(),list=document.querySelector('.sidebar-scroll').getBoundingClientRect();return r.left>=list.right+2&&r.right<=s.right-3;}));
    await page.evaluate(()=>document.documentElement.style.fontSize='');
    await page.screenshot({path:path.join(qa,`${protocol}-expanded.png`)});
    await page.locator('.sidebar-collapse').click();await page.locator('.lesson-toolbar-toggle').click();
    await page.waitForFunction(()=>document.querySelector('.page-shell').classList.contains('is-immersive'));
    assert(await page.locator('.sidebar-back').isVisible());assert(await page.locator('.sidebar-home').isVisible());const edge=await page.locator('.sidebar-collapse').boundingBox();assert(edge.x>=0&&Math.abs(edge.y+edge.height/2-450)<2);
    await page.screenshot({path:path.join(qa,`${protocol}-immersive.png`)});await page.locator('.sidebar-collapse').click();await page.locator('.lesson-toolbar-toggle').click();
    for(const width of [390,320]){
      await page.setViewportSize({width,height:844});await page.locator('.nav-toggle').click();
      assert(await page.locator('.sidebar-back').isVisible());assert(await page.locator('.sidebar-home').isVisible());assert(await page.locator('.sidebar-collapse').isHidden());
      assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1));await page.locator('.sidebar-close').click();
    }
    await page.setViewportSize({width:1440,height:900});
    await page.locator('.sidebar-back').focus();await page.keyboard.press('Tab');assert(await page.locator('.sidebar-home').evaluate(el=>el===document.activeElement));
    await page.keyboard.press('Enter');await at('index.html');await back(second);
    for(const file of ['practice/entry-assessment.html','reference/resource-learning-center.html','settings.html']){
      await page.goto(base+file);await ready();assert.equal(await page.locator('.sidebar-home').getAttribute('href'),base+'index.html');
      await page.locator('.sidebar-home').click();await at('index.html');await back(file);
    }
    // A collapsed sidebar is the same floating control state on every page, even without Tutor.
    await page.goto(base+'index.html');await clickLesson(first);await page.locator('.sidebar-collapse').click();assert(await hiddenRail());
    await back('index.html');assert(await hiddenRail());await page.goBack();await at(first);assert(await hiddenRail());
    await page.goForward();await at('index.html');assert(await hiddenRail());
    await page.goto(base+'settings.html');await ready();assert(await hiddenRail());await page.reload();await ready();assert(await hiddenRail());
    await page.evaluate(()=>{localStorage.setItem('course-sidebar-collapsed:'+document.body.dataset.courseKey,'0');window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));});
    assert.equal(await page.locator('.sidebar-collapse').getAttribute('aria-expanded'),'true');
    await page.evaluate(()=>{localStorage.setItem('course-sidebar-collapsed:'+document.body.dataset.courseKey,'1');window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));});assert(await hiddenRail());
    await page.locator('.sidebar-collapse').click();
    await page.goto(base+first);await ready();await page.locator('.lesson-toolbar-toggle').click();assert(await hiddenToolbar());
    await clickLesson(second);assert(await hiddenToolbar());await back(first);assert(await hiddenToolbar());
    await page.evaluate(()=>{localStorage.setItem('course-toolbar-collapsed:'+document.body.dataset.courseKey,'0');window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));});
    assert.equal(await page.locator('.lesson-toolbar-toggle').getAttribute('aria-expanded'),'true');
    await page.evaluate(()=>{localStorage.setItem('course-toolbar-collapsed:'+document.body.dataset.courseKey,'1');window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));});assert(await hiddenToolbar());await page.locator('.lesson-toolbar-toggle').click();
    const isolated=await context.newPage();isolated.on('pageerror',e=>errors.push(e.message));await isolated.goto(base+first);await isolated.waitForSelector('.sidebar-back');
    await isolated.locator('.sidebar-back').click();await isolated.waitForURL(base+'index.html');assert(await isolated.locator('.sidebar-back').isDisabled());
    await isolated.evaluate(()=>{const key=Object.keys(sessionStorage).find(k=>k.startsWith('course-page-stack:'));sessionStorage.setItem(key,JSON.stringify({entries:[{id:'outside',href:'https://example.com/index.html',title:'outside'},{id:'query',href:location.href.replace('index.html','settings.html?lesson=../../x'),title:'invalid'}],cursor:1}));});
    await isolated.reload();assert(await isolated.locator('.sidebar-back').isDisabled());
    const blocked=await browser.newContext({viewport:{width:1440,height:900}});await blocked.addInitScript(()=>Object.defineProperty(window,'sessionStorage',{get(){throw Error('blocked');}}));
    const fallback=await blocked.newPage();fallback.on('pageerror',e=>errors.push(e.message));await fallback.goto(base+first);await fallback.locator('.sidebar-back').click();await fallback.waitForURL(base+'index.html');assert(await fallback.locator('.sidebar-back').isDisabled());await blocked.close();
    checks.push({protocol,backgroundFreeSidebarAcrossPages:true,backgroundFreeToolbarAcrossLessons:true,backForwardAndCachedPreferences:true,homeLink:true,homeKeyboard:true,homeFromNestedPages:true,homePreservesBack:true,actionStyles,stackBack:true,reloadAndAnchors:true,scrollRestore:true,branch:true,nativeBackForward:true,edgePosition:true,immersive:true,mobile:true,standaloneFallback:true,invalidHistory:true,blockedStorage:true});
    await context.close();
  }
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);fs.writeFileSync(path.join(qa,'results.json'),JSON.stringify({passed:true,checks,errors,remote},null,2));
  console.log('PASS: file/HTTP page stacks, consecutive Back, anchors/reload, branch, native back/forward, scroll, centered edge handle, immersion, mobile and fallback.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1});
