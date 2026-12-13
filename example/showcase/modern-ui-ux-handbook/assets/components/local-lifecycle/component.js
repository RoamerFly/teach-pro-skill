TeachInteractive.register('local-lifecycle',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>最后窗口<select data-part=\"policy\"><option>隐藏</option><option>退出</option></select></label><button data-part=\"close\">关闭一窗</button><button data-part=\"launch\">应用图标</button><div class=\"wide\" data-part=\"wins\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let n=2,alive=true;function show(){q('wins').textContent='▣ '.repeat(n)||'没有可见窗口';q('close').disabled=!n;say(n+' 个窗口，进程'+(alive?'运行中':'已退出'))}click('close',()=>{n--;alive=n>0||!q('policy').selectedIndex;show()});click('launch',()=>{let old=alive;n=2;alive=true;show();say(old?'唤回工作区':'重新启动并恢复会话')});show()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})