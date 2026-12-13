TeachInteractive.register('local-particles',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<select data-part=\"type\" aria-label=\"轨迹\"><option>粒子爆发</option><option>向心汇聚</option><option>扩散光环</option><option>粒子拖尾</option></select><button data-part=\"play\">播放一次</button><label><input type=\"checkbox\" data-part=\"still\">静态路径</label><div data-part=\"sky\" class=\"fx dark\"><b>★</b></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function run(play){let n=q('type').selectedIndex,s=q('sky'),still=!play||q('still').checked||matchMedia('(prefers-reduced-motion: reduce)').matches;s.querySelectorAll('i').forEach(x=>x.remove());for(let i=1;i<=18;i++){if(n===2&&i%6)continue;let el=document.createElement('i'),a=i*Math.PI/9,x=n===3?-5*i:Math.cos(a)*78,y=n===3?Math.sin(i/5)*28:Math.sin(a)*78;s.append(el);el.className=n===2?'halo':'spark';let path='translate('+x+'px,'+y+'px) scale('+(n===3?1-i/21:1)+')';el.style.transform=n===2?'scale('+i/6+')':path;el.style.opacity=String(1-i/30);let frames=[{transform:'scale(.12)',opacity:1},{transform:n===2?'scale(3)':path,opacity:0}];if(!still)el.animate(n===1?frames.reverse():frames,{duration:850,delay:n===2?i*16:i*6,fill:'both'})}say(q('type').value+(still?' · 静态路径':' · 单次播放'))}click('play',()=>run(true));input('type',()=>run(false));input('still',()=>run(false));run(false)
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})