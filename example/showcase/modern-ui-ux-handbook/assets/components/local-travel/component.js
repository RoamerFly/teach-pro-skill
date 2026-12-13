TeachInteractive.register('local-travel',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<span>📌 参考</span><b>正文</b><button data-part=\"close\">附录 ×</button><button data-part=\"recover\" disabled>恢复关闭的标签</button>";reset.hidden=scene.hidden=false;out.textContent=''
  function show(x){q('close').hidden=x;q('recover').disabled=!x;say(x?'已关闭附录。正文内容保持不变。':'附录已恢复到原位置。')}click('close',()=>show(true));click('recover',()=>show(false))

 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})