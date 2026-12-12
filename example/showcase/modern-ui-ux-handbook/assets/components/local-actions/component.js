TeachInteractive.register('local-actions',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"row pair\"><button class=\"hot\" data-part=\"save\">保存</button><button class=\"hot\" data-part=\"drop\" aria-label=\"更多保存操作\" aria-expanded=\"false\">⌄</button></div><div data-part=\"extra\" hidden><button data-part=\"more\">另存副本</button></div><label>形状 <select data-part=\"corner\"><option>圆角</option><option>胶囊</option><option>直角</option></select></label><label>外观 <select data-part=\"weight\"><option>主要</option><option>描边</option><option>危险操作示意</option></select></label>";reset.hidden=scene.hidden=false;out.textContent=''
  let n=0;function menu(y){q('extra').hidden=!y;q('drop').setAttribute('aria-expanded',y)}
click('save',()=>{menu(false);say('原草稿已保存 '+ ++n+' 次。')});click('drop',()=>{menu(q('extra').hidden);say('保存次数仍是 '+n+'。')});click('more',()=>{menu(false);say('新建副本，原稿保持不变。')})
input('corner',()=>scene.querySelector('.pair').style.borderRadius=['10px','32px','0'][q('corner').selectedIndex]);input('weight',()=>scene.querySelector('.pair').dataset.w=q('weight').selectedIndex)
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
