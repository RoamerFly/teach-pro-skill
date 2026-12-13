TeachInteractive.register('local-sheetgrid',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"pad\"><b data-part=\"addr\"></b><div class=\"cells\" data-part=\"grid\"></div></div><button data-part=\"range\">向下选区</button><button data-part=\"fill\">向下填充</button><button data-part=\"undo\">撤销填充</button>";reset.hidden=scene.hidden=false;out.textContent=''
  let a=[20,35,42],i=0,old=null;function show(multi=false){q('grid').replaceChildren();q('addr').textContent='B'+(i+1)+'　ƒx　'+a[i];a.forEach((v,k)=>{btn('grid','B'+(k+1)+'　'+v,()=>{i=k;show()});q('grid').lastChild.className=k===i?'hot':multi&&k>i?'softsel':'';btn('grid','C'+(k+1)+'　'+v*2,()=>{i=k;show();q('addr').textContent='C'+(i+1)+'　ƒx　=B'+(i+1)+'*2';say('双份价格 '+v*2);[...q('grid').children].forEach((el,j)=>el.className=j===2*k+1?'hot':'')})});q('undo').disabled=!old;say(multi?'B'+(i+1)+':B3 合计 '+a.slice(i).reduce((x,y)=>x+y):'单价 '+a[i])}click('range',()=>show(true));click('fill',()=>{old=a.slice();a.fill(a[i],i);show(true)});click('undo',()=>{a=old;old=null;show()});show()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})