TeachInteractive.register('local-motion', (root,c)=>{
'use strict';
const original=root.innerHTML, q=c.find, el=k=>q('[data-k="'+k+'"]'), val=k=>el(k).value, num=k=>+val(k), yes=k=>el(k).checked, txt=(k,t)=>el(k).textContent=t, msg=t=>txt('status',t), on=(k,e,f)=>c.listen(typeof k==='string'?el(k):k,e,f), hit=(k,f)=>on(k,'click',f), many=s=>Array.from(root.querySelectorAll(s)), reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const describe=t=>{el('text').value="用半隐式欧拉法按 1ms 步长更新。轨迹、标记和播放共用帧数组；反向继承位置和速度，重播从静止出发。减弱动效时允许手动定位。"+' 当前设定：'+t; txt('notice','')};
const monitor=()=>many('input[type=range]').forEach(e=>{let out=el(e.dataset.k+'V');if(out)out.textContent=e.value});
on(root,'input',monitor);
hit('spec',()=>{let a=el('drawer');a.hidden=!a.hidden;txt('spec',a.hidden?'查看开发规格 ↗':'收起规格 ↑')});
hit('copy',async()=>{const a=el('text'),s=a.value;try{await navigator.clipboard.writeText(s);if(a.value===s)txt('notice','已复制')}catch{a.focus();a.select();txt('notice','已选中，请用 Ctrl / ⌘ + C 复制')}});
let clear=()=>{};
hit('reset',()=>{clear();TeachInteractive.destroy(root);TeachInteractive.mount(root);el('reset').focus({preventScroll:true})});
c.cleanup(()=>{many('dialog[open]').forEach(x=>x.close());root.innerHTML=original});

let frames=[],target=1,idx=0,raf=0,start,lo,hi,settle,run=false
const total=2400, X=i=>64+i/total*622,Y=x=>290-176*(x-lo)/(hi-lo),D=x=>64+622*(x+.95)/2.9
const attr=(k,obj)=>Object.entries(obj).forEach(([n,v])=>el(k).setAttribute(n,v))
function build(x=0,v=0,e=0){let d=num('d'),k=num('stiff'),m=num('mass')
 frames=[];idx=0;settle=0
 for(let i=0;i<=total;i++){let u=Math.min(1,i/600),b=e+(target-e)*(1-(1-u)**3);frames.push({x,v,b})
 if(Math.abs(x-target)>.02)settle=i+1
 v+=(k*(target-x)-d*v)/m*.001;x+=v*.001}
 let values=frames.map(f=>f.x);lo=Math.min(-.14,...values)-.05;hi=Math.max(1.25,...values)+.05
 let line=(a,b,x,y)=>'<path d="M'+a+' '+b+' L'+x+' '+y+'" stroke="#536178"/>',label=(x,y,t)=>'<text x="'+x+'" y="'+y+'" font-size="17" fill="#e0e8ff">'+t+'</text>'
 el('axes').innerHTML=line(64,36,686,36)+line(64,79,686,79)+[0,1].map(t=>line(D(t),11,D(t),97)+label(D(t)+22,20,t)+line(64,Y(t),686,Y(t))+label(28,Y(t)+5,t)).join('')+[0,600,1200,1800,2400].map(i=>line(X(i),114,X(i),290)+label(X(i)-16,316,i)).join('')+label(15,320,'ms')
 for(let [n,f] of [['spring','x'],['ease','b']])attr(n,{d:frames.map((a,i)=>i%3?'':(i?'L':'M')+X(i).toFixed(2)+' '+Y(a[f]).toFixed(2)).join('')})
 paint()}
function paint(){let {x,b,v}=frames[idx],t=X(idx);attr('cursor',{x1:t,x2:t});attr('p',{cx:t,cy:Y(x)});attr('e',{cx:t,cy:Y(b)});attr('orb',{cx:D(x)});attr('gem',{transform:'translate('+D(b)+' 79)'})
 el('time').value=idx;txt('timeV',idx);txt('mark','弹簧 '+x.toFixed(3)+'　缓出 '+b.toFixed(3)+'　目标 '+target);let stable=settle>=total-80?'延长观察':settle+' ms（窗内）'
 msg('速度 '+v.toFixed(2)+' /秒 · 2% 稳定 '+stable);describe('k='+val('stiff')+'，c='+val('d')+'，m='+val('mass')+'，目标 '+target+'，'+idx+'ms 位置 '+x.toFixed(3))}
function pause(){cancelAnimationFrame(raf);run=false;txt('play',yes('still')?'下一帧 +50ms':'播放')}
function tick(now){idx=Math.max(0,Math.min(total,Math.round(now-start)));paint();if(idx===total)pause();else raf=requestAnimationFrame(tick)}
function play(){if(run){pause();return}if(idx===total){target=1;build()}
 if(yes('still')){idx=Math.min(total,idx+50);paint();return}
 run=true;txt('play','暂停');start=performance.now()-idx;raf=requestAnimationFrame(tick)}
el('still').checked=reduced();on('still','change',pause);hit('play',play)
hit('again',()=>{pause();target=1;build();play()});hit('reverse',()=>{pause();let f=frames[idx];target=1-target;build(f.x,f.v,f.b);if(!yes("still"))play()})
on('time','input',()=>{pause();idx=num('time');paint()});for(let k of ['d','mass','stiff'])on(k,'input',()=>{pause();target=1;build()})
pause();build();c.cleanup(()=>cancelAnimationFrame(raf))
monitor();
});