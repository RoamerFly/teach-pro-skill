TeachInteractive.register('local-styles',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<select data-part=\"style\" aria-label=\"卡片风格\"><option>极简</option><option>黏土</option><option>像素</option><option>复古未来</option><option>编辑排版</option></select><div data-part=\"cover\" class=\"album\">Morning 08</div>";reset.hidden=scene.hidden=false;out.textContent=''
  function draw(){q('cover').dataset.look=q('style').selectedIndex;say(q('style').value+' · '+['留白与细线','软圆角和内高光','阶梯边与硬影','网格与霓虹','衬线字与横线'][q('style').selectedIndex])}input('style',draw);draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})