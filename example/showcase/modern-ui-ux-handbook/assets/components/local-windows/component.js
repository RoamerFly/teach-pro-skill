TeachInteractive.register('local-windows',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"win\" data-part=\"one\">主屏　时间线 <b data-part=\"screen\">预览</b></div><div class=\"win\" data-part=\"two\">副屏　</div><button data-part=\"pop\">拆出预览</button><button data-part=\"unplug\">断开副屏</button>";reset.hidden=scene.hidden=false;out.textContent=''
  function move(v){q(v?'two':'one').append(q('screen'));q('pop').textContent=v?'停靠回主屏':'拆出预览';say(v?'预览现在位于副屏。':'预览已回到主屏。')}click('pop',()=>move(q('screen').parentNode===q('one')));click('unplug',()=>{move(false);q('two').hidden=true;q('pop').disabled=q('unplug').disabled=true})

 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})