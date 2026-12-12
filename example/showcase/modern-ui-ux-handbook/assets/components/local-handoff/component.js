TeachInteractive.register('local-handoff',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>前缀 <input data-part=\"prefix\" value=\"春\" maxlength=\"12\"></label><label><input type=\"checkbox\" data-part=\"number\" checked> 添加序号</label><div data-part=\"names\" class=\"wide\"></div><button class=\"hot\" data-part=\"submit\">确认改名</button>";reset.hidden=scene.hidden=false;out.textContent=''
  let phase=0;function see(){let pre=q('prefix').value.trim(),ok=q('number').checked;let names=['a','b'].map((s,i)=>s+'.jpg → '+pre+(ok?'_0'+(i+1):'')+'.jpg');q('names').textContent=names.join('　/　');q('submit').disabled=!pre||!ok||phase===2;q('prefix').disabled=q('number').disabled=phase>0;q('submit').textContent=['确认改名','只重试 b.jpg','全部完成'][phase];say(!pre?'请填写前缀':!ok?'两张图片重名，请添加序号。':['尚未改动文件。','a 成功，b 失败，等待重试。','只重试了 b，两张均已改名。'][phase])}
input('prefix',see);input('number',see);click('submit',()=>{phase++;see()});see()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})
