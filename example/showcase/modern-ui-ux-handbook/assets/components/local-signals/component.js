TeachInteractive.register('local-signals',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<button data-part=\"fail\">模拟失败</button><button data-part=\"done\">模拟成功</button><div data-part=\"result\" class=\"ticket\">等待提交</div>";reset.hidden=scene.hidden=false;out.textContent=''
  function show(ok){let b=q('result');b.textContent=ok?'✓ 已保存':'请填写标题';b.classList.remove('shake','pulse');void b.offsetWidth;b.classList.add(ok?'pulse':'shake');say(ok?'成功 · 脉冲':'失败 · 轻晃')}click('fail',()=>show(false));click('done',()=>show(true))
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})