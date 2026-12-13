TeachInteractive.register('local-keymap',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"pad\">收藏已占用 Ctrl K</div><select data-part=\"keys\" aria-label=\"批注键\"><option>Ctrl K</option><option>Ctrl J → Ctrl M</option><option>Ctrl M</option></select><select data-part=\"scope\" aria-label=\"生效范围\"><option>仅画布</option><option>全局</option></select><button data-part=\"canvas\">画布触发</button><button data-part=\"outside\">应用外触发</button>";reset.hidden=scene.hidden=false;out.textContent=''
  function trial(away){say(!q('keys').selectedIndex?'与收藏冲突，原绑定保留':away&&!q('scope').selectedIndex?'应用外未触发':'批注已触发 · '+q('keys').value)}click('canvas',()=>trial(false));click('outside',()=>trial(true))
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})