TeachInteractive.register('local-lunation', (root, c) => {
  const range = c.find('input'), play = c.find('[data-play]'), controls = c.find('.lunar-controls');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const moon = c.find('[data-moon]'), near = c.find('[data-near]'), sight = c.find('[data-sight]');
  const disc = c.find('[data-lit]'), svg = c.find('svg');
  const phases = [
    ['新月','月球在太阳那一侧，朝向地球的半球全暗。'],
    ['蛾眉月','刚离开新月，朝向地球的一侧露出一弯亮边，逐渐变宽。'],
    ['上弦月','向阳与向地两侧交叠到半个月面，接下来亮区还会扩大。'],
    ['盈凸月','越走越接近太阳的对面，亮区已过半，还在扩大。'],
    ['满月','月球来到太阳的对面，向阳的一面整个朝着地球。'],
    ['亏凸月','离开满月，亮区开始缩小，目前仍多于一半。'],
    ['下弦月','又只剩半个月面亮着，接下来亮区还会缩小。'],
    ['残月','逐渐回到太阳那一侧，剩下一弯越来越窄的亮边。']
  ];
  const stop = d => d === 360 ? 0 : 2 * Math.floor(d/90) + (d % 90 ? 1 : 0);
  function draw(value) {
    const d = Math.round(value), t = d * Math.PI / 180, k = Math.cos(t);
    const x = 180 + 99*k, y = 164 - 99*Math.sin(t);
    moon.setAttribute('transform', 'translate('+x+' '+y+')');
    near.setAttribute('transform', 'rotate('+(-d)+')');
    sight.setAttribute('x2', x); sight.setAttribute('y2', y);
    // The terminator projects to half an ellipse. Its signed horizontal radius
    // measured toward the bright limb is R*cos(d), never a linear width ramp.
    const rx = Math.abs(76*k);
    const edge = rx < 1e-8 ? 'L0 -76' : 'A'+rx+' 76 0 0 '+(k > 0 ? 0 : 1)+' 0 -76';
    disc.setAttribute('d', d % 360 === 0 ? 'M0 0Z' : 'M0 -76A76 76 0 0 1 0 76'+edge+'Z');
    disc.setAttribute('transform',d <= 180 ? 'scale(1 1)' : 'scale(-1 1)');
    const [name,desc] = phases[stop(d)];
    const percent = 50*(1-k);
    const pct = d%90===0 ? Math.round(percent)+'%' : percent<0.1 ? '不足 0.1%' : percent>99.9 ? '超过 99.9%' :
      (Math.abs(percent-50)<0.05 ? '接近 50%' : '约 '+Number(percent.toFixed(1))+'%');
    c.find('[data-name]').textContent = name;
    c.find('[data-fraction]').textContent = '亮区 '+pct;
    c.find('[data-angle]').textContent = d+'°';
    c.find('output').textContent = desc;
    range.value = d;
    range.setAttribute('aria-valuetext',d+'°，'+name+'，亮区'+pct);
    svg.setAttribute('aria-label',name+'，'+desc+'月面亮区'+pct);
  }
  const state = {angle:0};
  const clip = window.anime && window.anime.animate(state, {angle:[0,360],duration:24000,ease:'linear',autoplay:false,
    onUpdate:()=>draw(state.angle),onComplete:()=>{pause();draw(360);}});
  function pause(){if(clip) clip.pause(); play.textContent='播放';}
  function seek(d){
    pause();
    if(!Number.isFinite(d) || d<0 || d>360) d=0;
    if(clip) clip.seek(clip.duration*d/360);
    draw(d);
  }
  function preference(){pause();play.hidden=reduced.matches || !clip;}
  c.listen(reduced,'change',preference);
  c.listen(document,'visibilitychange',()=>{if(document.hidden) pause();});
  c.on('[data-play]','click',()=>{
    if(!clip || reduced.matches) return;
    if(!clip.paused) return pause();
    if(range.valueAsNumber===360) seek(0);
    play.textContent='暂停'; clip.play();
  });
  c.on('input','input',()=>seek(range.valueAsNumber));
  c.on('[data-prev]','click',()=>seek(range.valueAsNumber===0 ? 315 : 45*(Math.ceil(range.valueAsNumber/45)-1)));
  c.on('[data-next]','click',()=>seek(range.valueAsNumber===360 ? 45 : 45*(Math.floor(range.valueAsNumber/45)+1)));
  c.on('[data-action="reset"]','click',()=>seek(0));
  c.cleanup(()=>{if(clip) clip.revert();draw(0);controls.hidden=true;});
  controls.hidden=false;preference();draw(0);
});
