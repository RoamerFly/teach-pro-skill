TeachInteractive.register('local-motionlab',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"track\"><i data-part=\"ball\"></i><i data-part=\"tail\"></i></div><select data-part=\"fx\" aria-label=\"动效\"><option>弹簧回弹</option><option>缓出</option><option>果冻</option><option>液态拖尾</option></select><label>阻尼 <input type=\"range\" data-part=\"damp\" min=\"3\" max=\"12\" value=\"6\"></label><label>时间 <input type=\"range\" data-part=\"time\" min=\"0\" max=\"1000\" value=\"0\"></label><button data-part=\"play\">播放</button>";reset.hidden=scene.hidden=false;out.textContent=''
  let frame=0,prev=0;const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;function draw(){let t=Number(q('time').value)/1000,i=q('fx').selectedIndex,d=+q('damp').value;q('damp').disabled=i!==0;let x=t===1?1:i===0?1-Math.cos(12*t)*Math.exp(-d*t)*(1-t):1-(1-t)**3;let pos=8+62*x;q('ball').style.left=pos+'%';let k=i===2?.45*Math.sin(t*4*Math.PI)*(1-t):0;q('ball').style.transform='translate(-50%,-50%) scale('+(1+k)+','+(1-k)+')';let trail=i===3?Math.sin(Math.PI*t)*16:0;q('tail').style.left=pos-trail+'%';q('tail').style.width=trail+'%';q('tail').hidden=i!==3;say(q('time').value+' ms · 走过全程的 '+Math.round(x*100)+'%'+(x>1?'，越过终点':'')+(reduce?' · 静态分帧':''))}
function stop(){cancelAnimationFrame(frame);frame=0;q('play').textContent='播放'}
function move(now){if(!prev)prev=now;q('time').value=Math.min(1000,Math.round(+q('time').value+now-prev));prev=now;draw();if(+q('time').value>=1000)stop();else frame=requestAnimationFrame(move)}
click('play',()=>{if(frame)return stop();if(+q('time').value===1000)q('time').value=0;if(reduce){q('time').value=1000;return draw()}prev=0;q('play').textContent='暂停';frame=requestAnimationFrame(move)});input('time',()=>{stop();draw()});input('fx',()=>{stop();q('time').value=0;draw()});input('damp',draw);clean(stop);draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
