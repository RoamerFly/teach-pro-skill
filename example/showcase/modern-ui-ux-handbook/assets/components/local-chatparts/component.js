TeachInteractive.register('local-chatparts',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"win\" data-part=\"thread\">设计讨论 · 青色用于主要操作</div><button data-part=\"star\">收藏消息</button><button data-part=\"archive\">归档会话</button>";reset.hidden=scene.hidden=false;out.textContent=''
  let star=false,arch=false;function draw(){q('thread').hidden=arch;q('star').disabled=arch;q('star').textContent=star?'取消收藏':'收藏消息';q('archive').textContent=arch?'恢复会话':'归档会话';say((arch?'已归档':'会话可见')+'，收藏 '+(star?'1 条 · 青色用于主要操作':'0 条'))}click('star',()=>{star=!star;draw()});click('archive',()=>{arch=!arch;draw()});draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})