TeachInteractive.register('local-safety',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>收件地址<input data-part=\"addr\" value=\"hi@example.org\"></label><button class=\"hot\" data-part=\"send\">发送邀请</button><div data-part=\"pending\" class=\"row\" hidden><button data-part=\"fail\">模拟失败</button><button data-part=\"ok\">模拟送达</button></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function wait(v){q('pending').hidden=!v;q('send').disabled=q('addr').disabled=v}
click('send',()=>{if(!q('addr').value.trim()){say('先填写地址');return}wait(true);q('send').textContent='发送中…';say('等待确认，重复点击已锁定。');q('fail').focus()});click('fail',()=>{wait(false);q('send').textContent='重新发送';say('网络中断，地址已保留。');q('addr').focus()});click('ok',()=>{q('pending').hidden=true;q('send').textContent='✓ 已发送';say('已送达 '+q('addr').value+'。重置后可以再试。')})

 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})