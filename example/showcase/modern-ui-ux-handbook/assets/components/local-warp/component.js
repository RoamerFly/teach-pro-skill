TeachInteractive.register('local-warp',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>位移<input data-part=\"amp\" type=\"range\" max=\"60\" value=\"23\"></label><button data-part=\"fine\">切换波纹尺度</button><div class=\"fx dark\"><svg viewBox=\"0 0 600 200\" width=\"600\" aria-label=\"水纹位移字样\" role=\"img\" data-part=\"water\"></svg></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let fine=false;function draw(){let a=+q('amp').value;q('water').innerHTML='<defs><filter id="waterRipple" x="-20%" y="-40%" width="140%" height="180%"><feTurbulence type="fractalNoise" baseFrequency="'+(fine?'.08':'.012 .024')+'" numOctaves="2" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" xChannelSelector="R" yChannelSelector="G" scale="'+a+'"/></filter></defs><g filter="url(#waterRipple)" fill="#7ce5f2"><path stroke="#79baf5" stroke-width="3" d="M35 44H565 M35 158H565"/><text x="300" y="133" text-anchor="middle" font-size="102" font-weight="900">WAVE</text></g>';say((fine?'细波':'粗波')+' · 位移 '+a)}input('amp',draw);click('fine',()=>{fine=!fine;draw()});draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})