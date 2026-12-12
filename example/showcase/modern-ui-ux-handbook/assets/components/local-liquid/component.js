TeachInteractive.register('local-liquid', (root,c)=>{
'use strict';
const original=root.innerHTML, q=c.find, el=k=>q('[data-k="'+k+'"]'), val=k=>el(k).value, num=k=>+val(k), yes=k=>el(k).checked, txt=(k,t)=>el(k).textContent=t, msg=t=>txt('status',t), on=(k,e,f)=>c.listen(typeof k==='string'?el(k):k,e,f), hit=(k,f)=>on(k,'click',f), many=s=>Array.from(root.querySelectorAll(s)), reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const describe=t=>{el('text').value="液态滑块使用可访问的范围语义，方向键一步为 1，拖动捕获指针。中心与填充共用数值，松开时回圆，取消还原旧值。禁用特效后仍能选值。"+' 当前设定：'+t; txt('notice','')};
const monitor=()=>many('input[type=range]').forEach(e=>{let out=el(e.dataset.k+'V');if(out)out.textContent=e.value});
on(root,'input',monitor);
hit('spec',()=>{let a=el('drawer');a.hidden=!a.hidden;txt('spec',a.hidden?'查看开发规格 ↗':'收起规格 ↑')});
hit('copy',async()=>{const a=el('text'),s=a.value;try{await navigator.clipboard.writeText(s);if(a.value===s)txt('notice','已复制')}catch{a.focus();a.select();txt('notice','已选中，请用 Ctrl / ⌘ + C 复制')}});
let clear=()=>{};
hit('reset',()=>{clear();TeachInteractive.destroy(root);TeachInteractive.mount(root);el('reset').focus({preventScroll:true})});
c.cleanup(()=>{many('dialog[open]').forEach(x=>x.close());root.innerHTML=original});

let a=el('track'),v=40,old=40,tail=0,width=0,raf,pid=null
el('plain').checked=reduced()
function set(k,n,x){el(k).setAttribute(n,x)}
function draw(){width=Math.max(1,a.clientWidth-76);let x=38+v*width/100,u=yes('plain')?0:tail,b=Math.abs(u)/42*num('stretch')
set('base','x2',38+width);set('fill','x2',x);for(let k of ['dot','head'])set(k,'cx',x)
set('light','cx',x-6);set('tail','cx',Math.min(38+width,Math.max(38,x-u)));set('head','rx',24+b);set('head','ry',24*24/(24+b));set('blob','filter',yes('plain')?'none':'url(#'+root.id+'-gel)')
a.setAttribute('aria-valuenow',v);txt('read',v+'%');msg('轨道 '+width+' px · 圆心距起点 '+(x-38).toFixed(1)+' px');describe('值 '+v+'%，形变上限 '+(yes('plain')?0:num('stretch'))+'px')}
function relax(){cancelAnimationFrame(raf);if(Math.abs(tail)<.2||yes('plain')){tail=0;draw();return}raf=requestAnimationFrame(()=>{tail*=.82;draw();relax()})}
function change(y){y=Math.max(0,Math.min(100,Math.round(y)));tail=Math.max(-42,Math.min(42,tail+(y-v)*width/100));v=y;draw();relax()}
const drag=e=>{let rect=a.getBoundingClientRect();change(((e.clientX-rect.left)*a.clientWidth/rect.width-38)/width*100)}
on(a,'pointerdown',e=>{if(e.button||pid!==null)return;a.focus();old=v;pid=e.pointerId;a.setPointerCapture(pid);drag(e)})
on(a,'pointermove',e=>{if(e.pointerId===pid)drag(e)})
on(a,'pointerup',e=>{if(e.pointerId===pid){drag(e);pid=null;relax()}})
for(let k of ['pointercancel','lostpointercapture'])on(a,k,e=>{if(e.pointerId===pid){pid=null;change(old)}})
on(a,'keydown',e=>{let k={ArrowLeft:v-1,ArrowDown:v-1,ArrowRight:v+1,ArrowUp:v+1,Home:0,End:100,PageUp:v+10,PageDown:v-10};if(e.key==='Escape'&&pid!==null){pid=null;change(old)}if(Object.hasOwn(k,e.key)){e.preventDefault();change(k[e.key])}})
on(root,'input',draw);let ro=new ResizeObserver(draw);ro.observe(a);c.cleanup(()=>{ro.disconnect();cancelAnimationFrame(raf)});draw()
monitor();
});