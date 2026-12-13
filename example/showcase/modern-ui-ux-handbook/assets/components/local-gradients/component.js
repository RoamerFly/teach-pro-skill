TeachInteractive.register('local-gradients',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<select data-part=\"paint\" aria-label=\"渐变路径\"><option>线性</option><option>径向</option><option>锥形</option><option>网格近似</option><option>硬切</option></select><label>位置<input type=\"range\" min=\"10\" max=\"90\" data-part=\"pos\" value=\"55\"></label><div class=\"wide swatch-lg\" data-part=\"art\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function draw(){let v=q('pos').value+'%',i=q('paint').selectedIndex,c='#16438f,#933adb '+v+',#23cabe';q('art').style.background=['linear-gradient(130deg,'+c+')','radial-gradient(circle,'+c+')','conic-gradient('+c+',#16438f)','radial-gradient(at '+v+' 20%,#23cabe,transparent 53%),radial-gradient(at 15% 90%,#933adb,transparent 70%),#16438f','linear-gradient(115deg,#16438f '+v+',#933adb '+v+' 92%,#23cabe 92%)'][i];say(q('paint').value+' · 位置 '+v)}input('paint',draw);input('pos',draw);draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})