TeachInteractive.register('local-collision',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div data-part=\"file\" class=\"pad\"></div><label><input data-part=\"all\" type=\"checkbox\">应用到剩余项</label><button data-part=\"keep\">保留两份</button><button data-part=\"skip\">跳过</button><button data-part=\"replace\">替换</button><div data-part=\"list\" class=\"pad\">模拟文件夹</div>";reset.hidden=scene.hidden=false;out.textContent=''
  let items=['封面','插画','背面'];function show(){q('file').textContent=items.length?items[0]+'.png · 原 2 MB → 新 3 MB':'处理完毕';for(let k of ['keep','skip','replace','all'])q(k).disabled=!items.length;say('剩余 '+items.length+' 项')}for(let k of ['keep','skip','replace'])click(k,()=>{do{let f=items.shift(),r=document.createElement('div');r.textContent=f+'.png · '+(k==='keep'?'另存 '+f+' (2).png':k==='skip'?'保留原稿':'换成新稿');q('list').append(r)}while(q('all').checked&&items.length);show()});show()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})