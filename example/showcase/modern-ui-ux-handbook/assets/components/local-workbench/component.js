TeachInteractive.register('local-workbench',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<button data-part=\"tool\">切换资源与检索</button><button data-part=\"side\">项目栏</button><button data-part=\"log\">移动输出</button><button data-part=\"zen\">禅模式</button><div class=\"pad\" data-part=\"work\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let search=false,side=true,right=false,zen=false;function show(){let d=q('work');d.className='pad layoutdemo'+(right?' asideout':'');d.innerHTML=(side&&!zen?'<small>'+(search?'检索':'资源')+'</small>':'')+'<b>正文</b>'+(!zen?'<small>大纲</small><em>输出</em>':'');say(zen?'专注阅读':(side?'显示项目栏':'隐藏项目栏')+'，输出在'+(right?'右侧':'底部'));for(let k of ['tool','log','side'])q(k).disabled=zen}click('tool',()=>{search=!search;side=true;show()});click('side',()=>{side=!side;show()});click('log',()=>{right=!right;show()});click('zen',()=>{zen=!zen;show()});show()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})