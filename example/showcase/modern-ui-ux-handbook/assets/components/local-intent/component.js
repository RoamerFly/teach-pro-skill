TeachInteractive.register('local-intent', (root,c)=>{
'use strict';
const original=root.innerHTML, q=c.find, el=k=>q('[data-k="'+k+'"]'), val=k=>el(k).value, num=k=>+val(k), yes=k=>el(k).checked, txt=(k,t)=>el(k).textContent=t, msg=t=>txt('status',t), on=(k,e,f)=>c.listen(typeof k==='string'?el(k):k,e,f), hit=(k,f)=>on(k,'click',f), many=s=>Array.from(root.querySelectorAll(s)), reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const describe=t=>{el('text').value="导出三条摘要。未选时解释前提，提交时锁定，取消后保留选择。完成后显示文件名与入口，键盘同样可用。"+' 当前设定：'+t; txt('notice','')};
const monitor=()=>many('input[type=range]').forEach(e=>{let out=el(e.dataset.k+'V');if(out)out.textContent=e.value});
on(root,'input',monitor);
hit('spec',()=>{let a=el('drawer');a.hidden=!a.hidden;txt('spec',a.hidden?'查看开发规格 ↗':'收起规格 ↑')});
hit('copy',async()=>{const a=el('text'),s=a.value;try{await navigator.clipboard.writeText(s);if(a.value===s)txt('notice','已复制')}catch{a.focus();a.select();txt('notice','已选中，请用 Ctrl / ⌘ + C 复制')}});
let clear=()=>{};
hit('reset',()=>{clear();TeachInteractive.destroy(root);TeachInteractive.mount(root);el('reset').focus({preventScroll:true})});
c.cleanup(()=>{many('dialog[open]').forEach(x=>x.close());root.innerHTML=original});

let state=0,t; c.cleanup(()=>clearTimeout(t))
function show(){let detail=el('mode').selectedIndex===0,ok=yes('all')
el('all').disabled=state===1;el('go').disabled=!ok||state===1;el('stop').disabled=state!==1
txt('doc',['▤　访谈 01　 /　 02　 /　 03',detail?'正在整理三段记录…':'◌',detail?'✓　摘要.txt　·　已生成模拟副本':'✓'][state])
txt('go',detail&&ok?'导出 3 条':'导出');msg(detail?(!ok?'先选择记录':['可导出','可取消','副本可辨认'][state]):'观察图标能说明多少信息');describe(val('mode')+'，'+el('doc').textContent)}
on('mode','change',show);on('all','change',()=>{state=0;show()});hit('go',()=>{state=1;show();t=setTimeout(()=>{state=2;show()},1600)});hit('stop',()=>{clearTimeout(t);state=0;show()});show()
monitor();
});