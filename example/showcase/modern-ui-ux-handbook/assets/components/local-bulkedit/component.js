TeachInteractive.register('local-bulkedit',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<select data-part=\"strategy\" aria-label=\"编辑策略\"><option>保持原值</option><option>追加精选</option><option>替换为精选</option><option>清空标签</option></select><div class=\"wide\" data-part=\"preview\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function draw(){let i=q('strategy').selectedIndex;q('preview').innerText=['春天','旅行'].map(x=>x+' → '+[x,x+'、精选','精选','空'][i]).join('\n');say(q('strategy').value+' · 将改动 '+(i?2:0)+' 张')}input('strategy',draw);draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})