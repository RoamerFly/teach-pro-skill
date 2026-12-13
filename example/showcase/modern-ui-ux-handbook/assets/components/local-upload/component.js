TeachInteractive.register('local-upload',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"poster\" data-part=\"poster\"></div><button data-part=\"choose\">换一张</button><button data-part=\"save\">保存封面</button><button data-part=\"cancel\">取消</button>";reset.hidden=scene.hidden=false;out.textContent=''
  let current=0,preview=0;function show(){q('poster').style.filter='hue-rotate('+preview*90+'deg)';q('poster').textContent='预览 '+(preview+1);say('当前封面 '+(current+1)+'，预览 '+(preview+1))}click('choose',()=>{preview=(preview+1)%3;show()});click('save',()=>{current=preview;show()});click('cancel',()=>{preview=current;show()});show()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})