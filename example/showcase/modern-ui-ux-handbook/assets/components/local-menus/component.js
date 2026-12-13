TeachInteractive.register('local-menus',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label><input type=\"radio\" name=\"view\" data-part=\"list\" checked>列表</label><label><input type=\"radio\" name=\"view\" data-part=\"grid\">网格</label><label><input type=\"checkbox\" data-part=\"extension\">显示扩展名</label><div class=\"wide\" data-part=\"files\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function draw(){let a=['封面','扉页','目录'].map(x=>'▧ '+x+(q('extension').checked?'.png':''));q('files').innerText=a.join(q('list').checked?'\n':'　　 ');say('视图互斥，扩展名独立切换。')}for(let k of ['list','grid','extension'])input(k,draw);draw()

 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})