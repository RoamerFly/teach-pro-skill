// Static compiler oracle versus the live DOM. No provider, network or test data in the runtime.
const fs=require('node:fs'), path=require('node:path'), os=require('node:os'), assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../teach-pro'), temp=fs.mkdtempSync(path.join(os.tmpdir(),'teach-scene-parity-'));
const python=process.env.TEACH_PRO_PYTHON||'python';
const compile=`
import json,sys
from pathlib import Path
from scene_v2 import compile_scene
source = Path(sys.argv[1])
out = Path(sys.argv[2])
assets = (source / 'assets').as_uri()
items = []
for file in sorted((source/'template-library/showcases').glob('*.json')):
    scene=json.loads(file.read_text('utf8'))
    if scene['version']!=2: continue
    for key,cfg in scene['inputs'].items():
        if cfg['kind']=='range': vals=[cfg['min'],cfg['initial'],cfg['max']]
        elif cfg['kind']=='toggle': vals=[0,1]
        else: vals=[x['value'] for x in cfg['options']]
        for n in dict.fromkeys(vals):
            state=dict(scene,inputs={**scene['inputs'],key:{**cfg,'initial':n}})
            items.append(dict(name=file.stem,key=key,value=n,markup=compile_scene('oracle',state)))
error=dict(version=2,goal='边界',fallback='初始宽度为一',inputs={'x':dict(kind='range',label='横坐标',min=0,max=2,step=1,initial=0)},derived={'w':['/',1,['-',1,'x']]},feedback='宽 {w}',views=[dict(label='长度',size=[100,30],shapes=[dict(shape='rect',x=0,y=0,width='w',height=20)])])
(out/'edge.html').write_text('<meta charset="utf-8">'+compile_scene('first',error)+compile_scene('second',error)+f'<script src="{assets}/interactive.js"></script><script src="{assets}/learning-view.js"></script>','utf8')
(out/'states.json').write_text(json.dumps(items),'utf8')
`;
async function main(){
  execFileSync(python,['-X','utf8','-c',compile,root,temp],{cwd:path.join(root,'scripts'),windowsHide:true});
  const browser=await chromium.launch({executablePath:process.env.TEACH_PRO_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  try{
    const page=await browser.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const items=JSON.parse(fs.readFileSync(path.join(temp,'states.json')));
    for(const sample of items){
      await page.goto(pathToFileURL(path.join(root,'template-library/showcases',sample.name+'.html')).href);
      const match=await page.evaluate(({value,key,markup})=>{
        const root=document.querySelector('[data-model]'), el=document.getElementById(root.id+'-field-'+key);
        if(el.type==='checkbox') el.checked=Boolean(value); else el.value=String(value);
        el.dispatchEvent(new Event('input',{bubbles:true}));
        const expected=new DOMParser().parseFromString(markup,'text/html');
        const state=node=>{
          const live=node.querySelector('[data-scene-frame=live]');
          return {descriptions:[...live.querySelectorAll("svg desc")].map(n=>n.textContent),reading:live.querySelector('[data-template]').textContent,
            drawing:[...live.querySelectorAll('[data-draw]')].map(shape=>[shape.textContent,...[...shape.attributes].filter(a=>a.name!=='data-draw').map(a=>[a.name,a.value])])};
        };
        return [state(document),state(expected)];
      },sample);
      assert.deepEqual(...match,sample.name+' '+sample.value);
    }
    await page.goto(pathToFileURL(path.join(temp,'edge.html')).href);
    const a=page.locator('#view-first'), b=page.locator('#view-second');
    for(const [key,message] of [['ArrowRight','有限'],['ArrowRight','负尺寸']]){
      await a.locator('input[type=range]').focus();await page.keyboard.press(key);
      assert((await a.locator('[data-interactive-error]').innerText()).includes(message));
      assert(await a.locator('[data-scene-frame=live]').isHidden());
      assert(await b.locator('[data-scene-frame=live]').isVisible());
    }
    await a.getByRole('button',{name:'复位'}).click();assert(await a.locator('[data-scene-frame=live]').isVisible());
    assert.deepEqual(errors,[]);console.log('PASS',items.length,'compiler/browser pairs; division by zero, negative size, instance isolation, reset');
  }finally{await browser.close();fs.rmSync(temp,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});

