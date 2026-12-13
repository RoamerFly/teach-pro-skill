TeachInteractive.register('local-progress',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>件数<progress data-part=\"items\" max=\"2\" value=\"0\"></progress></label><label>字节<progress data-part=\"size\" max=\"100\" value=\"0\"></progress></label><button data-part=\"finish\">完成 90 MB</button>";reset.hidden=scene.hidden=false;out.textContent=''
  let n=0;click('finish',()=>{n++;q('items').value=n;q('size').value=n===1?90:100;q('finish').textContent=n===1?'完成 10 MB':'完成';q('finish').disabled=n===2;say('件数 '+n*50+'%，字节 '+q('size').value+'%')})
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})