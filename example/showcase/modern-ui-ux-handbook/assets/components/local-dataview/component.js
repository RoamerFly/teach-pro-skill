TeachInteractive.register('local-dataview',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label><input type=\"checkbox\" data-part=\"hide\">隐藏备注</label><label><input type=\"checkbox\" data-part=\"month\">只看本月</label><div data-part=\"table\" class=\"wide\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function draw(){let rows=[['本月',85,'打印'],['本月',30,'交通'],['上月',70,'装订']].filter(x=>!q('month').checked||x[0]==='本月');q('table').innerText=rows.map(x=>x.slice(0,q('hide').checked?2:3).join('　')).join('\n');say(rows.length+' 笔报销，合计 '+rows.reduce((n,x)=>n+x[1],0)+' 元。')}input('hide',draw);input('month',draw);draw()

 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})