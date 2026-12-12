TeachInteractive.register('local-hierarchy',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<div class=\"row\"><button>草稿</button><button class=\"hot\" data-part=\"send\">发送</button><button data-part=\"delete\">删除</button></div><label>分组距离 <input type=\"range\" data-part=\"gap\" min=\"0\" max=\"64\" value=\"0\"></label><label><input type=\"checkbox\" data-part=\"pill\"> 胶囊形</label><label><input type=\"checkbox\" data-part=\"outline\"> 描边</label>";reset.hidden=scene.hidden=false;out.textContent=''
  function see(){q('send').style.borderRadius=q('pill').checked?'40px':'8px';q('send').classList.toggle('hot',!q('outline').checked);q('delete').style.marginLeft=q('gap').value+'px';say('额外留白 '+q('gap').value+' px · '+(q('pill').checked?'胶囊':'圆角矩形')+' · '+(q('outline').checked?'描边':'实心'))}
for(let k of ['gap','pill','outline'])input(k,see);for(const el of scene.querySelectorAll('button'))el.onclick=()=>say('你选中了“'+el.textContent+'”，观察它在同组里是否醒目。');see()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
