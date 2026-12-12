TeachInteractive.register('local-inclusive',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div data-part=\"demo\" class=\"row\"><button class=\"hot\">新建</button><button class=\"hot\">预览</button><button class=\"hot\">分享</button></div><label>强调色 <select data-part=\"theme\"><option>海蓝</option><option>深紫</option></select></label><label><input data-part=\"compact\" type=\"checkbox\"> 紧凑</label>";reset.hidden=scene.hidden=false;out.textContent=''
  function see(){q('demo').style.setProperty('--spot',q('theme').selectedIndex?'#7245a6':'#166295');q('demo').style.gap=q('compact').checked?'4px':'18px';say('三个按钮共享'+q('theme').value+'色，间距 '+q('demo').style.gap)}
for(let el of q('demo').children){el.onfocus=()=>say('当前焦点 · '+el.textContent);el.onclick=()=>say('已触发 · '+el.textContent)}input('theme',see);input('compact',see);see()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
