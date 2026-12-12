TeachInteractive.register('local-type', (root,c)=>{
'use strict';
const original=root.innerHTML, q=c.find, el=k=>q('[data-k="'+k+'"]'), val=k=>el(k).value, num=k=>+val(k), yes=k=>el(k).checked, txt=(k,t)=>el(k).textContent=t, msg=t=>txt('status',t), on=(k,e,f)=>c.listen(typeof k==='string'?el(k):k,e,f), hit=(k,f)=>on(k,'click',f), many=s=>Array.from(root.querySelectorAll(s)), reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const describe=t=>{el('text').value="让正文在当前实色表面满足 4.5∶1，并保留成功文字。换主题及放大后重新测量，图标配文字。"+' 当前设定：'+t; txt('notice','')};
const monitor=()=>many('input[type=range]').forEach(e=>{let out=el(e.dataset.k+'V');if(out)out.textContent=e.value});
on(root,'input',monitor);
hit('spec',()=>{let a=el('drawer');a.hidden=!a.hidden;txt('spec',a.hidden?'查看开发规格 ↗':'收起规格 ↑')});
hit('copy',async()=>{const a=el('text'),s=a.value;try{await navigator.clipboard.writeText(s);if(a.value===s)txt('notice','已复制')}catch{a.focus();a.select();txt('notice','已选中，请用 Ctrl / ⌘ + C 复制')}});
let clear=()=>{};
hit('reset',()=>{clear();TeachInteractive.destroy(root);TeachInteractive.mount(root);el('reset').focus({preventScroll:true})});
c.cleanup(()=>{many('dialog[open]').forEach(x=>x.close());root.innerHTML=original});

function draw(){let f=num('ink'),b=num('bg'),L=x=>{let t=x/255;return t<=.04045?t/12.92:((t+.055)/1.055)**2.4},ratio=(L(Math.max(f,b))+.05)/(L(Math.min(f,b))+.05),hex=n=>'#'+n.toString(16).padStart(2,'0').repeat(3)
Object.assign(q('.art').style,{background:hex(b),color:hex(f),fontSize:val('size')+'px'});q('.art b').style.fontWeight=val('weight')
msg(ratio.toFixed(2)+'∶1 · '+(ratio>=4.5?'达到':'低于')+'正常正文门槛');describe(hex(f)+' / '+hex(b)+'，'+val('size')+'px，标题字重 '+val('weight')+'，'+el('status').textContent)}
on(root,'input',draw);draw()
monitor();
});