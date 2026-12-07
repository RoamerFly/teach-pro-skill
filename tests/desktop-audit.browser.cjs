// Compare shared sources and a representative lesson at identical CSS viewport and theme.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const [baseline,updated,beforeCourse,afterCourse,dest]=process.argv.slice(2).map(p=>path.resolve(p));
async function main(){
 const browser=await chromium.launch({executablePath:process.env.TEACH_PRO_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  fs.mkdirSync(dest,{recursive:true}); const results={};
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  for(const [label,skill,course] of [['before',baseline,beforeCourse],['after',updated,afterCourse]]){
   const assets=path.join(skill,'assets');
   const files=fs.readdirSync(assets).filter(n=>/\.(js|css)$/.test(n));
   const sizes={css:0,js:0}, css={}; const bytes={};
   for(const name of files){
    const source=fs.readFileSync(path.join(assets,name),'utf8').replaceAll('\r\n','\n');
    bytes[name]=Buffer.byteLength(source);
    sizes[path.extname(name).slice(1)]+=bytes[name];
    if(name.endsWith('.css')) css[name]=await page.evaluate(text=>{
      const sheet=new CSSStyleSheet();sheet.replaceSync(text);
      const sels=new Set(),exact=new Set(),bounds=new Set();let repeated=0, duplicates=0, widthRules=0;
      function walk(rules,conditions){
       for(const rule of rules){
        if(rule.selectorText){
         const key=conditions.join('|')+' '+rule.selectorText;
         if(sels.has(key))repeated++;sels.add(key);
         const body=key+' '+rule.style.cssText;
         if(exact.has(body))duplicates++;exact.add(body);
        }else if(rule.cssRules){
         const c=rule.conditionText||rule.name||'';
         if(/width/i.test(c)){bounds.add(c);widthRules++;}
         walk(rule.cssRules,conditions.concat(c));
        }
       }
      }
      walk(sheet.cssRules,[]);return {bounds:[...bounds],widthRules,repeated,duplicates};
    },source);
   }
   results[label]={sizes,bytes,css};
   await page.goto(pathToFileURL(path.join(course,'lessons','0001-report.html')).href);
   const lab=page.locator('#doc-matrix-lab');
   await lab.evaluate(n=>n.scrollIntoView({block:'start',behavior:'instant'}));
   const hero=page.locator('.lesson-toolbar-toggle');if(await hero.getAttribute('aria-expanded')==='true')await hero.click();
   await lab.evaluate(n=>n.scrollIntoView({block:'start',behavior:'instant'}));
   await page.screenshot({path:path.join(dest,label+'-matrix.png')});
   if(label==='after'){
    const raw=lab.getByRole('button',{name:'编辑 A 的原始数组'});assert(await raw.isVisible());
    await lab.locator('[data-input=operation]').selectOption('transpose');
    const cell=lab.locator('.matrix-editor input').nth(1);
    await cell.fill('3');await lab.locator('[data-matrix-result] td[data-cell="1,0"]').focus();
    assert((await lab.locator('[data-output=substitution]').innerText()).includes('A[1,2] = 3'));
    await page.screenshot({path:path.join(dest,'after-matrix-edited.png')});
   }
   await page.goto(pathToFileURL(path.join(skill,'template-library/showcases/index.html')).href);
   await page.screenshot({path:path.join(dest,label+'-gallery.png'),fullPage:true});
  }
  fs.writeFileSync(path.join(dest,'engineering.json'),JSON.stringify(results,null,2));
  console.log(JSON.stringify(Object.fromEntries(Object.entries(results).map(([k,v])=>[k,v.sizes]))));
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
