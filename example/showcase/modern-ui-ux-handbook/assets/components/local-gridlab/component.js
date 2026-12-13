TeachInteractive.register('local-gridlab',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>容器宽度<input type=\"range\" min=\"180\" max=\"620\" value=\"530\" data-part=\"width\"></label><div data-part=\"grid\" class=\"tile-grid\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  for(let x of '六张不同封面') {let b=document.createElement('span');b.textContent=x;q('grid').append(b)}function draw(){let g=q('grid');g.style.width=q('width').value+'px';say('当前每行 '+getComputedStyle(g).gridTemplateColumns.split(' ').length+' 列')}input('width',draw);draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})