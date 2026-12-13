TeachInteractive.register('local-snapping',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>位置<input type=\"range\" data-part=\"x\" value=\"48\"></label><label><input type=\"checkbox\" checked data-part=\"snap\">中心吸附</label><div class=\"guide-track\" data-part=\"track\"><b data-part=\"box\"></b></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function draw(){let x=+q('x').value,near=Math.abs(x-50)<=4,v=q('snap').checked&&near?50:x;q('box').style.left=v+'%';q('track').classList.toggle('near',near);say('输入 '+x+'%，落点 '+v+'%')}input('x',draw);input('snap',draw);draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})