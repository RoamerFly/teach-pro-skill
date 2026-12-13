TeachInteractive.register('local-press',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>效果<select data-part=\"fx\"></select></label><div class=\"wide\"><button class=\"motion-hit\" data-part=\"hit\"><span>预览 <b>→</b></span></button></div>";reset.hidden=scene.hidden=false;out.textContent=''
  const opts=['悬停抬升','磁吸','扫光','图标微移','描边','按下缩放','图标变换'];opts.forEach(x=>q('fx').add(new Option(x,x)));let n=0;const hit=q('hit'),skin=hit.firstElementChild
function home(){skin.style.removeProperty('translate')}
function choose(){home();hit.dataset.fx=q('fx').selectedIndex;skin.querySelector('b').textContent=hit.dataset.fx==='6'?'＋':'→';say('已触发 '+n+' 次。'+(matchMedia('(prefers-reduced-motion: reduce)').matches?'减弱动态效果已启用。':'试试按下后移出按钮。'))}
hit.onpointermove=e=>{if(hit.dataset.fx==='1'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){let r=hit.getBoundingClientRect();skin.style.translate=((e.clientX-r.left-r.width/2)*.12)+'px '+((e.clientY-r.top-r.height/2)*.15)+'px'}}
hit.onpointerleave=hit.onblur=home;input('fx',choose);click('hit',()=>{n++;choose()});choose()

 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})