TeachInteractive.register('local-assist',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>工作区<input data-part=\"name\" placeholder=\"例如 studio\"></label><div data-part=\"ghost\" class=\"sample-line\"></div><button data-part=\"take\">采纳建议</button><small class=\"wide\">小写字母，示例候选为 studio</small>";reset.hidden=scene.hidden=false;out.textContent=''
  function draw(){let v=q('name').value,s=v&&'studio'.startsWith(v)?'studio'.slice(v.length):'',el=document.createElement('span');el.style.opacity='.65';el.textContent=s;q('ghost').replaceChildren(v,el);q('take').disabled=!s;say('实际值为 '+(v||'空'))}input('name',draw);click('take',()=>{q('name').value='studio';draw()});draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})