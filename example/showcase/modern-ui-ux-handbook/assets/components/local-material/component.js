TeachInteractive.register('local-material', (root,c)=>{
'use strict';
const original=root.innerHTML, q=c.find, el=k=>q('[data-k="'+k+'"]'), val=k=>el(k).value, num=k=>+val(k), yes=k=>el(k).checked, txt=(k,t)=>el(k).textContent=t, msg=t=>txt('status',t), on=(k,e,f)=>c.listen(typeof k==='string'?el(k):k,e,f), hit=(k,f)=>on(k,'click',f), many=s=>Array.from(root.querySelectorAll(s)), reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const describe=t=>{el('text').value="相同信息切换表面材质。模糊只处理背景，文字不透明。复杂背景和滤镜不可用时退回实色。"+' 当前设定：'+t; txt('notice','')};
const monitor=()=>many('input[type=range]').forEach(e=>{let out=el(e.dataset.k+'V');if(out)out.textContent=e.value});
on(root,'input',monitor);
hit('spec',()=>{let a=el('drawer');a.hidden=!a.hidden;txt('spec',a.hidden?'查看开发规格 ↗':'收起规格 ↑')});
hit('copy',async()=>{const a=el('text'),s=a.value;try{await navigator.clipboard.writeText(s);if(a.value===s)txt('notice','已复制')}catch{a.focus();a.select();txt('notice','已选中，请用 Ctrl / ⌘ + C 复制')}});
let clear=()=>{};
hit('reset',()=>{clear();TeachInteractive.destroy(root);TeachInteractive.mount(root);el('reset').focus({preventScroll:true})});
c.cleanup(()=>{many('dialog[open]').forEach(x=>x.close());root.innerHTML=original});

function draw(){let a=q('.art'),t=el('style').selectedIndex;a.dataset.mat=t;a.style.setProperty('--pos',val('pos')+'%');let card=q('article');card.style.backgroundColor=t?'':'rgba(255,255,255,'+num('opacity')/100+')';if(!t&&!CSS.supports('backdrop-filter','blur(1px)'))card.style.backgroundColor='white';card.style.backdropFilter=t?'':'blur('+val('blur')+'px)'
for(let k of ['blur','opacity'])el(k).disabled=t!==0
msg(t?'固定表面 · 同一任务':'CSS 背景采样 · 无折射');describe(val('style')+(t?'':'，覆盖 '+val('opacity')+'%，模糊 '+val('blur')+'px')+'，背景位置 '+val('pos')+'%')}
on(root,'input',draw);draw()
monitor();
});