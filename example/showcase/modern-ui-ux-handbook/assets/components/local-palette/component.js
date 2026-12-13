TeachInteractive.register('local-palette',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<select data-part=\"scheme\" aria-label=\"配色\"><option>单色</option><option>邻近色</option><option>互补色</option></select><div data-part=\"ticket\" class=\"ticket\"><b>湖畔音乐会</b><span>周五 19:00</span><strong data-part=\"accent\">选座</strong></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function draw(){let i=q('scheme').selectedIndex;q('ticket').style.background=['#daefea','#d9eafb','#143059'][i];q('ticket').style.color=i===2?'white':'#18334b';q('accent').style.background=['#13645c','#413882','#ffb357'][i];q('accent').style.color=i===2?'#17314b':'white';say(q('scheme').value+'方案，文案和布局保持不变')}input('scheme',draw);draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})