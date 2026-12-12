TeachInteractive.register('local-fields',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>邀请成员 <input data-part=\"who\" placeholder=\"输入姓名\" maxlength=\"20\"></label><div data-part=\"options\" class=\"row\"></div><div class=\"row\" data-part=\"picked\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  const people=['周晴 · 产品','周舟 · 设计','林北 · 技术'],picked=new Set()
function show(){const match=people.filter(x=>x.includes(q('who').value.trim())&&!picked.has(x));q('options').replaceChildren();q('picked').replaceChildren();for(const x of match)btn('options',x,()=>{picked.add(x);q('who').value='';show();q('who').focus()});for(const x of picked)btn('picked',x+' ×',()=>{picked.delete(x);show();q('who').focus()});say((match.length?'可选 '+match.length+' 人':'没有其他匹配')+' · 已选 '+picked.size+' 人')}
input('who',show);show()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
