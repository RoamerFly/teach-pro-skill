(()=>{
const bar=document.querySelector('.findbar');if(!bar)return;
const a=bar.querySelector('input'),b=bar.querySelector('select'),out=bar.querySelector('output');
function update(){
 let n=0;
 document.querySelectorAll('.shelf').forEach(s=>{
 let count=0;
 s.querySelectorAll('.item').forEach(x=>{
 const terms=[s.dataset.topic,x.dataset.tags,x.textContent].join(' ').toLowerCase()
 x.hidden=Boolean(b.value&&s.dataset.topic!==b.value)||!a.value.trim().toLowerCase().split(/\s+/).every(t=>terms.includes(t));
 if(!x.hidden)count++;
 });
 s.hidden=!count;n+=count
 });
 out.textContent=n?n+' 条':'没有匹配项，试试更短的关键词'
}
function reset(){a.value='';b.value='';update()}
bar.hidden=false;bar.addEventListener('input',update);bar.querySelector('button').onclick=()=>{reset();a.focus()};
document.querySelectorAll('a[href^="#entry-"]').forEach(x=>x.addEventListener('click',reset));
window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#entry-'))reset()});update();
document.querySelectorAll('.copybtn').forEach(btn=>{
 btn.hidden=false;btn.onclick=async()=>{
 const t=btn.parentNode.querySelector('.copytext'),note=btn.nextElementSibling;
 try{await navigator.clipboard.writeText(t.textContent);note.textContent='已复制'}
 catch{const r=document.createRange();r.selectNodeContents(t);const s=getSelection();s.removeAllRanges();s.addRange(r);note.textContent='已选中，用 Ctrl / ⌘ + C 复制'}
 }
})
})();
