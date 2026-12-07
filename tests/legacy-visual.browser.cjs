const path=require('node:path'), fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
async function main(){
  const [work,dest]=process.argv.slice(2).map(p=>path.resolve(p));
  const browser=await chromium.launch({executablePath:process.env.TEACH_PRO_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  try{
    const page=await browser.newPage({reducedMotion:"reduce"});
    for(const version of ['baseline','current']){
      await page.goto(pathToFileURL(path.join(work,version,'report/lessons/0001-report.html')).href);
      const lab=page.locator('[data-interactive=matrix]').first();
      for(const width of [1280,800]){
        await page.setViewportSize({width,height:900});
        for(const theme of ['light','dark']){
          await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
          const table=lab.locator('.lab-matrix-wrap').first();
          await table.locator('td').first().focus();
          if(version==='current') assert(await table.locator('th[scope=col]').count()>0);
          await table.evaluate(el=>el.scrollIntoView({block:'center'}));
          await page.waitForTimeout(360);
          await table.screenshot({animations:'disabled',path:path.join(dest,'matrix-'+version+'-'+width+'-'+theme+'.png')});
        }
      }
    }
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
