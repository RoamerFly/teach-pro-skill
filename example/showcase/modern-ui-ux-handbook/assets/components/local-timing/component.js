TeachInteractive.register('local-timing',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>时间<input data-part=\"t\" type=\"range\" min=\"0\" max=\"100\" value=\"50\"></label><button data-part=\"play\">播放</button><div class=\"wide race\" data-part=\"race\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let frame;for(let x of ['匀速','缓入','缓入缓出','阶梯']){let l=document.createElement('div');l.innerHTML='<span>'+x+'</span><i><b></b></i>';q('race').append(l)}function draw(){let t=q('t').value/100,p=[t,t*t,t<.5?2*t*t:1-2*(1-t)**2,Math.floor(t*4)/4];p.forEach((v,i)=>q('race').children[i].querySelector('b').style.left=v*100+'%');say('时间 '+q('t').value+'%，缓入走完 '+Math.round(p[1]*100)+'%')}function stop(){cancelAnimationFrame(frame)}input('t',()=>{stop();draw()});click('play',()=>{stop();let t=performance.now();function step(){q('t').value=matchMedia('(prefers-reduced-motion: reduce)').matches?100:Math.min(100,(performance.now()-t)/14);draw();if(+q('t').value<100)frame=requestAnimationFrame(step)}step()});clean(stop);draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})