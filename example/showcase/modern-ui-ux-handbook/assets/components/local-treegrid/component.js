TeachInteractive.register('local-treegrid',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"pad treeboard\"><div class=\"rail\"><button data-part=\"fold\">▾</button><label><input type=\"checkbox\" data-part=\"all\">图册</label><b>30 MB</b></div><div data-part=\"kids\"><label>└ <input type=\"checkbox\" checked>封面<b>20 MB</b></label><label>└ <input type=\"checkbox\" checked>内页<b>10 MB</b></label></div></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let kids=[...q('kids').querySelectorAll('input')];function show(){let n=kids.filter(x=>x.checked).length;q('all').indeterminate=n===1;q('all').checked=n===2;q('fold').textContent=q('kids').hidden?'展开':'折叠';q('fold').setAttribute('aria-expanded',!q('kids').hidden);say('已选 '+n+'/2 · '+(20*kids[0].checked+10*kids[1].checked)+' MB')}input('kids',show);input('all',()=>{kids.forEach(x=>x.checked=q('all').checked);show()});click('fold',()=>{q('kids').hidden=!q('kids').hidden;show()});show()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})