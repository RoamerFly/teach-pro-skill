TeachInteractive.register('local-manipulation',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"wide\" data-part=\"stack\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let items=['照片','标题','说明'],from=-1;function place(a,b){if(a<0||a===b||b<0||b>=items.length)return;items.splice(b,0,...items.splice(a,1));draw();q('stack').children[b].focus()}
function draw(){q('stack').replaceChildren();items.forEach((x,i)=>{let row=document.createElement('div');row.className='sortable';row.tabIndex=-1;row.innerHTML='<span draggable="true">⠿　'+x+'</span>';row.ondragstart=e=>{from=i;e.dataTransfer.setData('text/plain',x)};row.ondragover=e=>{if(from<0)return;e.preventDefault();row.dataset.to=i>from?'down':'up'};row.ondragleave=()=>delete row.dataset.to;row.ondrop=e=>{e.preventDefault();delete row.dataset.to;place(from,i);from=-1};row.ondragend=()=>{from=-1;for(let r of q('stack').children)delete r.dataset.to};q('stack').append(row);for(let j of [-1,1]){let el=document.createElement('button');el.textContent=j<0?'↑':'↓';el.ariaLabel=x+(j<0?'上移':'下移');el.disabled=i+j<0||i+j>=items.length;el.onclick=()=>place(i,i+j);row.append(el)}});say(items.join(' → '))}
draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
