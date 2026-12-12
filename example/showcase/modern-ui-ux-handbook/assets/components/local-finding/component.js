TeachInteractive.register('local-finding',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>关键词 <input data-part=\"word\" maxlength=\"30\" placeholder=\"搜素材\"></label><label><input type=\"checkbox\" data-part=\"done\"> 仅已发布</label><button data-part=\"sort\">按大小降序</button><div data-part=\"result\" class=\"wide\"></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let desc=false;function run(){let data=[['春季海报',3,true],['人物照片',10,true],['夏季海报',8,false]].filter(x=>x[0].includes(q('word').value.trim())&&(!q('done').checked||x[2]));if(desc)data.sort((a,b)=>b[1]-a[1]);q('sort').textContent=desc?'恢复原顺序':'按大小降序';q('result').textContent=data.map(([name,n])=>name+' · '+n+' MB').join('　/　')||'无结果，试试清空关键词或取消勾选。';say('匹配 '+data.length+' 张')}
click('sort',()=>{desc=!desc;run()});input('done',run);input('word',run);run()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
