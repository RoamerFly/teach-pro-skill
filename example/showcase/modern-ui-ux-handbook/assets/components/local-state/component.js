TeachInteractive.register('local-state', (root,c)=>{
'use strict';
const original=root.innerHTML, q=c.find, el=k=>q('[data-k="'+k+'"]'), val=k=>el(k).value, num=k=>+val(k), yes=k=>el(k).checked, txt=(k,t)=>el(k).textContent=t, msg=t=>txt('status',t), on=(k,e,f)=>c.listen(typeof k==='string'?el(k):k,e,f), hit=(k,f)=>on(k,'click',f), many=s=>Array.from(root.querySelectorAll(s)), reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const describe=t=>{el('text').value="用原生按钮提交；焦点、按压、悬停独立，忙碌时 aria-disabled 并拦截。取消指针不提交，结果到达才标成功。"+' 当前设定：'+t; txt('notice','')};
const monitor=()=>many('input[type=range]').forEach(e=>{let out=el(e.dataset.k+'V');if(out)out.textContent=e.value});
on(root,'input',monitor);
hit('spec',()=>{let a=el('drawer');a.hidden=!a.hidden;txt('spec',a.hidden?'查看开发规格 ↗':'收起规格 ↑')});
hit('copy',async()=>{const a=el('text'),s=a.value;try{await navigator.clipboard.writeText(s);if(a.value===s)txt('notice','已复制')}catch{a.focus();a.select();txt('notice','已选中，请用 Ctrl / ⌘ + C 复制')}});
let clear=()=>{};
hit('reset',()=>{clear();TeachInteractive.destroy(root);TeachInteractive.mount(root);el('reset').focus({preventScroll:true})});
c.cleanup(()=>{many('dialog[open]').forEach(x=>x.close());root.innerHTML=original});

let a=el('go'),n=0,t,busy=false,result='就绪',anim
function draw(){for(let k of ['hover','press','focus','busy'])el(k).classList.toggle('lit',k==='busy'?busy:a.classList.contains(k));a.disabled=yes('off');a.setAttribute('aria-disabled',busy||a.disabled);txt('status','请求 '+n+' · '+(a.disabled?'禁用':result));q('button.hot span').textContent=busy?'等待…':result==='失败'?'重试':'运行';describe(el('status').textContent)}
for(let [e,k,v] of [['pointerenter','hover',1],['pointerleave','hover',0],['focus','focus',1],['blur','focus',0],['pointerdown','press',1],['pointercancel','press',0],['pointerup','press',0],['pointerleave','press',0],['blur','press',0],['keydown','press',1],['keyup','press',0]])on(a,e,x=>{if(e.startsWith('key')&&![' ','Enter'].includes(x.key))return;a.classList.toggle(k,!!v&&(k!=='press'||(!busy&&!a.disabled)));draw()})
hit(a,e=>{if(busy||a.disabled)return;let fail=yes('fail');busy=true;n++;result='等待';draw();if(!reduced()){let i=q('.art i'),r=a.getBoundingClientRect();i.style.left=(e.detail?e.clientX-r.left:r.width/2)+'px';i.style.top=(e.detail?e.clientY-r.top:r.height/2)+'px';anim=i.animate([{transform:'scale(0)',opacity:.8},{transform:'scale(28)',opacity:0}],450)}
t=setTimeout(()=>{busy=false;result=fail?'失败':'成功';draw()},1250)})
on('off','change',draw);c.cleanup(()=>{clearTimeout(t);anim?.cancel()});draw()
monitor();
});