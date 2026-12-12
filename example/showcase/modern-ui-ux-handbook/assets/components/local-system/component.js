TeachInteractive.register('local-system', (root,c)=>{
'use strict';
const original=root.innerHTML, q=c.find, el=k=>q('[data-k="'+k+'"]'), val=k=>el(k).value, num=k=>+val(k), yes=k=>el(k).checked, txt=(k,t)=>el(k).textContent=t, msg=t=>txt('status',t), on=(k,e,f)=>c.listen(typeof k==='string'?el(k):k,e,f), hit=(k,f)=>on(k,'click',f), many=s=>Array.from(root.querySelectorAll(s)), reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const describe=t=>{el('text').value="用语义令牌联动主操作、选中标尺和焦点环，危险操作单独设色。保留文字标签并测试 Tab 焦点。"+' 当前设定：'+t; txt('notice','')};
const monitor=()=>many('input[type=range]').forEach(e=>{let out=el(e.dataset.k+'V');if(out)out.textContent=e.value});
on(root,'input',monitor);
hit('spec',()=>{let a=el('drawer');a.hidden=!a.hidden;txt('spec',a.hidden?'查看开发规格 ↗':'收起规格 ↑')});
hit('copy',async()=>{const a=el('text'),s=a.value;try{await navigator.clipboard.writeText(s);if(a.value===s)txt('notice','已复制')}catch{a.focus();a.select();txt('notice','已选中，请用 Ctrl / ⌘ + C 复制')}});
let clear=()=>{};
hit('reset',()=>{clear();TeachInteractive.destroy(root);TeachInteractive.mount(root);el('reset').focus({preventScroll:true})});
c.cleanup(()=>{many('dialog[open]').forEach(x=>x.close());root.innerHTML=original});

function draw(){let color=['#343fbd','#036450','#742e92'][el('color').selectedIndex],outline=el('variant').selectedIndex;q('.art').style.setProperty('--brand',color)
Object.assign(el('action').style,{background:outline?'white':color,color:outline?color:'white',borderColor:color});msg('actionPrimary → '+val('color')+' '+color);describe(val('variant')+'，'+el('status').textContent)}
hit('action',()=>{txt('chip','✓ 春季访谈 · 预览中')});hit('danger',()=>txt('chip','✓ 春季访谈 · 预览已移除'));on(root,'input',draw);draw()
monitor();
});