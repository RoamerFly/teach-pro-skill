TeachInteractive.register('local-typeset',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>字距<input type=\"range\" min=\"0\" max=\"8\" data-part=\"spacing\" value=\"0\"></label><label>行高<input type=\"range\" min=\"12\" max=\"25\" value=\"16\" data-part=\"leading\"></label><div data-part=\"para\" style=\"max-width:22em\">一行能放下多少个字，取决于栏宽、字形和字距。调整行高时，观察这些文字换行的位置。</div>";reset.hidden=scene.hidden=false;out.textContent=''
  function draw(){let a=q('spacing').value,b=q('leading').value/10;q('para').style.letterSpacing=a+'px';q('para').style.lineHeight=b;say('字距 '+a+' px，行高 '+b+' 倍')}for(let k of ['spacing','leading'])input(k,draw);draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})