TeachInteractive.register('local-liquid',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>水位<input type=\"range\" data-part=\"level\" value=\"60\"></label><label><input type=\"checkbox\" data-part=\"blob\">软团</label><button data-part=\"run\">播放</button><div class=\"wide\"><div data-part=\"tank\" class=\"tank\"><i data-part=\"water\"></i><b data-part=\"num\"></b></div></div>";reset.hidden=scene.hidden=false;out.textContent=''
  let moving=false;function draw(){let value=q('level').value+'%';q('water').style.height=value;q('num').textContent=value;q('tank').classList.toggle('blob',q('blob').checked);q('tank').classList.toggle('moving',moving);q('run').textContent=moving?'暂停':'播放';say('水位 '+value+'，'+(q('blob').checked?'软团':'圆形')+'外框')}if(matchMedia('(prefers-reduced-motion: reduce)').matches){q('run').disabled=true;q('run').title='已减弱动态效果'}click('run',()=>{moving=!moving;draw()});input('level',draw);input('blob',draw);draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})