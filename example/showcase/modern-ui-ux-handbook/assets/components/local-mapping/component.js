TeachInteractive.register('local-mapping',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"wide\">联系人：周明　／　公司：青山画室</div><label>姓名来源<select data-part=\"column\"><option>公司</option><option>联系人</option></select></label><b data-part=\"row\"></b>";reset.hidden=scene.hidden=false;out.textContent=''
  function draw(){let ok=q('column').selectedIndex;q('row').textContent='姓名 → '+(ok?'周明':'青山画室');say(ok?'已对应联系人':'列中有文字，但含义不匹配')}input('column',draw);draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})