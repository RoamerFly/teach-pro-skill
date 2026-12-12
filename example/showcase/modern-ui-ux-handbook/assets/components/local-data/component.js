TeachInteractive.register('local-data', (root,c)=>{
'use strict';
const original=root.innerHTML, q=c.find, el=k=>q('[data-k="'+k+'"]'), val=k=>el(k).value, num=k=>+val(k), yes=k=>el(k).checked, txt=(k,t)=>el(k).textContent=t, msg=t=>txt('status',t), on=(k,e,f)=>c.listen(typeof k==='string'?el(k):k,e,f), hit=(k,f)=>on(k,'click',f), many=s=>Array.from(root.querySelectorAll(s)), reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const describe=t=>{el('text').value="用原生表格展示文件。按标识选择，切换筛选后只允许对可见项目批量归档。空结果给出清除入口。"+' 当前设定：'+t; txt('notice','')};
const monitor=()=>many('input[type=range]').forEach(e=>{let out=el(e.dataset.k+'V');if(out)out.textContent=e.value});
on(root,'input',monitor);
hit('spec',()=>{let a=el('drawer');a.hidden=!a.hidden;txt('spec',a.hidden?'查看开发规格 ↗':'收起规格 ↑')});
hit('copy',async()=>{const a=el('text'),s=a.value;try{await navigator.clipboard.writeText(s);if(a.value===s)txt('notice','已复制')}catch{a.focus();a.select();txt('notice','已选中，请用 Ctrl / ⌘ + C 复制')}});
let clear=()=>{};
hit('reset',()=>{clear();TeachInteractive.destroy(root);TeachInteractive.mount(root);el('reset').focus({preventScroll:true})});
c.cleanup(()=>{many('dialog[open]').forEach(x=>x.close());root.innerHTML=original});

let items=['访谈','校园','排版','片尾'].map((n,i)=>({n,size:[9,2,14,5][i],s:i===1?'已归档':'编辑中',v:false})),dir=1
function draw(){let rows=items.filter(x=>x.n.includes(val('query'))&&(!el('filter').selectedIndex||x.s===val('filter'))).sort((a,b)=>dir*(a.size-b.size))
items.filter(x=>!rows.includes(x)).forEach(x=>x.v=false)
q('tbody').innerHTML=rows.map(x=>'<tr><td><label><input type="checkbox" data-i="'+items.indexOf(x)+'" '+(x.v?'checked':'')+'> '+x.n+'</label></td><td>'+x.size+'</td><td>'+x.s+'</td></tr>').join('')
txt('order',dir===1?'改为从大到小':'改为从小到大');count()}
function count(){let n=items.filter(x=>x.v).length;el('archive').disabled=!items.some(x=>x.v&&x.s==='编辑中');msg(q('tbody').children.length?'可见 '+q('tbody').children.length+' · 选中 '+n:'没有结果，请清空筛选');describe(val('filter')+'，'+(dir===1?'升序':'降序')+'，选中 '+n+' 项')}
on(q('tbody'),'change',e=>{items[+e.target.dataset.i].v=e.target.checked;count()})
on('query','input',draw);on('filter','change',draw);hit('order',()=>{dir=-dir;draw()});hit('clear',()=>{el('filter').selectedIndex=0;el('query').value='';draw()});hit('archive',()=>{items.forEach(x=>{if(x.v)x.s='已归档';x.v=false});draw()});draw()
monitor();
});