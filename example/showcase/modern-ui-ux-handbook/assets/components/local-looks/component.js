TeachInteractive.register('local-looks',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>表面<select data-part=\"paint\"></select></label><label>轮廓<select data-part=\"shape\"><option>胶囊</option><option>圆角矩形</option><option>直角</option></select></label><label><input type=\"checkbox\" data-part=\"dim\">暗底</label><div class=\"sample-stage wide\" data-part=\"sample\"><button data-part=\"cover\">开始阅读</button></div><button data-part=\"copy\">复制当前组合</button>";reset.hidden=scene.hidden=false;out.textContent=''
  const kinds=['实心','浅填充','幽灵','虚线','链接式','凸起','渐变','玻璃','立体按键','全宽','紧凑','描边'];kinds.forEach(x=>q('paint').add(new Option(x,x)));q('paint').selectedIndex=6
let sentence=''
function draw(){const k=q('paint').selectedIndex,dim=q('dim').checked;q('sample').classList.toggle('dim',dim);q('cover').className='facet f'+(k+1);q('cover').style.borderRadius=['100px','10px','0'][q('shape').selectedIndex];q('shape').disabled=k===4;sentence='给“开始阅读”使用'+(dim?'暗':'亮')+'色背景上的'+(k===4?'':q('shape').value)+kinds[k]+'按钮，'+(k===2?'透明底配对比色细边框，':'')+'点击进入第一节，键盘聚焦时高亮外框。';say(sentence);q('copy').textContent='复制当前组合'}
for(const k of ['paint','shape','dim'])input(k,draw);click('cover',()=>say('已打开第一节（模拟）。外观改变，操作相同。'));click('copy',async()=>{try{await navigator.clipboard.writeText(sentence);q('copy').textContent='已复制'}catch{say(sentence)}});draw()

 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})