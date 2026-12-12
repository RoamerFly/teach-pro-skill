TeachInteractive.register('local-shape', (root,c)=>{
'use strict';
const original=root.innerHTML, q=c.find, el=k=>q('[data-k="'+k+'"]'), val=k=>el(k).value, num=k=>+val(k), yes=k=>el(k).checked, txt=(k,t)=>el(k).textContent=t, msg=t=>txt('status',t), on=(k,e,f)=>c.listen(typeof k==='string'?el(k):k,e,f), hit=(k,f)=>on(k,'click',f), many=s=>Array.from(root.querySelectorAll(s)), reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const describe=t=>{el('text').value="做一个运行控件。保持命中框固定，按下内层缩至 0.96，释放、移出与取消回到 1。命令只响应原生激活，切换角色持久显示按下态。支持空格、回车和减弱动效。"+' 当前设定：'+t; txt('notice','')};
const monitor=()=>many('input[type=range]').forEach(e=>{let out=el(e.dataset.k+'V');if(out)out.textContent=e.value});
on(root,'input',monitor);
hit('spec',()=>{let a=el('drawer');a.hidden=!a.hidden;txt('spec',a.hidden?'查看开发规格 ↗':'收起规格 ↑')});
hit('copy',async()=>{const a=el('text'),s=a.value;try{await navigator.clipboard.writeText(s);if(a.value===s)txt('notice','已复制')}catch{a.focus();a.select();txt('notice','已选中，请用 Ctrl / ⌘ + C 复制')}});
let clear=()=>{};
hit('reset',()=>{clear();TeachInteractive.destroy(root);TeachInteractive.mount(root);el('reset').focus({preventScroll:true})});
c.cleanup(()=>{many('dialog[open]').forEach(x=>x.close());root.innerHTML=original});

const run=el('run'),face=el('face');let down=false,count=0,active=false
function draw(){let w=num('w'),h=num('h'),r=Math.min(num('r'),h/2),toggle=el('role').selectedIndex===1
run.style.width=w+'px';run.style.height=h+'px';run.disabled=yes('off')
if(toggle)run.setAttribute('aria-pressed',active);else run.removeAttribute('aria-pressed')
let t=el('tone').selectedIndex
Object.assign(face.style,{borderRadius:r+'px',border:(t===3?0:num('b'))+'px solid #3736ac',background:['#413ecc','#ffffff','#dcdffe','transparent'][t],color:t===0?'white':'#27268f',boxShadow:yes('shadow')?'0 9px 18px #29228140':'none'})
let icon=el('ico').selectedIndex;face.textContent=(icon===0?'✦  ':'')+(toggle?'固定摘要':'运行摘要')+(icon===1?'  ✦':'')
txt('measure',w+' × '+h+' px　/　实际半径 '+r+'　/　'+(r===h/2?'胶囊':r?'圆角矩形':'直角'))
msg(run.disabled?'已禁用':toggle?(active?'已固定':'未固定'):'激活 '+count+' 次')
describe([el('measure').textContent,val('tone'),val('role'),'描边 '+(t===3?0:num('b'))+'px','图标 '+val('ico'),yes('shadow')?'带投影':'无阴影',yes('mag')?'磁吸上限 5px':'不磁吸',el('status').textContent].join('，'))}
function press(v){face.classList.toggle('press',v&&!run.disabled)}
on(run,'pointerdown',()=>press(true));for(const e of ['pointerup','pointerleave','pointercancel','blur','keyup'])on(run,e,()=>{press(false);face.style.translate='none'})
on(run,'keydown',e=>{if([' ','Enter'].includes(e.key))press(true)})
on(run,'pointermove',e=>{if(!yes('mag')||reduced()||run.disabled)return;let a=run.getBoundingClientRect();face.style.translate=((e.clientX-a.left)/a.width-.5)*10+'px '+((e.clientY-a.top)/a.height-.5)*10+'px'})
hit('run',()=>{if(el('role').selectedIndex)active=!active;else count++;draw()});on(root,'input',draw);draw()
monitor();
});