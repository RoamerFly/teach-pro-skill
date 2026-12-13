TeachInteractive.register('local-keyboard',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"row\" role=\"toolbar\" aria-label=\"颜色\" data-part=\"tools\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let chosen='青色';for(let name of ['青色','蓝色','紫色'])btn('tools',name,()=>{chosen=name;draw()});let keys=[...q('tools').children];function draw(){keys.forEach(k=>{let on=k.textContent===chosen;k.classList.toggle('hot',on);k.setAttribute('aria-pressed',on)});say('已应用 '+chosen)}keys.forEach((el,i)=>{el.tabIndex=i?-1:0;el.onfocus=()=>{keys.forEach(k=>k.tabIndex=k===el?0:-1);say('焦点 '+el.textContent+'，已应用 '+chosen)};el.onkeydown=e=>{let j={ArrowRight:(i+1)%3,ArrowLeft:(i+2)%3,Home:0,End:2}[e.key];if(j!==undefined){e.preventDefault();keys[j].focus()}}});draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})