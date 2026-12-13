TeachInteractive.register('local-commands',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"row pair\"><button class=\"hot\" data-part=\"cap\" aria-pressed=\"false\">字幕关闭</button><button class=\"hot\" data-part=\"pick\" aria-expanded=\"false\" aria-label=\"选择字幕语言\">⌄</button></div><div class=\"row\" data-part=\"lang\" hidden></div><div class=\"wide\" data-part=\"film\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let on=false,lang='中文';const draw=()=>{q('cap').textContent=on?'字幕开启':'字幕关闭';q('cap').setAttribute('aria-pressed',on);q('film').textContent=on?(lang==='中文'?'欢迎来到放映室':'Welcome to the theater'):'画面无字幕';say('语言为'+lang+'，字幕'+(on?'已开':'已关'))}
function open(v){q('lang').hidden=!v;q('pick').setAttribute('aria-expanded',v)}
click('cap',()=>{on=!on;draw()});click('pick',()=>open(q('lang').hidden))
for(const x of ['中文','English'])btn('lang',x,()=>{lang=x;open(false);q('pick').focus();draw()})
scene.onkeydown=e=>{if(e.key==='Escape'){open(false);q('pick').focus()}};draw()

 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})