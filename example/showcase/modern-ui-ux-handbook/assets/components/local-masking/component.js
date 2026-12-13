TeachInteractive.register('local-masking',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>位置<input data-part=\"pos\" type=\"range\" value=\"40\"></label><label>羽化<input data-part=\"soft\" type=\"range\" value=\"35\"></label><button data-part=\"light\">切换聚光灯</button><div class=\"fx dark\"><div class=\"vista\" data-part=\"cut\">RIDGE</div></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let lit=false;function show(){let s=+q('soft').value;q('cut').style.maskImage='radial-gradient(circle at '+q('pos').value+'% 50%,black 54px,rgba(0,0,0,'+(lit?0.32:0)+') '+(54+s)+'px)';say((lit?'聚光灯':'圆形蒙版')+' · 羽化 '+s+' px')}input('pos',show);input('soft',show);click('light',()=>{lit=!lit;show()});show()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})