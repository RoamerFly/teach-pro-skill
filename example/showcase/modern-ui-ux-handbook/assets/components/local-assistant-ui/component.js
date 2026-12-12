TeachInteractive.register('local-assistant-ui',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"wide chat\"><b data-part=\"ask\"></b><p data-part=\"reply\"></p><small data-part=\"follow\"></small></div><div class=\"row\"><button data-part=\"start\">重新演示</button><button data-part=\"stop\">停止</button><button data-part=\"edit\">首问改成一个标题</button><button data-part=\"left\">‹</button><span data-part=\"num\"></span><button data-part=\"right\">›</button></div>";reset.hidden=scene.hidden=false;out.textContent=''
  const prompts=['给三个标题','只给一个标题'],answers=['晚风、海岸线、驿站','晚风'];let n=0,timer,shown=answers.slice(),status=['完成','完成'];function paint(){q('ask').textContent=prompts[n];q('reply').textContent=shown[n]||'…';q('follow').textContent=n===0&&status[0]==='完成'?'追问 · 第二个短一点':'本分支还没有追问';q('left').disabled=n===0;q('right').disabled=n===1;q('num').textContent=(n+1)+' / 2';q('stop').disabled=!timer;say('模拟回答 · '+status[n])}
function stop(){if(timer){clearInterval(timer);timer=null;status[n]='已停止'}paint()}
click('start',()=>{stop();shown[n]='';status[n]='生成中';timer=setInterval(()=>{shown[n]=answers[n].slice(0,shown[n].length+1);if(shown[n]===answers[n]){clearInterval(timer);timer=null;status[n]='完成'}paint()},420);paint()});click('stop',stop);for(let k of ['left','right','edit'])click(k,()=>{stop();n=k==='left'?0:1;paint()});clean(()=>clearInterval(timer));paint()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
