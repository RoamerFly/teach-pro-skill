TeachInteractive.register('local-nodeflow',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"pad rail\"><button data-part=\"from\">照片 ●</button><svg viewBox=\"0 0 150 100\" aria-label=\"连接路径\" class=\"wire\"><path data-part=\"line\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"4\"/></svg><div><button data-part=\"text\">○ 文字</button><button data-part=\"image\">○ 图像</button></div></div><button data-part=\"elbow\">切换走线</button><button data-part=\"unlink\">断开</button>";reset.hidden=scene.hidden=false;out.textContent=''
  let armed=false,linked=false,elbow=false;function draw(){q('from').classList.toggle('hot',armed);q('line').setAttribute('d',linked?(elbow?'M0 50H75V75H150':'M0 50C70 50 80 75 150 75'):'');say(linked?'图像已连接 · '+(elbow?'正交':'贝塞尔'):armed?'请选择图像输入':'先点照片输出')}click('from',()=>{linked=false;armed=true;draw()});click('text',()=>say(armed?'类型不符，请接图像端口':'先点照片输出'));click('image',()=>{if(armed){armed=false;linked=true}draw()});click('elbow',()=>{elbow=!elbow;draw()});click('unlink',()=>{linked=armed=false;draw()});draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})