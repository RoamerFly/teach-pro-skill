TeachInteractive.register('local-interrupt',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<span data-part=\"coach\">裁剪在工具栏 <button data-part=\"skip\">跳过</button></span><button data-part=\"quit\">放弃修改</button><dialog data-part=\"confirm\" aria-label=\"确认操作\">放弃本次裁剪？<button data-part=\"keep\" autofocus>继续编辑</button><button data-part=\"leave\">放弃裁剪</button></dialog>";reset.hidden=scene.hidden=false;out.textContent=''
  click('skip',()=>{q('coach').hidden=true;say('提示已关闭，你可以继续编辑。')});click('quit',()=>q('confirm').showModal());click('keep',()=>q('confirm').close('stay'));click('leave',()=>q('confirm').close('discard'));q('confirm').oncancel=()=>q('confirm').returnValue='stay';q('confirm').onclose=()=>say(q('confirm').returnValue==='discard'?'裁剪已撤销。':'已保留本次裁剪。')

 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})