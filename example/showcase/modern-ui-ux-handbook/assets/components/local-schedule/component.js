TeachInteractive.register('local-schedule',(root,c)=>{
 const scene=c.find('.scene'),reset=c.find('.reset'),out=c.find('output')
 const q=k=>scene.querySelector('[data-part="'+k+'"]')
 const say=s=>out.textContent=s, click=(k,f)=>q(k).onclick=f, input=(k,f)=>q(k).oninput=f
 function btn(k,s,f){let b=document.createElement('button');b.textContent=s;b.onclick=f;q(k).append(b)}
 let cleanup=()=>{}
 const clean=f=>cleanup=f
 function mount(){
  cleanup();scene.innerHTML="<label>插画天数<input data-part=\"days\" type=\"range\" min=\"2\" max=\"5\" value=\"3\"></label><label><input data-part=\"dep\" type=\"checkbox\" checked>完成后排版</label><div class=\"pad timelinebox\"><header><small>日期</small><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span></header><div>插画<i data-part=\"paint\"></i></div><div>排版<i data-part=\"layout\"></i></div><div>交付<b data-part=\"milestone\">◆</b></div></div>";reset.hidden=scene.hidden=false;out.textContent=''
  function draw(){let v=+q('days').value,k=q('dep').checked?v:2;q('paint').style.width=v*10+'%';q('layout').style.left=(16+k*10)+'%';say('插画 '+v+' 天，排版从第 '+(k+1)+' 天开始，第 '+(Math.max(v,k+2)+1)+' 天交付');q('milestone').style.left=(16+10*Math.max(v,k+2))+'%'}input('days',draw);input('dep',draw);draw()
 }
 c.listen(reset,'click',mount);c.cleanup(()=>{cleanup();scene.replaceChildren();out.textContent='';scene.hidden=reset.hidden=true})
 mount()
})