TeachInteractive.register('local-charts',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<button data-part=\"mode\">切换环图</button><div class=\"chartbox\" data-part=\"chart\" aria-hidden=\"true\"></div><div class=\"wide\">一月 20　·　二月 50　·　三月 30</div>";reset.hidden=scene.hidden=false;out.textContent=''
  let pie=false;function draw(){q('chart').classList.toggle('ring-chart',pie);q('mode').textContent=pie?'切换柱图':'切换环图';say(pie?'二月占总量 50%，对应半圈。':'二月 50，比三月多 20。')}click('mode',()=>{pie=!pie;draw()});draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})