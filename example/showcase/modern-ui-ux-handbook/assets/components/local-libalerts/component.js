TeachInteractive.register('local-libalerts',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<button data-part=\"base\">保存成功</button><button data-part=\"alt\">保存失败</button><div data-part=\"compare\" class=\"libmatrix\"><button class=\"libsample\" aria-label=\"选用 Ant Design\" aria-pressed=\"false\"><strong>Ant Design <small>5.27.6</small></strong><img src=\"../assets/swatches/alerts-ant-0.png\" alt=\"Ant Design 状态提示 保存成功\"></button><button class=\"libsample\" aria-label=\"选用 Material UI\" aria-pressed=\"false\"><strong>Material UI <small>7.3.4</small></strong><img src=\"../assets/swatches/alerts-mui-0.png\" alt=\"Material UI 状态提示 保存成功\"></button><button class=\"libsample\" aria-label=\"选用 Element Plus\" aria-pressed=\"false\"><strong>Element Plus <small>2.11.5</small></strong><img src=\"../assets/swatches/alerts-ep-0.png\" alt=\"Element Plus 状态提示 保存成功\"></button><button class=\"libsample\" aria-label=\"选用 Bootstrap\" aria-pressed=\"false\"><strong>Bootstrap <small>5.3.8</small></strong><img src=\"../assets/swatches/alerts-bs-0.png\" alt=\"Bootstrap 状态提示 保存成功\"></button></div><button data-part=\"go\">查看选中样式的开发例句</button>";reset.hidden=scene.hidden=false;out.textContent=''
  let a=0,choice=0,panels=[...q('compare').children];function show(){let state=q(a?'alt':'base').textContent;for(let k of ['base','alt'])q(k).setAttribute('aria-pressed',k===(a?'alt':'base'));panels.forEach((el,j)=>{el.setAttribute('aria-pressed',j===choice);let img=el.querySelector('img');img.src=img.getAttribute('src').replace(/-[01]\.png$/,'-'+a+'.png');img.alt=el.textContent+' · '+state});say(state+' · 已选 '+panels[choice].textContent)}panels.forEach((el,j)=>el.onclick=()=>{choice=j;show()});click('base',()=>{a=0;show()});click('alt',()=>{a=1;show()});click('go',()=>{location.hash='word-'+(choice+1)});show()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})