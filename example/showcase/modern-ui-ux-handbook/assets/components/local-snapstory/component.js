TeachInteractive.register('local-snapstory',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label><input type=\"checkbox\" data-part=\"snap\">停在页首</label><button data-part=\"next\">下一张</button><div class=\"storywrap\"><div data-part=\"bar\"></div><div data-part=\"story\" class=\"story\" tabindex=\"0\"><div><b>01　海岸</b><i>SEA</i></div><div><b>02　沙丘</b><i>SAND</i></div><div><b>03　林间</b><i>PINE</i></div></div></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let s=q('story');s.onscroll=()=>{let v=s.scrollTop/(s.scrollHeight-s.clientHeight);q('bar').style.width=(100*v)+'%';if(!matchMedia('(prefers-reduced-motion: reduce)').matches)s.style.setProperty('--zoom',1+v*.25);say('阅读进度 '+Math.round(v*100)+'%')};input('snap',()=>{s.style.scrollSnapType=q('snap').checked?'y mandatory':'none';say(q('snap').checked?'逐张吸附':'自由滚动')});click('next',()=>{s.scrollTop=(Math.floor(s.scrollTop/240)+1)%3*240})
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})