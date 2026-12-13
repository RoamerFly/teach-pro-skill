TeachInteractive.register('local-responsive',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<input type=\"range\" aria-label=\"可用宽度\" data-part=\"w\" min=\"210\" max=\"560\" value=\"480\"><div class=\"sample-line\" data-part=\"bar2\"><b>保存</b><b>发布</b><span data-part=\"lo\">导出　复制链接</span><button hidden data-part=\"more\">更多</button></div><div data-part=\"panel\" hidden>导出　复制链接</div>";reset.hidden=scene.hidden=false;out.textContent=''
  function draw(){let w=+q('w').value,small=w<370;q('bar2').style.width=w+'px';q('more').hidden=!small;q('lo').hidden=small;q('panel').hidden=true;say(small?'次要操作移入更多':'所有操作直接可见')}input('w',draw);click('more',()=>q('panel').hidden=!q('panel').hidden);draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})