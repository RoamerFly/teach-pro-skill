TeachInteractive.register('local-navigation', (root,c)=>{
'use strict';
const original=root.innerHTML, q=c.find, el=k=>q('[data-k="'+k+'"]'), val=k=>el(k).value, num=k=>+val(k), yes=k=>el(k).checked, txt=(k,t)=>el(k).textContent=t, msg=t=>txt('status',t), on=(k,e,f)=>c.listen(typeof k==='string'?el(k):k,e,f), hit=(k,f)=>on(k,'click',f), many=s=>Array.from(root.querySelectorAll(s)), reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const describe=t=>{el('text').value="项目与待审共享详情。列表、详情和上级各有历史条目，标签切换只改局部，返回恢复列表焦点。"+' 当前设定：'+t; txt('notice','')};
const monitor=()=>many('input[type=range]').forEach(e=>{let out=el(e.dataset.k+'V');if(out)out.textContent=e.value});
on(root,'input',monitor);
hit('spec',()=>{let a=el('drawer');a.hidden=!a.hidden;txt('spec',a.hidden?'查看开发规格 ↗':'收起规格 ↑')});
hit('copy',async()=>{const a=el('text'),s=a.value;try{await navigator.clipboard.writeText(s);if(a.value===s)txt('notice','已复制')}catch{a.focus();a.select();txt('notice','已选中，请用 Ctrl / ⌘ + C 复制')}});
let clear=()=>{};
hit('reset',()=>{clear();TeachInteractive.destroy(root);TeachInteractive.mount(root);el('reset').focus({preventScroll:true})});
c.cleanup(()=>{many('dialog[open]').forEach(x=>x.close());root.innerHTML=original});

let stack=[0],tab=0,names=['待审','项目库','春季访谈']
function show(focus){let v=stack.at(-1);el('open').hidden=v===2;el('tabs').hidden=v!==2;el('panel').hidden=v!==2;el('back').disabled=stack.length===1
txt('trail',v===2?'项目库 / 春季访谈':names[v]);txt('panel',tab?'批注 · 补一段引文':'摘要 · 校园生活调查')
many('[role=tab]').forEach((a,i)=>{a.setAttribute('aria-selected',i===tab);a.tabIndex=i===tab?0:-1;a.setAttribute('aria-controls',el('panel').id)})
el('panel').setAttribute('aria-label',tab?'批注':'摘要')
msg('历史　'+stack.map(i=>names[i]).join(' → '));describe(el('status').textContent+'，'+el('panel').textContent);if(focus)el(v===2?(tab?'note':'summary'):'open').focus()}
;['inbox','lib','open'].forEach((k,i)=>hit(k,()=>{if(i!==stack.at(-1))stack.push(i);show(true)}));hit('back',()=>{stack.pop();show(true)})
many('[role=tab]').forEach((a,i)=>{hit(a,()=>{tab=i;show(true)});on(a,'keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();tab=1-tab;show(true)}})});show()
monitor();
});