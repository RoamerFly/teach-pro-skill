TeachInteractive.register('local-transition',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<select data-part=\"kind\" aria-label=\"转场\"><option>推入</option><option>覆盖</option><option>圆形揭示</option></select><input aria-label=\"转场进度\" type=\"range\" data-part=\"pct\" value=\"40\"><div class=\"stage-two\" data-part=\"pages\"><b data-part=\"a\">A</b><b data-part=\"b\">B</b></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function draw(){let i=q('kind').selectedIndex,v=+q('pct').value;q('a').style.transform='translateX('+(i?0:-v)+'%)';q('b').style.transform=i===2?'none':'translateX('+(100-v)+'%)';q('b').style.clipPath=i===2?'circle('+v+'% at 50% 50%)':'none';say(q('kind').value+'，旧页'+(i?'静止':'同步左移'))}input('kind',draw);input('pct',draw);draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})