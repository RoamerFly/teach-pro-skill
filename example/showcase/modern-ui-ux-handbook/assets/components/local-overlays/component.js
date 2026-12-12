TeachInteractive.register('local-overlays',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<span class=\"tt\"><button data-part=\"info\" aria-label=\"文件信息\">ⓘ</button><span>相册中有 3 张图</span></span><button data-part=\"menu\" aria-expanded=\"false\">更多 ⋯</button><div data-part=\"pop\" hidden><button data-part=\"erase\">清空相册</button></div><dialog aria-label=\"清空确认\" data-part=\"modal\"><strong>清空这 3 张图？</strong><div class=\"row\"><button data-part=\"cancel\" autofocus>取消</button><button data-part=\"ok\">确认清空</button></div></dialog>";reset.hidden=scene.hidden=false;out.textContent=''
  click('info',()=>say('相册共 3 张图。这是演示文件。'));click('menu',()=>{q('pop').hidden=!q('pop').hidden;q('menu').setAttribute('aria-expanded',!q('pop').hidden);say(q('pop').hidden?'已收起':'选择操作。')});click('erase',()=>{q('modal').returnValue='';q('modal').showModal()});click('cancel',()=>q('modal').close('cancel'));click('ok',()=>q('modal').close('ok'));q('modal').onclose=()=>{if(q('modal').returnValue==='ok'){say('演示相册已清空。');q('erase').disabled=q('info').disabled=true;q('menu').focus()}else{say('已取消，保留 3 张图。');q('erase').focus()}}
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
