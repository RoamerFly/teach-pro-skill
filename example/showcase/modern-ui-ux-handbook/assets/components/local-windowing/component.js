TeachInteractive.register('local-windowing',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div data-part=\"win\" class=\"win\">下载器　<button data-part=\"cross\">× 关窗</button></div><div data-part=\"ask\" hidden><button data-part=\"hide\">隐藏到托盘</button> <button data-part=\"quit\">暂停并退出</button> <button data-part=\"stay\">取消</button> <label><input type=\"checkbox\" data-part=\"remember\">记住隐藏</label></div><button hidden data-part=\"tray\">◆ 托盘 · 恢复</button><button data-part=\"tick\">模拟经过一秒</button><button data-part=\"forget\">恢复每次询问</button>";reset.hidden=scene.hidden=false;out.textContent=''
  let run=true,n=40,auto=false;function show(){say((run?q('win').hidden?'隐藏中':'窗口可见':'已退出')+' · '+(n===100?'下载完成':run?'下载中':'暂停')+' '+n+'%'+(auto?' · 已记住隐藏':''));q('tick').disabled=!run||n===100}
function hide(){auto=q('remember').checked;q('win').hidden=q('ask').hidden=true;q('tray').hidden=false;show()}
click('cross',()=>{if(auto)hide();else{q('ask').hidden=false;say('请选择，下载仍在继续。')}});click('hide',hide);click('tray',()=>{q('tray').hidden=true;q('win').hidden=false;show()});click('stay',()=>{q('ask').hidden=true;q('remember').checked=false;show()});click('quit',()=>{run=false;q('win').hidden=q('ask').hidden=true;q('forget').disabled=true;show()});click('tick',()=>{n=Math.min(100,n+10);show()});click('forget',()=>{auto=q('remember').checked=false;show()});show()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
