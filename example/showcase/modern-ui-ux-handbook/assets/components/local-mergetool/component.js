TeachInteractive.register('local-mergetool',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<button data-part=\"view\">切换行内或并排</button><div data-part=\"diff\" class=\"pad\"></div><div data-part=\"result\" class=\"pad\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let stacked=false,yes=[false,false],a=['关于领取资料的通知','周五下午领取'],b=['资料领取','下午领取'];function show(){let d=q('diff');d.replaceChildren();a.forEach((s,i)=>{let el=document.createElement('div');el.className=stacked?'':'cells';el.innerHTML='<del>− '+s+'</del><ins>+ '+b[i]+'</ins>';d.append(el);btn('diff',(yes[i]?'撤销':'采纳')+(i?'时间':'标题'),()=>{yes[i]=!yes[i];show()})});q('result').textContent='结果　'+a.map((x,i)=>yes[i]?b[i]:x).join(' · ');say((stacked?'行内':'并排')+' · 已采纳 '+yes.filter(Boolean).length+' 处')}click('view',()=>{stacked=!stacked;show()});show()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})