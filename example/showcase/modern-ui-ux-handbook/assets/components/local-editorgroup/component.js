TeachInteractive.register('local-editorgroup',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<button data-part=\"a\">说明</button><button data-part=\"b\">示例</button><button data-part=\"keep\">保留</button><button data-part=\"split\">向右拆分</button><div class=\"pad\"><div data-part=\"tabs\"></div><div class=\"cells\"><b data-part=\"left\"></b><b data-part=\"right\" hidden></b></div></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let held=new Set(),name='说明';function show(){q('tabs').textContent=[...held].join('　');if(!held.has(name)){let i=document.createElement('i');i.textContent='　'+name+'…';q('tabs').append(i)}q('left').textContent='左组 · '+name;say('左组 '+(held.size+Number(!held.has(name)))+' 个标签')}click('a',()=>{name='说明';show()});click('b',()=>{name='示例';show()});click('keep',()=>{held.add(name);show()});click('split',()=>{q('right').hidden=false;q('right').textContent='右组 · '+name;say('分组独立')});show()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})