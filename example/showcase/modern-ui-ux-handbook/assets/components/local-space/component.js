TeachInteractive.register('local-space', (root,c)=>{
'use strict';
const original=root.innerHTML, q=c.find, el=k=>q('[data-k="'+k+'"]'), val=k=>el(k).value, num=k=>+val(k), yes=k=>el(k).checked, txt=(k,t)=>el(k).textContent=t, msg=t=>txt('status',t), on=(k,e,f)=>c.listen(typeof k==='string'?el(k):k,e,f), hit=(k,f)=>on(k,'click',f), many=s=>Array.from(root.querySelectorAll(s)), reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const describe=t=>{el('text').value="同一封面用前后几何差做过渡，减弱动效时直达。抓手捕获指针，取消不提交，提供键盘按键和撤销。"+' 当前设定：'+t; txt('notice','')};
const monitor=()=>many('input[type=range]').forEach(e=>{let out=el(e.dataset.k+'V');if(out)out.textContent=e.value});
on(root,'input',monitor);
hit('spec',()=>{let a=el('drawer');a.hidden=!a.hidden;txt('spec',a.hidden?'查看开发规格 ↗':'收起规格 ↑')});
hit('copy',async()=>{const a=el('text'),s=a.value;try{await navigator.clipboard.writeText(s);if(a.value===s)txt('notice','已复制')}catch{a.focus();a.select();txt('notice','已选中，请用 Ctrl / ⌘ + C 复制')}});
let clear=()=>{};
hit('reset',()=>{clear();TeachInteractive.destroy(root);TeachInteractive.mount(root);el('reset').focus({preventScroll:true})});
c.cleanup(()=>{many('dialog[open]').forEach(x=>x.close());root.innerHTML=original});

let cover=q('.cover'),detail=false,anim,list=el('list'),rows=['访谈','提纲','摘要'],history=[],from=-1,to=-1
hit('open',()=>{let f=cover.getBoundingClientRect();anim?.cancel();detail=!detail;cover.classList.toggle('big',detail);txt('detail',detail?'春季访谈　/　三段录音 · 已核对':'项目库　/　封面预览');txt('open',detail?'收起':'打开详情');let l=cover.getBoundingClientRect()
if(!reduced())anim=cover.animate([{transform:'translate('+(f.x-l.x)+'px,'+(f.y-l.y)+'px) scale('+f.width/l.width+','+f.height/l.height+')'},{transform:'none'}],{duration:490,easing:'ease-out'});update()})
c.cleanup(()=>anim?.cancel())
function update(){el('undo').disabled=!history.length;msg(rows.join(' → '));describe((detail?'详情':'列表')+'，'+rows.join('、'))}
function draw(focus){list.innerHTML=rows.map((r,i)=>'<div class="row"><button type="button" data-drag="'+i+'" aria-label="拖动或用方向键移动'+r+'">⠿ '+r+'</button><button type="button" data-up="'+i+'" aria-label="上移'+r+'" '+(i?'':'disabled')+'>↑</button><button type="button" data-down="'+i+'" aria-label="下移'+r+'" '+(i===2?'disabled':'')+'>↓</button></div>').join('');if(focus!=null)q('[data-drag="'+focus+'"]').focus();update()}
function move(i,j){if(i>=0&&j>=0&&j<3&&i!==j){history.push(rows.slice());rows.splice(j,0,rows.splice(i,1)[0]);draw(j)}}
on(list,'click',e=>{let b=e.target.dataset;if('up'in b)move(+b.up,+b.up-1);if('down'in b)move(+b.down,+b.down+1)})
function stop(){from=to=-1;many('.drop').forEach(x=>x.classList.remove('drop'));update()}
on(list,'keydown',e=>{if(e.key==='Escape')stop();let i=+e.target.dataset.drag;if(Number.isInteger(i)&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();move(i,i+(e.key==='ArrowUp'?-1:1))}})
on(list,'pointerdown',e=>{if('drag'in e.target.dataset){from=+e.target.dataset.drag;e.target.focus();e.target.setPointerCapture(e.pointerId)}})
on(list,'pointermove',e=>{if(from<0)return;let r=list.getBoundingClientRect();to=[...list.children].findIndex(a=>{let b=a.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=b.top&&e.clientY<=b.bottom});[...list.children].forEach((x,i)=>x.classList.toggle('drop',i===to));msg(to<0?'松开取消':'松开移至 '+(to+1))})
on(list,'pointerup',()=>{let i=from,j=to;stop();move(i,j)});on(list,'pointercancel',stop);hit('undo',()=>{rows=history.pop();draw(0)});draw()
monitor();
});