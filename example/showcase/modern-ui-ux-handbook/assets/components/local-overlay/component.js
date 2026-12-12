TeachInteractive.register('local-overlay', (root,c)=>{
'use strict';
const original=root.innerHTML, q=c.find, el=k=>q('[data-k="'+k+'"]'), val=k=>el(k).value, num=k=>+val(k), yes=k=>el(k).checked, txt=(k,t)=>el(k).textContent=t, msg=t=>txt('status',t), on=(k,e,f)=>c.listen(typeof k==='string'?el(k):k,e,f), hit=(k,f)=>on(k,'click',f), many=s=>Array.from(root.querySelectorAll(s)), reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const describe=t=>{el('text').value="归档可撤销；永久清除需要明确确认，焦点先到取消，Esc 不更改文件。菜单支持方向键、外部点击和回焦。"+' 当前设定：'+t; txt('notice','')};
const monitor=()=>many('input[type=range]').forEach(e=>{let out=el(e.dataset.k+'V');if(out)out.textContent=e.value});
on(root,'input',monitor);
hit('spec',()=>{let a=el('drawer');a.hidden=!a.hidden;txt('spec',a.hidden?'查看开发规格 ↗':'收起规格 ↑')});
hit('copy',async()=>{const a=el('text'),s=a.value;try{await navigator.clipboard.writeText(s);if(a.value===s)txt('notice','已复制')}catch{a.focus();a.select();txt('notice','已选中，请用 Ctrl / ⌘ + C 复制')}});
let clear=()=>{};
hit('reset',()=>{clear();TeachInteractive.destroy(root);TeachInteractive.mount(root);el('reset').focus({preventScroll:true})});
c.cleanup(()=>{many('dialog[open]').forEach(x=>x.close());root.innerHTML=original});

on('dup','keydown',e=>{if(e.key==='Escape')q('[role=tooltip]').style.visibility='hidden'});for(let ev of ['focus','pointerenter'])on('dup',ev,()=>q('[role=tooltip]').style.visibility='');let m=el('menu'),a=el('more'),dlg=el('dialog'),t,n=0
let close=()=>{if(m.hidePopover)m.hidePopover();else m.hidden=true;a.setAttribute('aria-expanded','false')}
if(!m.showPopover){m.hidden=true;on(document,'click',e=>{if(!m.contains(e.target)&&e.target!==a)close()})}
function open(){if(a.disabled)return;if(m.showPopover)m.showPopover();else m.hidden=false
let r=a.getBoundingClientRect();m.style.left=Math.max(4,Math.min(innerWidth-m.offsetWidth-12,r.left))+'px';m.style.top=Math.max(5,r.bottom+m.offsetHeight+12>innerHeight?r.top-m.offsetHeight-6:r.bottom+6)+'px';a.setAttribute('aria-expanded','true');el('archive').focus()}
hit(a,open);on(m,'toggle',e=>a.setAttribute('aria-expanded',e.newState==='open'));on(q('.art'),'contextmenu',e=>{e.preventDefault();open()});on(a,'keydown',e=>{if(e.key==='ArrowDown'||(e.shiftKey&&e.key==='F10')){e.preventDefault();open()}})
on(m,'keydown',e=>{if(e.key==='Escape'||e.key==='Tab'){e.preventDefault();close();a.focus()}else if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();el(document.activeElement===el('archive')?'trash':'archive').focus()}})
function draw(state){let ok=state===0;txt('file',ok?'▤　访谈稿.txt':state===1?'已移入归档':'原稿已清除');a.disabled=el('dup').disabled=!ok;el('snack').hidden=state!==1;txt('alert',ok?'':state===1?'文件已离开当前列表，可撤销。':'当前列表为空，复位可重新演练。');msg('模拟副本 '+n+' 份');describe(el('file').textContent+'，副本 '+n)}
hit('dup',()=>{clearTimeout(t);n++;draw(0);msg('✓ 已创建模拟副本');t=setTimeout(()=>msg('模拟副本 '+n+' 份'),1700)})
hit('archive',()=>{close();draw(1);el('undo').focus()});hit('undo',()=>{draw(0);a.focus()})
hit('trash',()=>{close();dlg.showModal();el('no').focus()})
trap(dlg,el('no'),el('ok'))
function trap(d,one,two){on(d,'keydown',e=>{if(e.key==='Tab'){e.preventDefault();(document.activeElement===one?two:one).focus()}})}
on(dlg,'close',()=>{if(a.disabled)el('reset').focus();else a.focus()})
hit('ok',()=>{draw(2);dlg.close()});hit('no',()=>dlg.close());c.cleanup(()=>clearTimeout(t));draw(0)
monitor();
});