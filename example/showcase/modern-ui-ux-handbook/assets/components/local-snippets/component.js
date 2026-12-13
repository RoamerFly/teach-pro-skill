TeachInteractive.register('local-snippets',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<button data-part=\"insert\">inv · 展开邀请</button><div class=\"pad\" data-part=\"form\" hidden><label>① 名称<input data-part=\"name\" value=\"星图\"></label><label>② 日期<input data-part=\"day\" value=\"周六\"></label><p data-part=\"letter\"></p></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function show(){let n=q('name').value;q('letter').textContent='欢迎体验'+n+'！'+q('day').value+'见。来自'+n+'团队。';say('两处名称同步更新')}click('insert',()=>{q('form').hidden=false;show();q('name').select()});input('form',show)
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})