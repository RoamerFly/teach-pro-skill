TeachInteractive.register('local-controls', (root,c)=>{
'use strict';
const original=root.innerHTML, q=c.find, el=k=>q('[data-k="'+k+'"]'), val=k=>el(k).value, num=k=>+val(k), yes=k=>el(k).checked, txt=(k,t)=>el(k).textContent=t, msg=t=>txt('status',t), on=(k,e,f)=>c.listen(typeof k==='string'?el(k):k,e,f), hit=(k,f)=>on(k,'click',f), many=s=>Array.from(root.querySelectorAll(s)), reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const describe=t=>{el('text').value="开关立即生效并暴露 aria-checked。反复切换取消残余动画。范围 10 至 90，步长 5，键盘与读数一致。导出条件仅在确认时应用。"+' 当前设定：'+t; txt('notice','')};
const monitor=()=>many('input[type=range]').forEach(e=>{let out=el(e.dataset.k+'V');if(out)out.textContent=e.value});
on(root,'input',monitor);
hit('spec',()=>{let a=el('drawer');a.hidden=!a.hidden;txt('spec',a.hidden?'查看开发规格 ↗':'收起规格 ↑')});
hit('copy',async()=>{const a=el('text'),s=a.value;try{await navigator.clipboard.writeText(s);if(a.value===s)txt('notice','已复制')}catch{a.focus();a.select();txt('notice','已选中，请用 Ctrl / ⌘ + C 复制')}});
let clear=()=>{};
hit('reset',()=>{clear();TeachInteractive.destroy(root);TeachInteractive.mount(root);el('reset').focus({preventScroll:true})});
c.cleanup(()=>{many('dialog[open]').forEach(x=>x.close());root.innerHTML=original});

let a=el('switch'),ball=q('i'),saved='待确认',anim
function draw(){let v=a.getAttribute('aria-checked')==='true';txt('bool','自动保存 · '+(v?'开':'关'));if(num('lo')>num('hi')){if(document.activeElement===el('hi'))el('hi').value=val('lo');else el('lo').value=val('hi');monitor()}Object.assign(q('.interval i').style,{marginLeft:val('lo')+'%',width:(num('hi')-num('lo'))+'%'});msg(val('lo')+'–'+val('hi')+' 秒 · 强度 '+val('amount')+' · 上次导出 '+saved);describe(el('bool').textContent+'，强度 '+val('amount')+'，截取 '+val('lo')+'–'+val('hi')+' 秒，下次附原文 '+yes('raw'))}
hit(a,()=>{let v=a.getAttribute('aria-checked')!=='true',from=getComputedStyle(ball).transform;anim?.cancel();a.setAttribute('aria-checked',v);if(!reduced())anim=ball.animate([{transform:from},{transform:'translateX('+(v?53:-3)+'px) scaleX(1.09)',offset:.68},{transform:'translateX('+(v?50:0)+'px)'}],{duration:310,easing:'ease-out'});draw()})
c.cleanup(()=>anim?.cancel());hit('save',()=>{saved=yes('raw')?'含原文':'仅摘要';draw()});on(root,'input',draw);draw()
monitor();
});