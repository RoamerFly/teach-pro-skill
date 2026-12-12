TeachInteractive.register('local-wayfinding',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div data-part=\"trail\" class=\"row\"></div><div class=\"row\" data-part=\"files\"></div><button data-part=\"back\">← 返回</button>";reset.hidden=scene.hidden=false;out.textContent=''
  let history=['搜索 · 校园，第 3 条']
function go(x){history.push(x);paint()}
function paint(){let at=history.at(-1);q('trail').replaceChildren();q('files').replaceChildren();q('back').disabled=history.length===1;if(at==='海报'){btn('trail','展览 ›',()=>go('展览'));q('trail').append('海报');say('当前位置 · 展览 / 海报。来路是 '+history.at(-2))}else{q('trail').textContent=at;btn('files','打开海报',()=>go('海报'));say(at==='展览'?'上一级还有照片、邀请函和海报。':'搜索词和位置保留。')}}
click('back',()=>{if(history.length>1)history.pop();paint()});paint()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
