TeachInteractive.register('local-rangesel',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"row\" data-part=\"tiles\"></div><label><input type=\"checkbox\" data-part=\"single\">逐项修改</label><button data-part=\"inv\">反选</button>";reset.hidden=scene.hidden=false;out.textContent=''
  let anchor=null,set=new Set();function show(){[...q('tiles').children].forEach((b,i)=>{b.setAttribute('aria-pressed',set.has(i));b.classList.toggle('hot',set.has(i))});say('已选 '+[...set].sort().map(i=>i+1).join('、')+(anchor===null?'':'，起点 '+(anchor+1)))}for(let i=0;i<6;i++)btn('tiles',String(i+1),()=>{if(q('single').checked){set.has(i)?set.delete(i):set.add(i)}else if(anchor===null){anchor=i;set=new Set([i])}else{set.clear();for(let k=Math.min(i,anchor);k<=Math.max(i,anchor);k++)set.add(k);anchor=null}show()});click('inv',()=>{anchor=null;set=new Set([0,1,2,3,4,5].filter(i=>!set.has(i)));show()})
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})