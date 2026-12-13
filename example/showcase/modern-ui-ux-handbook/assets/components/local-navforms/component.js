TeachInteractive.register('local-navforms',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>呈现<select data-part=\"style\"><option>下钻</option><option>树形</option></select></label><div class=\"row\" data-part=\"nav\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let inside=false;function draw(){let tree=q('style').selectedIndex;q('nav').replaceChildren();btn('nav',inside?(tree?'▾ 素材':'← 返回'):'素材 ›',()=>{inside=!inside;draw()});if(inside)for(let x of ['照片','音频'])btn('nav',x,()=>say('素材 / '+x));if(!inside||tree)btn('nav','项目',()=>say('项目'));say(inside?(tree?'仍可直接切到项目':'返回后可切到项目'):'请选择目录')}input('style',draw);draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})