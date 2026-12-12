TeachInteractive.register('local-values',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"picture\"><i data-part=\"land\"></i></div><div class=\"row\"><button data-part=\"minus\">−</button><input aria-label=\"缩放\" type=\"range\" data-part=\"size\" min=\"50\" max=\"180\" value=\"100\"><button data-part=\"plus\">＋</button></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function zoom(delta=0){let a=q('size');a.value=a.valueAsNumber+delta;let z=a.valueAsNumber;q('land').style.transform='scale('+z/100+')';q('plus').disabled=z>=180;q('minus').disabled=z<=50;say('缩放 '+z+'% · 50% 至 180%')}
input('size',()=>zoom());click('minus',()=>zoom(-1));click('plus',()=>zoom(1));zoom()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
