TeachInteractive.register('local-resilience',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<progress data-part=\"progress\" max=\"100\" value=\"40\"></progress><label><input type=\"checkbox\" checked data-part=\"support\"> 支持续传</label><div class=\"row\"><button data-part=\"next\">传输 20 MB</button><button data-part=\"pause\">暂停</button><button data-part=\"error\">模拟断网</button></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let n=40,state='传输中';function update(){q('progress').value=n;q('next').disabled=state!=='传输中';q('error').disabled=state!=='传输中';q('pause').disabled=n===100;q('pause').textContent=n===100?'已完成':state==='传输中'?'暂停':state==='已暂停'?'继续':'重试';say(state+' · '+n+' / 100 MB')}
click('next',()=>{n+=20;if(n===100)state='已完成';update()});click('error',()=>{state='网络失败';update()});click('pause',()=>{if(state==='网络失败'&&!q('support').checked)n=0;state=state==='传输中'?'已暂停':'传输中';update()});update()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
