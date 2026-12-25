TeachInteractive.register('local-pulse', (root,c) => {
  const media=c.find('audio'), slider=c.find('input'), play=c.find('[data-play]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const beats=JSON.parse(root.dataset.beats), state={step:0};
  const ball=c.find('[data-ball]'), line=c.find('[data-line]'), info=c.find('output');
  const dots=[...root.querySelectorAll('[data-dot]')];
  if(!window.anime) return;
  const motion=anime.createTimeline({autoplay:false,defaults:{ease:'linear'}});
  beats.slice(1).forEach((t,i)=>motion.add(state,{step:[i,i+1],duration:Math.round(1000*(t-beats[i]))}));
  let frame=0,active=-1;
  function draw(time) {
    const t=Math.max(0,Math.min(12,time));
    const i=beats.filter(b=>b<=t+0.00001).length-1;
    motion.seek(Math.min(motion.duration,t*1000));
    const row=i>=8?1:0;
    const phase=reduced.matches?0:Math.min(1,Math.max(0,state.step-i));
    const x=114+76*(i%8+(i===16?8:phase)),y=87+row*146;
    ball.setAttribute('transform','translate('+x+' '+(y-13-152*phase*(1-phase))+')');
    line.setAttribute('d','M'+x+' '+(y-9)+'v72');
    if(i!==active) {
      dots.forEach(d=>{
        const current=Number(d.dataset.dot)-1;
        d.setAttribute('fill',current<=i?'#75ebce':'#3b5366');
        d.setAttribute('r',current===i?'8':'5');
      });
      active=i;
    }
    slider.value=String(t);
    const tail=t>10.85;
    c.find('[data-index]').textContent=tail?'余音':'第 '+(i+1)+' 声';
    c.find('[data-clock]').textContent=t.toFixed(2)+' / 12.00 秒';
    info.textContent=tail?'低鼓已停，手也停下来。':(row?'后段 · 细响增多':'前段 · 听低鼓')+'　每拍约等 '+(2/3/media.playbackRate).toFixed(2)+' 秒';
  }
  function tick() {
    draw(media.currentTime);
    if(!media.paused) frame=requestAnimationFrame(tick);
  }
  function stop() {
    cancelAnimationFrame(frame);
    media.pause();
    play.textContent='播放';
  }
  function seek(t) {
    stop();
    media.currentTime=t;
    draw(t);
  }
  function rate(value) {
    media.playbackRate=value;
    c.find('[data-normal]').setAttribute('aria-pressed',String(value===1));
    c.find('[data-slow]').setAttribute('aria-pressed',String(value!==1));
    draw(media.currentTime);
  }
  c.on('[data-play]','click',()=>{
    if(!media.paused) return stop();
    if(media.currentTime>=11.99) seek(0);
    media.play().catch(e=>{if(e.name!=='AbortError'){stop();info.textContent='音频未播放，请用支持 AAC 的浏览器打开课程。滑块仍可查看落点。';}});
  });
  c.listen(media,'play',()=>{cancelAnimationFrame(frame);play.textContent='暂停';tick();});
  c.listen(media,'ended',()=>{stop();draw(12);});
  c.listen(media,'pause',()=>{if(media.paused){cancelAnimationFrame(frame);play.textContent='播放';draw(media.currentTime);}});
  c.on('input','input',()=>seek(slider.valueAsNumber));
  c.on('[data-next]','click',()=>seek(beats.find(t=>t>media.currentTime+.005)??0));
  c.on('[data-later]','click',()=>seek(beats[8]));
  c.on('[data-normal]','click',()=>rate(1));
  c.on('[data-slow]','click',()=>rate(.75));
  c.on('[data-action="reset"]','click',()=>{seek(0);rate(1);});
  c.listen(document,'visibilitychange',()=>{if(document.hidden) stop();});
  let example;
  const single=e=>{
    if(e.target===media) example?.pause();
    else if(e.target.hasAttribute('data-listening-example')){example=e.target;stop();}
  };
  document.addEventListener('play',single,true);
  c.cleanup(()=>document.removeEventListener('play',single,true));
  c.listen(reduced,'change',()=>draw(media.currentTime));
  c.cleanup(()=>{seek(0);rate(1);motion.revert();media.hidden=false;c.find('.deck').hidden=true;});
  media.hidden=true;
  c.find('.deck').hidden=false;
  draw(0);
});
