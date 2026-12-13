TeachInteractive.register('local-calendar',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>日期<select data-part=\"day\"><option>今天</option><option>明天</option></select></label><div data-part=\"slots\" class=\"row\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function render(){let d=q('day').selectedIndex;q('slots').replaceChildren();for(let i=0;i<4;i++){let label=(14+i)+':00';btn('slots',label+(i===d?' 满':''),()=>{[...q('slots').children].forEach((b,j)=>b.classList.toggle('hot',j===i));say(q('day').value+' '+label)});q('slots').lastChild.disabled=i===d}say('请为'+q('day').value+'选择时段')}input('day',render);render()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})