TeachInteractive.register('local-relay', (root, c) => {
  if (!window.anime) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dots = selector => [...root.querySelectorAll(selector)];
  const branches=dots('[data-parallel]'), chain=dots('[data-chain]'), packets=dots('[data-packet]');
  function mark(node,on){node.setAttribute('fill',on?'var(--accent)':'var(--surface)');}
  function draw(t){
    const x=46+384*Math.min(1,t);
    packets.forEach((dot,i)=>{
      mark(branches[i],t>=1);
      mark(chain[i],t>=i+1);
      dot.setAttribute('cx',x);
      dot.setAttribute('cy',96+(36*i-54)*Math.max(0,Math.min(1,(x-76)/126)));
      dot.setAttribute('visibility',t>=1?'hidden':'visible');
    });
    c.find('[data-single]').setAttribute('cx',46+96*t);
    c.find('[data-single]').setAttribute('visibility',t>=4?'hidden':'visible');
    c.find('output').textContent=t===0?'0 秒 · 两组都刚发出消息':`${t.toFixed(2)} 秒 · 并行收到 ${t>=1?4:0} 站 · 转发收到 ${Math.floor(t)} 站`;
  }
  const clock = {t:0}, slider = c.find('input'), play = c.find('[data-play]');
  const clip = anime.animate(clock,{t:[0,4],duration:6000,autoplay:false,ease:'linear',
    onUpdate:()=>show(clock.t),onComplete:pause});
  function show(t) {
    slider.value = t;
    draw(slider.valueAsNumber);
  }
  function pause(){clip.pause();play.textContent='播放';}
  function seek(t){pause();clip.seek(t*clip.duration/4);show(t);}
  function update(){pause();play.hidden=reduced.matches;}
  c.on('[data-play]','click',()=>{
    if (!clip.paused) return pause();
    if (slider.valueAsNumber >= 4) seek(0);
    play.textContent='暂停';
    clip.play();
  });
  c.on('input','input',()=>seek(slider.valueAsNumber));
  c.on('[data-step]','click',()=>seek(slider.valueAsNumber >= 4 ? 0 : Math.min(4, (Math.floor(slider.valueAsNumber/1)+1)*1)));
  c.on('[data-action="reset"]','click',()=>seek(0));
  c.listen(document,'visibilitychange',()=>{if(document.hidden)pause();});
  c.listen(reduced,'change',update);
  c.cleanup(()=>{clip.revert();show(0);});
  update();show(0);
});
