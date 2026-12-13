TeachInteractive.register('local-syntax',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>查找<input data-part=\"query\" value=\"海报\"></label><div class=\"wide\" data-part=\"results\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function search(){let words=q('query').value.trim().split(/\s+/),r=['蓝色海报','蓝色海报草稿','封面草稿','日程'].filter(x=>words.every(w=>w.startsWith('-')&&w.length>1?!x.includes(w.slice(1)):x.includes(w)));q('results').textContent=r.join(' ／ ')||'无匹配';say('命中 '+r.length+' 项')}input('query',search);search()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})