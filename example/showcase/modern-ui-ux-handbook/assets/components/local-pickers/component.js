TeachInteractive.register('local-pickers',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>姓名或部门<input data-part=\"filter\" placeholder=\"输入 设计\"></label><div class=\"row\" data-part=\"people\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  for(const name of ['设计组 · 周文','设计组 · 叶青','编辑部 · 周文']){let l=document.createElement('label'),cb=document.createElement('input');cb.type='checkbox';l.append(cb,name);q('people').append(l);cb.onchange=()=>say('已选　'+([...scene.querySelectorAll(':checked')].map(x=>x.parentNode.textContent).join('、')||'无'))}
input('filter',()=>{for(const l of q('people').children)l.hidden=!l.textContent.includes(q('filter').value.trim())})

 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})