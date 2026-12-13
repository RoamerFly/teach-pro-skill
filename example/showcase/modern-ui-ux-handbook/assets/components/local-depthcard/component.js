TeachInteractive.register('local-depthcard',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>角度<input data-part=\"angle\" type=\"range\" min=\"-52\" max=\"52\" value=\"28\"></label><label>距离<input data-part=\"dist\" type=\"range\" min=\"400\" max=\"1800\" value=\"650\"></label><label>层距<input data-part=\"lift\" type=\"range\" max=\"46\" value=\"22\"></label><div class=\"fx dark\" data-part=\"stage\"><div class=\"bank\" data-part=\"bank\">STUDIO<b data-part=\"plate\">No. 038</b></div></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function draw(){let a=+q('angle').value;q('stage').style.perspective=q('dist').value+'px';q('bank').style.transform='rotateY('+a+'deg) rotateX(-12deg)';q('bank').style.setProperty('--shine',(50+a*.7)+'%');q('plate').style.transform='translateZ('+q('lift').value+'px)';say(a+'° · 距离 '+q('dist').value+' · 浮层 '+q('lift').value+' px')}for(let k of ['angle','dist','lift'])input(k,draw);draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})