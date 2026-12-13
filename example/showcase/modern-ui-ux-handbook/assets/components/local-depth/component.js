TeachInteractive.register('local-depth',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>偏移<input data-part=\"off\" type=\"range\" min=\"-16\" max=\"16\" value=\"8\"></label><label><input type=\"checkbox\" data-part=\"inset\">内阴影</label><div class=\"wide depth-pad\"><b data-part=\"tile\">工具板</b></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function draw(){let v=q('off').value;let inside=q('inset').checked;q('tile').style.boxShadow=(inside?'inset ':'')+v+'px '+v+'px 18px #18395b52';say((inside?'内阴影':'外阴影')+' · 偏移 '+v+' px')}input('off',draw);input('inset',draw);draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})