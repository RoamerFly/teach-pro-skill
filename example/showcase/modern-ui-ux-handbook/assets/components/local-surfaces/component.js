TeachInteractive.register('local-surfaces',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"poster\" data-part=\"cover\"><strong>AMBIENT</strong><div data-part=\"lyric\">沿着河流，听风慢慢吹</div></div><select aria-label=\"材质\" data-part=\"surface\"><option>毛玻璃</option><option>透明薄层</option><option>扁平实色</option><option>硬边投影</option></select><button data-part=\"light\">切换封面</button>";reset.hidden=scene.hidden=false;out.textContent=''
  function see(){let i=q('surface').selectedIndex;q('lyric').dataset.s=i;say(['背景的细节化开，色块仍透过来。','轮廓和文字一起透过，注意是否干扰阅读。','背景不透出，文字对比稳定。','实线框加硬阴影，面板边界更突出。'][i])}
input('surface',see);click('light',()=>{q('cover').classList.toggle('bright');see()});see()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
