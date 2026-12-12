TeachInteractive.register('local-desktop', (root,c)=>{
'use strict';
const original=root.innerHTML, q=c.find, el=k=>q('[data-k="'+k+'"]'), val=k=>el(k).value, num=k=>+val(k), yes=k=>el(k).checked, txt=(k,t)=>el(k).textContent=t, msg=t=>txt('status',t), on=(k,e,f)=>c.listen(typeof k==='string'?el(k):k,e,f), hit=(k,f)=>on(k,'click',f), many=s=>Array.from(root.querySelectorAll(s)), reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const describe=t=>{el('text').value="实现窗口关闭策略 Ask / Tray / Quit。取消不保存，确认才记忆；退出前处理草稿与本地任务。隐藏可恢复，无托盘退回最小化。Esc 取消，设置随时重置。"+' 当前设定：'+t; txt('notice','')};
const monitor=()=>many('input[type=range]').forEach(e=>{let out=el(e.dataset.k+'V');if(out)out.textContent=e.value});
on(root,'input',monitor);
hit('spec',()=>{let a=el('drawer');a.hidden=!a.hidden;txt('spec',a.hidden?'查看开发规格 ↗':'收起规格 ↑')});
hit('copy',async()=>{const a=el('text'),s=a.value;try{await navigator.clipboard.writeText(s);if(a.value===s)txt('notice','已复制')}catch{a.focus();a.select();txt('notice','已选中，请用 Ctrl / ⌘ + C 复制')}});
let clear=()=>{};
hit('reset',()=>{clear();TeachInteractive.destroy(root);TeachInteractive.mount(root);el('reset').focus({preventScroll:true})});
c.cleanup(()=>{many('dialog[open]').forEach(x=>x.close());root.innerHTML=original});

let key='teach:modern-ui-ux-handbook:desktop:v1:'+root.id,policy=0,state=0,running=false,dlg=el('dlg'),pending=null,storage=true
try{let p=Number(localStorage.getItem(key));if([0,1,2].includes(p))policy=p}catch{storage=false}
function save(p){policy=p;try{localStorage.setItem(key,String(p));storage=localStorage.getItem(key)===String(p)}catch{storage=false}}
clear=()=>save(0)
function draw(){el('policy').selectedIndex=policy;el('win').hidden=state!==0;el('restore').hidden=state!==1&&state!==2;el('start').hidden=state!==3;txt('restore',state===1?'任务栏还原':'托盘恢复');txt('task',running?'停止任务':'启动任务')
txt('signals',['窗口可见','最小化','托盘隐藏','窗口关闭'][state]+'　/　进程'+(state===3?'退出':'运行')+'　/　任务'+(running?'运行':'停止')+(yes('dirty')?'　/　草稿未保存':''))
msg('策略 · '+val('policy')+(storage?'':'（存储不可用，仅本页）'));describe(el('status').textContent+'；'+el('signals').textContent)}
function end(){if(pending)save(pending);pending=null;running=false;el('dirty').checked=false;state=3;dlg.close();draw();el('start').focus()}
function ask(risk){el('choice').hidden=risk;el('confirm').hidden=!risk;txt('question',risk?'退出将停止本地任务并丢弃未保存内容。':'关闭时怎么做？');if(!dlg.open)dlg.showModal();el('cancel').focus()}
function quit(){if(running||yes('dirty'))ask(true);else end()}
function hide(){state=2;dlg.close();draw();el('restore').focus()}
function cancel(){pending=null;dlg.close();el('close').focus()}
hit('set',()=>{save(el('policy').selectedIndex);draw()});hit('forget',()=>{save(0);draw()});hit('task',()=>{running=!running;draw()});on('dirty','change',draw)
hit('min',()=>{state=1;draw();el('restore').focus()});hit('restore',()=>{state=0;draw();el('close').focus()});hit('start',()=>{state=0;draw();el('task').focus()})
hit('close',()=>{pending=null;el('remember').checked=false;if(policy===1)hide();else if(policy===2)quit();else ask(false)})
hit('tray',()=>{if(yes('remember'))save(1);hide()});hit('quit',()=>{pending=yes('remember')?2:null;quit()});hit('confirm',end);hit('cancel',cancel);on(dlg,'cancel',e=>{e.preventDefault();cancel()})
on(dlg,'keydown',e=>{if(e.key==='Tab'){let a=[...dlg.querySelectorAll('input,button')].filter(x=>x.getClientRects().length);e.preventDefault();a[(a.indexOf(document.activeElement)+(e.shiftKey?-1:1)+a.length)%a.length].focus()}});draw()
monitor();
});