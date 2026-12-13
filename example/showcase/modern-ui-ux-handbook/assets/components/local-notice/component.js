TeachInteractive.register('local-notice',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label><input type=\"checkbox\" data-part=\"only\" checked>仅提及</label><label><input type=\"checkbox\" data-part=\"mute\">免打扰</label><button data-part=\"common\">普通消息</button><button data-part=\"mention\">@我</button>";reset.hidden=scene.hidden=false;out.textContent=''
  let total=0,alerts=0;function send(at){total++;if(!q('mute').checked&&(at||!q('only').checked))alerts++;say('记录 '+total+' 条，弹窗 '+alerts+' 次')}click('common',()=>send(false));click('mention',()=>send(true))
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})