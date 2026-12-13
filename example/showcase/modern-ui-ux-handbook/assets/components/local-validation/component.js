TeachInteractive.register('local-validation',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label><input type=\"checkbox\" data-part=\"bill\">需要发票</label><label data-part=\"field\" hidden>抬头 *<input data-part=\"head\"></label><button data-part=\"check\">检查</button><button hidden data-part=\"err\">请填写抬头</button>";reset.hidden=scene.hidden=false;out.textContent=''
  function draw(){let bad=q('bill').checked&&!q('head').value.trim();q('err').hidden=!bad;say(bad?'还有一处需要填写':'表单可提交')}input('bill',()=>{q('field').hidden=!q('bill').checked;q('err').hidden=true;say('已更新必填项')});click('check',draw);input('head',draw);click('err',()=>q('head').focus())
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})