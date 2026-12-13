TeachInteractive.register('local-cards',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"row win\"><div class=\"poster\">山海</div><button data-part=\"open\">打开图册</button><button aria-pressed=\"false\" data-part=\"star\">☆ 收藏</button></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let saved=false,count=0;function draw(){q('star').textContent=saved?'★ 已收藏':'☆ 收藏';q('star').setAttribute('aria-pressed',saved);say('打开 '+count+' 次，'+(saved?'已收藏':'未收藏'))}click('open',()=>{count++;draw()});click('star',()=>{saved=!saved;draw()});draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})