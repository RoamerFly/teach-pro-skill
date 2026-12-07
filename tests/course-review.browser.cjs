// Capture the lesson actually read by the reviewer, with or without JavaScript.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [group,dest]=process.argv.slice(2).map(p=>path.resolve(p));
async function run(){
  fs.mkdirSync(dest,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.TEACH_PRO_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'}), errors=[], rows=[];
    page.on('pageerror',e=>errors.push(e.message));
    for(const name of fs.readdirSync(group)){
      const course=path.join(group,name,'course'), lessons=path.join(course,'lessons');
      if(!fs.existsSync(lessons))continue;
      for(const file of fs.readdirSync(lessons).filter(f=>f.endsWith('.html'))){
        const url=pathToFileURL(path.join(lessons,file)).href;
        await page.goto(url);
        const body=page.locator('.lesson-body').first(), target=body.locator('[data-interactive], figure, blockquote, table').first();
        await page.evaluate(()=>document.documentElement.dataset.theme='light');
        const text=await body.innerText(); assert(text.length>100,file);
        fs.writeFileSync(path.join(dest,name+'-'+file+'.txt'),text);
        if(await target.count())await target.evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}));
        await page.screenshot({path:path.join(dest,name+'-'+file+'.png')});
        const roots=await body.locator('[data-interactive]').evaluateAll(nodes=>nodes.map(n=>({id:n.id,type:n.dataset.interactive,mounted:n.classList.contains('is-interactive')})));
        const staticPage=await browser.newPage({javaScriptEnabled:false});
        await staticPage.goto(url);
        const staticLength=(await staticPage.locator('.lesson-body').innerText()).length;
        await staticPage.close();
        assert(staticLength>100);
        const missing=await page.locator('img').evaluateAll(ns=>ns.filter(n=>!n.complete||!n.naturalWidth).map(n=>n.getAttribute('src')));
        assert.deepEqual(missing,[]);
        rows.push({name,file,title:await page.title(),headings:await body.locator('h2,h3').allTextContents(),
          characters:text.length,staticCharacters:staticLength,roots});
      }
    }
    assert(rows.length);assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(dest,'review.json'),JSON.stringify(rows,null,2));
    console.log('Opened', rows.length, 'lesson pages and their no-JS counterparts');
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});

