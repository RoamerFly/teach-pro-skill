// Re-render the composite cover whenever its embedded course screenshot changes.
// Uses the project's browser tooling; no image generation or model requests.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const repo=path.resolve(__dirname,'..'),showcase=path.join(repo,'example/showcase');
const version=fs.readFileSync(path.join(repo,'teach-pro/VERSION.md'),'utf8').match(/^- Version: (.+)$/m)[1].trim();
const digest=name=>{const raw=fs.readFileSync(path.join(showcase,name));return crypto.createHash('sha256').update(name.endsWith('.html')?raw.toString('utf8').replace(/\r\n/g,'\n'):raw).digest('hex');};
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.TEACH_PRO_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:810},deviceScaleFactor:2});
    await page.goto(pathToFileURL(path.join(showcase,'cover.html')).href);
    await page.locator('.screen img').evaluate(e=>e.decode());await page.evaluate(()=>document.fonts.ready);
    const info=await page.locator('.screen img').evaluate(e=>({src:e.getAttribute('src'),width:e.naturalWidth,height:e.naturalHeight}));
    if(info.src!=='assets/course-preview.png'||info.width!==1600)throw Error('Cover must embed the current course screenshot');
    const output='assets/cover-'+version+'.jpg';
    const jpeg=await page.locator('.cover').screenshot({type:'jpeg',quality:92,animations:'disabled'});
    for(const name of ['assets/cover.jpg',output])fs.writeFileSync(path.join(showcase,name),jpeg);
    const record={version,source:'cover.html',source_sha256:digest('cover.html'),embedded_image:info.src,embedded_image_sha256:digest(info.src),output,output_sha256:digest(output),legacy_output:'assets/cover.jpg',legacy_output_sha256:digest('assets/cover.jpg'),viewport:{width:1440,height:810},deviceScaleFactor:2};
    fs.writeFileSync(path.join(showcase,'assets/cover-source.json'),JSON.stringify(record,null,2)+'\n');
    console.log(JSON.stringify(record));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
