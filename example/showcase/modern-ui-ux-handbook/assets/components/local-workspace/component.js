TeachInteractive.register('local-workspace',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div data-part=\"split\" class=\"split\"><div><button data-part=\"day\">日落</button><button data-part=\"sea\">海洋</button></div><div class=\"land\" data-part=\"photo\"></div></div><label>列表宽度 <input type=\"range\" min=\"30\" max=\"65\" data-part=\"width\" value=\"40\"></label>";reset.hidden=scene.hidden=false;out.textContent=''
  let file='日落';function render(){let w=q('width').value;q('split').style.gridTemplateColumns=w+'% 1fr';q('photo').style.filter=file==='海洋'?'hue-rotate(172deg)':'';q('photo').textContent=file;say(file+' · 列表占 '+w+'%，预览占 '+(100-w)+'%')}
click('day',()=>{file='日落';render()});click('sea',()=>{file='海洋';render()});input('width',render);render()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
