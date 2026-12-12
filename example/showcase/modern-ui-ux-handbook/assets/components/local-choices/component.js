TeachInteractive.register('local-choices',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<button role=\"switch\" data-part=\"toggle\" aria-checked=\"true\"><i></i>接收通知</button><label><input data-part=\"mail\" type=\"checkbox\" checked> 邮件</label><label><input data-part=\"sms\" type=\"checkbox\"> 短信</label>";reset.hidden=scene.hidden=false;out.textContent=''
  function update(){let chosen=['mail','sms'].filter(k=>q(k).checked).map(k=>q(k).parentNode.textContent.trim());say(q('toggle').getAttribute('aria-checked')==='true'?'当前渠道 · '+(chosen.join('、')||'尚未选择'):'已静音，保留 '+chosen.length+' 项选择。')}
click('toggle',()=>{let a=q('toggle');a.setAttribute('aria-checked',a.getAttribute('aria-checked')!=='true');update()});input('mail',update);input('sms',update);update()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
