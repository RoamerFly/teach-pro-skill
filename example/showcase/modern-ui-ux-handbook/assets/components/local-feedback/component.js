TeachInteractive.register('local-feedback',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"row\"><button data-part=\"copy\">复制示意</button><button data-part=\"put\">移到归档</button><label><input type=\"checkbox\" data-part=\"off\"> 模拟离线</label></div><div data-part=\"toast\" hidden>✓ 链接已复制（模拟）</div><div data-part=\"warn\" hidden>网络离线，恢复连接后可重试。</div><div data-part=\"bar\" hidden>已移至归档 <button data-part=\"undo\">撤销</button></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let timer;click('copy',()=>{clearTimeout(timer);q('toast').hidden=false;say('轻提示将在两秒后消失。');timer=setTimeout(()=>{q('toast').hidden=true;say('轻提示已消失。')},2000)});clean(()=>clearTimeout(timer));click('put',()=>{if(q('off').checked){q('warn').hidden=false;say('移动失败，照片仍在收件箱。')}else{q('bar').hidden=false;q('put').disabled=true;say('收件箱 0 张，归档 1 张。')}});click('undo',()=>{q('bar').hidden=true;q('put').disabled=false;say('收件箱 1 张，归档 0 张。')});input('off',()=>{q('warn').hidden=!q('off').checked;say(q('off').checked?'已断开网络。':'重新连接。')})
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
