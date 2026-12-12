TeachInteractive.register('local-brief', (root,c)=>{
'use strict';
const original=root.innerHTML, q=c.find, el=k=>q('[data-k="'+k+'"]'), val=k=>el(k).value, num=k=>+val(k), yes=k=>el(k).checked, txt=(k,t)=>el(k).textContent=t, msg=t=>txt('status',t), on=(k,e,f)=>c.listen(typeof k==='string'?el(k):k,e,f), hit=(k,f)=>on(k,'click',f), many=s=>Array.from(root.querySelectorAll(s)), reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const describe=t=>{el('text').value="为三段访谈设计桌面摘要工作台。列表与详情在窄窗堆叠。原生运行按钮按压缩至 96%，90ms 缓出、160ms 恢复，减弱动效直接换色。运行可停止，分段显示草稿，待审展示差异并允许拒绝。授权绑定请求和原版本。重复提交无效，取消后迟到块不得覆盖旧稿。用键盘走通创建、停止、批准和关窗恢复。"+' 当前设定：'+t; txt('notice','')};
const monitor=()=>many('input[type=range]').forEach(e=>{let out=el(e.dataset.k+'V');if(out)out.textContent=e.value});
on(root,'input',monitor);
hit('spec',()=>{let a=el('drawer');a.hidden=!a.hidden;txt('spec',a.hidden?'查看开发规格 ↗':'收起规格 ↑')});
hit('copy',async()=>{const a=el('text'),s=a.value;try{await navigator.clipboard.writeText(s);if(a.value===s)txt('notice','已复制')}catch{a.focus();a.select();txt('notice','已选中，请用 Ctrl / ⌘ + C 复制')}});
let clear=()=>{};
hit('reset',()=>{clear();TeachInteractive.destroy(root);TeachInteractive.mount(root);el('reset').focus({preventScroll:true})});
c.cleanup(()=>{many('dialog[open]').forEach(x=>x.close());root.innerHTML=original});

let final=!!el('create'),name=final?'':'春季访谈',state=final?'请创建项目':'就绪',timer,n=0,version=1,saved='原稿 · 整理访谈',draft='',history=[],closed=false
const running=()=>state==='运行中',review=()=>state==='待审批'
function draw(){let locked=running()||review();el('go').disabled=locked||!name;el('stop').disabled=!running();el('approve').disabled=el('deny').disabled=!review()
txt('project',name||'未命名');txt('go',n?'重新生成':'运行');txt('saved','v'+version+'　'+saved);txt('draft',draft||'尚无内容');txt('log',history.slice(-3).join('　/　'))
if(final){el('create').disabled=!!name||closed;el('resume').hidden=!closed;el('board').hidden=closed;el('close').disabled=el('pref').disabled=closed;el('name').disabled=!!name||closed}
msg((closed?'窗口已隐藏或退出 · ':'')+'任务 '+n+' · '+state);describe('项目 '+name+'，成果 v'+version+'，'+state+(final?'，关闭到'+val('pref'):'（模拟）'))}
function finish(s){clearInterval(timer);state=s;history.push('#'+n+' '+s);draw();el('go').focus({preventScroll:true})}
hit('go',()=>{let id=++n,parts=['访谈显示，','同学们习惯','从搜索入口','查找旧稿。','建议保留','最近关键词。'],i=0;draft='';state='运行中';draw();el('stop').focus({preventScroll:true});timer=setInterval(()=>{if(n!==id||!running())return;draft+=parts[i++];if(i===parts.length){state='待审批';clearInterval(timer);if(document.activeElement===el('stop')){draw();el('approve').focus({preventScroll:true})}}draw()},260)})
hit('stop',()=>finish('已取消'));hit('deny',()=>finish('已拒绝'));hit('approve',()=>{if(review()){saved=draft;version++;finish('已完成')}})
if(final){hit('create',()=>{name=val('name').trim();state=name?'就绪':'请填写项目名';draw()});on('pref','change',draw);hit('close',()=>{if(el('pref').selectedIndex){if((running()||review())&&!confirm('模拟退出将停止任务，是否继续？'))return;if(running()||review())finish('已取消');txt('resume','重新启动')}else txt('resume','托盘恢复');closed=true;draw();el('resume').focus()});hit('resume',()=>{closed=false;draw();el('close').focus()})}draw();c.cleanup(()=>clearInterval(timer))
monitor();
});