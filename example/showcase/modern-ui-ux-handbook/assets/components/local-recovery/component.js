TeachInteractive.register('local-recovery', (root,c)=>{
'use strict';
const original=root.innerHTML, q=c.find, el=k=>q('[data-k="'+k+'"]'), val=k=>el(k).value, num=k=>+val(k), yes=k=>el(k).checked, txt=(k,t)=>el(k).textContent=t, msg=t=>txt('status',t), on=(k,e,f)=>c.listen(typeof k==='string'?el(k):k,e,f), hit=(k,f)=>on(k,'click',f), many=s=>Array.from(root.querySelectorAll(s)), reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const describe=t=>{el('text').value="提交前校验名称，按请求标识保存快照。失败保留草稿，重试需去重。取消后迟到响应失效，已确认结果提供撤销、重做。"+' 当前设定：'+t; txt('notice','')};
const monitor=()=>many('input[type=range]').forEach(e=>{let out=el(e.dataset.k+'V');if(out)out.textContent=e.value});
on(root,'input',monitor);
hit('spec',()=>{let a=el('drawer');a.hidden=!a.hidden;txt('spec',a.hidden?'查看开发规格 ↗':'收起规格 ↑')});
hit('copy',async()=>{const a=el('text'),s=a.value;try{await navigator.clipboard.writeText(s);if(a.value===s)txt('notice','已复制')}catch{a.focus();a.select();txt('notice','已选中，请用 Ctrl / ⌘ + C 复制')}});
let clear=()=>{};
hit('reset',()=>{clear();TeachInteractive.destroy(root);TeachInteractive.mount(root);el('reset').focus({preventScroll:true})});
c.cleanup(()=>{many('dialog[open]').forEach(x=>x.close());root.innerHTML=original});

let list=[''],i=0,token=0,busy=false,result='就绪',t
function draw(){let draft=val('draft').trim();txt('saved',list[i]||'空');txt('info',!draft?'名称不能为空':draft===list[i]?'与草稿一致':'草稿有未保存更改')
el('save').disabled=busy||!draft||draft===list[i];el('cancel').disabled=!busy;el('undo').disabled=busy||!i;el('redo').disabled=busy||i===list.length-1;txt('save',result==='写入失败'?'重试':'保存');msg(result);describe('已确认版本 '+i+'，'+result)}
hit('save',()=>{let id=++token,x=val('draft').trim(),fail=yes('fail');busy=true;result='等待模拟响应';draw()
t=setTimeout(()=>{if(token!==id)return;busy=false;if(fail){result='写入失败';el('fail').checked=false}else{list.splice(++i,Infinity,x);result='写入成功'}draw()},1100)})
on('draft','input',draw);hit('cancel',()=>{token++;clearTimeout(t);busy=false;result='已取消';draw()})
for(let [k,d] of [['undo',-1],['redo',1]])hit(k,()=>{i+=d;result=d<0?'已撤销 · 草稿保留':'已重做 · 草稿保留';draw()});draw();c.cleanup(()=>clearTimeout(t))
monitor();
});