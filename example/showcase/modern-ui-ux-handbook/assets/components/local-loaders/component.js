TeachInteractive.register('local-loaders',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<button data-part=\"reload\">刷新</button><button data-part=\"finish\" disabled>模拟到达</button><button class=\"hot\" data-part=\"new\" hidden>查看 2 封新邮件</button><div data-part=\"mail\" class=\"wide\">周报 · 会议纪要</div>";reset.hidden=scene.hidden=false;out.textContent=''
  click('reload',()=>{q('reload').disabled=true;q('finish').disabled=false;say('正在更新，旧邮件仍可读')});click('finish',()=>{q('finish').disabled=true;q('new').hidden=false;say('新增 2 封，位置保持不变')});click('new',()=>{q('new').hidden=true;q('mail').textContent='邀请 · 预约 · 周报 · 会议纪要';say('已显示全部 4 封')})
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})