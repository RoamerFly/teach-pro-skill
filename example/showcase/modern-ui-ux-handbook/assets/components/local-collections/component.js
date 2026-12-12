TeachInteractive.register('local-collections',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"row\"><button data-part=\"boards\">看板</button><button data-part=\"tables\">表格</button></div><div class=\"wide\" data-part=\"jobs\"></div><button class=\"hot\" data-part=\"move\">移动海报</button>";reset.hidden=scene.hidden=false;out.textContent=''
  let table=false,pos=0;const cols=['待办','制作中','完成'];function show(){q('jobs').innerHTML=table?'<table><tr><th>文件</th><th>阶段</th><th>工时</th></tr><tr><td>海报</td><td>'+cols[pos]+'</td><td>2 h</td></tr><tr><td>剪辑</td><td>制作中</td><td>5 h</td></tr></table>':'<div class="board">'+cols.map((x,i)=>'<div>'+x+(i===pos?'<b>海报</b>':'')+(i===1?'<b>剪辑</b>':'')+'</div>').join('')+'</div>';say('共 2 项 · 海报在'+cols[pos]);q('move').textContent=pos===2?'重新放回待办':'移入'+cols[pos+1]}
click('move',()=>{pos=(pos+1)%3;show()});click('boards',()=>{table=false;show()});click('tables',()=>{table=true;show()});show()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
