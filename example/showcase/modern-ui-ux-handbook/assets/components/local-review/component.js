TeachInteractive.register('local-review',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label><input type=\"checkbox\" data-part=\"who\">同学 → 老师</label><label><input type=\"checkbox\" data-part=\"when\">九点 → 十点</label><button data-part=\"apply\">应用到草稿</button><div class=\"wide\" data-part=\"draft\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function draw(){q('draft').textContent='预览　'+(q('who').checked?'老师':'同学')+'您好，请在上午'+(q('when').checked?'十':'九')+'点参加讨论。'}input('who',draw);input('when',draw);click('apply',()=>say('已保存，尚未发送。'+q('draft').textContent.slice(3)));draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})