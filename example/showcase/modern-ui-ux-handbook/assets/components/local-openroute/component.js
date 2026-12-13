TeachInteractive.register('local-openroute',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label><input data-part=\"installed\" type=\"checkbox\" checked>已关联</label><button data-part=\"one\">打开海报</button><button data-part=\"two\">打开分镜</button><div class=\"pad\" data-part=\"dest\">桌面端尚未启动</div><button data-part=\"web\" hidden>网页版打开</button>";reset.hidden=scene.hidden=false;out.textContent=''
  let active=false,item='';function openItem(n){item=n;let ok=q('installed').checked;q('web').hidden=ok;q('dest').textContent=ok?'桌面窗口 1 · '+n:'等待选择 · '+n;say(!ok?'无关联，提供网页入口':active?'复用已有窗口':'冷启动 → '+n);if(ok)active=true}click('one',()=>openItem('海报'));click('two',()=>openItem('分镜'));click('web',()=>{q('dest').textContent='网页版 · '+item;q('web').hidden=true;say('已保留目标')})
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})