TeachInteractive.register('local-conditions',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<b>蓝色　＋　有货</b><select data-part=\"op\" aria-label=\"条件组合\"><option>全部满足</option><option>任一满足</option></select><div data-part=\"keep\" class=\"wide\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function draw(){let any=q('op').selectedIndex;q('keep').textContent=any?'蓝色有货　蓝色缺货　红色有货':'蓝色有货';say(any?'保留 3 项':'保留 1 项')}input('op',draw);draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})