TeachInteractive.register('local-syncstate',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>编辑<input data-part=\"title\" value=\"初稿\"></label><button data-part=\"save\">保存本地</button><button data-part=\"push\">同步本地版本</button>";reset.hidden=scene.hidden=false;out.textContent=''
  let local='初稿',remote=local;function draw(){say('本地 '+local+' ／ 云端 '+remote+' · '+(local!==q('title').value?'未保存':local===remote?'已同步':'待同步'))}input('title',draw);click('save',()=>{local=q('title').value;draw()});click('push',()=>{remote=local;draw()});draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})