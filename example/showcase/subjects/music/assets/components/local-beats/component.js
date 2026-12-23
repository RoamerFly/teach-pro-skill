(() => {
 const lab=document.querySelector('#compare');
 const play=document.querySelector('#play'), stop=document.querySelector('#stop');
 const status=document.querySelector('#sound-state');
 const practice=play.dataset.mode==='pulse';
 let active, timer;
 function end(label) {
   clearInterval(timer);
   if(active) active.close();
   active=null;
   status.textContent=label;
   stop.disabled=true;
 }
 function tone(hz,when,len,gain) {
   const osc=active.createOscillator(),env=active.createGain();
   osc.frequency.value=hz;
   env.gain.setValueAtTime(0,when);
   env.gain.linearRampToValueAtTime(gain,when+.006);
   env.gain.exponentialRampToValueAtTime(.0001,when+len);
   osc.connect(env);env.connect(active.destination);osc.start(when);osc.stop(when+len+.01);
 }
 play.onclick=async()=>{
   end('准备播放');
   try{
    const audio=active=new AudioContext();await audio.resume();
    if(active!==audio)return;
    const alt=lab.querySelectorAll('[data-view-state]')[0].hidden;
    const start=audio.currentTime+.1;
    for(let i=0;i<8;i++){
      const when=start+i*.75, n=i%4;
      if(!(practice&&alt&&i===5))tone(110,when,.26,.34);
      if(practice){
        if(!n){tone(494,when,.31,.12);tone(494,when+.375,.31,.12)}
        if(n===2||n===3)tone(n===2?392:330,when,.45,.13);
      }else{
        if(n!==2)tone([392,330,0,494][n],when,.31,.12);
        if(n===1)tone(330,when+.375,.31,.12);
        tone(1220,when+(!alt&&n===2?-.375:0),.07,.185);
      }
    }
    stop.disabled=false;
    timer=setInterval(()=>{
      const i=Math.floor((audio.currentTime-start)/.75);
      if(i>=8)end('播放完毕，可切换对比');
      else if(i>=0)status.textContent=(i<4?'第一句':'第二句')+' · 第 '+(i%4+1)+' 拍';
    },48);
   }catch{end('请检查声音权限，也可以照表练习')}
 };
 lab.addEventListener('click',e=>{if(e.target.closest('.view-controls'))end('已切换，点播放试听')});
 stop.onclick=()=>end('播放已停止');
 addEventListener('pagehide',()=>end('已停止'));
})();