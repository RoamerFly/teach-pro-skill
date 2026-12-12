TeachInteractive.register('local-layout', (root,c)=>{
'use strict';
const original=root.innerHTML, q=c.find, el=k=>q('[data-k="'+k+'"]'), val=k=>el(k).value, num=k=>+val(k), yes=k=>el(k).checked, txt=(k,t)=>el(k).textContent=t, msg=t=>txt('status',t), on=(k,e,f)=>c.listen(typeof k==='string'?el(k):k,e,f), hit=(k,f)=>on(k,'click',f), many=s=>Array.from(root.querySelectorAll(s)), reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const describe=t=>{el('text').value="实现主从布局，按容器净宽重排，保留选中项。缩放时不能挤掉正文，宽数据行单独横向滚动。"+' 当前设定：'+t; txt('notice','')};
const monitor=()=>many('input[type=range]').forEach(e=>{let out=el(e.dataset.k+'V');if(out)out.textContent=e.value});
on(root,'input',monitor);
hit('spec',()=>{let a=el('drawer');a.hidden=!a.hidden;txt('spec',a.hidden?'查看开发规格 ↗':'收起规格 ↑')});
hit('copy',async()=>{const a=el('text'),s=a.value;try{await navigator.clipboard.writeText(s);if(a.value===s)txt('notice','已复制')}catch{a.focus();a.select();txt('notice','已选中，请用 Ctrl / ⌘ + C 复制')}});
let clear=()=>{};
hit('reset',()=>{clear();TeachInteractive.destroy(root);TeachInteractive.mount(root);el('reset').focus({preventScroll:true})});
c.cleanup(()=>{many('dialog[open]').forEach(x=>x.close());root.innerHTML=original});

let a=q('.mock')
function draw(){a.style.width=val('width')+'px';let w=a.clientWidth,g=num('gap'),min=(el('mode').selectedIndex?700:560)+g; a.style.gap=g+'px';a.style.gridTemplateColumns=w>=min?(el('mode').selectedIndex?'minmax(0,1fr) minmax(0,1fr)':'190px minmax(0,1fr)'):'minmax(0,1fr)';msg('实宽 '+w+' / 阈值 '+min+' px · '+(w>=min?'并排':'堆叠'));describe(val('mode')+'，间隙 '+g+'px，'+el('status').textContent)}
let ro=new ResizeObserver(draw);ro.observe(a);c.cleanup(()=>ro.disconnect());on(root,'input',draw);draw()
monitor();
});