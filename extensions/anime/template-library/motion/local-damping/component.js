TeachInteractive.register('local-damping', (root, c) => {
  if (!window.anime) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // The animation clock only locates the sample. Physics stays independent of playback speed.
  function draw(t) {
    const sample = k => Math.exp(-k*t)*Math.cos(2*Math.PI*t);
    const slow=sample(.4), fast=sample(1.6);
    c.find('[data-now]').setAttribute('transform',`translate(${200*t},0)`);
    c.find('circle').setAttribute('cy',110-73*slow);
    c.find('rect').setAttribute('y',106-73*fast);
    const fmt = n => Math.abs(n)<.005?'0.00':n.toFixed(2);
    c.find('output').textContent=`${t.toFixed(2)} 秒 · 实线位移 ${fmt(slow)} · 虚线位移 ${fmt(fast)}`;
  }
  const clock = {t:0}, slider = c.find('input'), play = c.find('[data-play]');
  const clip = anime.animate(clock,{t:[0,2],duration:6000,autoplay:false,ease:'linear',
    onUpdate:()=>show(clock.t),onComplete:pause});
  function show(t) {
    slider.value = t;
    draw(t);
  }
  function pause(){clip.pause();play.textContent='播放';}
  function seek(t){pause();clip.seek(t*clip.duration/2);show(t);}
  function update(){pause();play.hidden=reduced.matches;}
  c.on('[data-play]','click',()=>{
    if (!clip.paused) return pause();
    if (slider.valueAsNumber >= 2) seek(0);
    play.textContent='暂停';
    clip.play();
  });
  c.on('input','input',()=>seek(slider.valueAsNumber));
  c.on('[data-step]','click',()=>seek(slider.valueAsNumber >= 2 ? 0 : Math.min(2, (Math.floor(slider.valueAsNumber/0.25)+1)*0.25)));
  c.on('[data-action="reset"]','click',()=>seek(0));
  c.listen(document,'visibilitychange',()=>{if(document.hidden)pause();});
  c.listen(reduced,'change',update);
  c.cleanup(()=>{clip.revert();show(0);});
  update();show(0);
});
