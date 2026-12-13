TeachInteractive.register('local-frost',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<select aria-label=\"处理对象\" data-part=\"kind\"><option>面板背后</option><option>票面本身</option><option>整个远景</option><option>远景去色</option></select><label>强度<input type=\"range\" data-part=\"power\" max=\"14\" value=\"6\"></label><div class=\"fx dark\"><div class=\"vista\" data-part=\"view\">RIDGE</div><div data-part=\"ticket\" class=\"ticket\">A 17　·　山野列车</div></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function set(){let n=q('kind').selectedIndex,v=q('power').value,k='blur('+v+'px)';q('ticket').style.backdropFilter=n===0?k:'none';q('ticket').style.filter=n===1?k:'none';q('view').style.filter=n===2?k:n===3?'saturate('+(1-v/14)+')':'none';say(q('kind').value+' · '+(n===3?'饱和度 '+Math.round((1-v/14)*100)+'%':v+' px'))}input('kind',set);input('power',set);set()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})