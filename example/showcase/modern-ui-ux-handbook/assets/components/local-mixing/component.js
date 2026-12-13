TeachInteractive.register('local-mixing',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<select aria-label=\"混合\" data-part=\"mode\"><option value=\"multiply\">正片叠底</option><option value=\"screen\">滤色</option><option value=\"difference\">差值</option><option value=\"normal\">正常</option></select><label>不透明度<input type=\"range\" data-part=\"amount\" value=\"100\"></label><div class=\"fx colors\"><strong>FORMA</strong><i data-part=\"disc\"></i></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function show(){let m=q('mode');q('disc').style.mixBlendMode=m.value;q('disc').style.opacity=q('amount').value/100;say(m.selectedOptions[0].text+' · '+q('amount').value+'%')}input('mode',show);input('amount',show);show()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})