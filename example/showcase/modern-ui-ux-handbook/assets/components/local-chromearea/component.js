TeachInteractive.register('local-chromearea',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<button data-part=\"mark\">标出拖动区</button><button data-part=\"move\">右移</button><div class=\"desk\"><div class=\"pane\" data-part=\"win\"><div class=\"rail\"><b data-part=\"grip\">工作台</b><button data-part=\"find\">搜索</button><button data-part=\"max\">最大化</button></div><p data-part=\"inside\">草稿 · 07</p></div></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let g=q('grip'),w=q('win'),x=0,full=false;function show(v){x=Math.max(0,Math.min(v,w.parentElement.clientWidth*.25));w.style.left=full?'0':'min(25%,'+x+'px)';w.style.width=full?'100%':'75%';w.style.minHeight=full?'173px':'0';q('max').textContent=full?'还原':'最大化';say(full?'最大化':'窗口左边距 '+Math.round(x)+' px')}click('mark',()=>g.classList.toggle('softsel'));click('find',()=>{q('inside').textContent='查找项目…';say('搜索按钮独立响应')});click('move',()=>show(x+30));g.onpointerdown=e=>{if(full)return;let start=e.clientX-x;g.setPointerCapture(e.pointerId);g.onpointermove=t=>{if(g.hasPointerCapture(t.pointerId))show(t.clientX-start)}};g.ondblclick=q('max').onclick=()=>{full=!full;show(x)};show(0)
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})