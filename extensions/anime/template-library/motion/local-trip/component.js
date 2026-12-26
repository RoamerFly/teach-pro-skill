TeachInteractive.register('local-trip', (root, c) => {
  const bar = c.find('input'), text = c.find('output'), play = c.find('[data-play]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!window.anime) { c.find('.transport').hidden = true; return; }
  const marker = c.find('[data-marker]'), guide = c.find('[data-guide]');
  const stops = [0, 4, 5, 6, 10];
  function draw(time) {
    const minutes = Math.round(time * 100) / 100;
    const km = minutes < 4 ? minutes * .75 : 3 + Math.max(0, minutes - 6) * .5;
    const x = 55 + minutes * 50, y = 205 - km * 30;
    marker.setAttribute('cx', x);
    marker.setAttribute('cy', y);
    guide.setAttribute('d', `M${x} 205V${y}`);
    bar.value = minutes;
    const stage = minutes === 0 ? '出发' : minutes < 4 ? '行驶' :
      minutes === 4 ? '刚停下' : minutes < 6 ? '停留' : minutes === 6 ? '重新出发' :
      minutes < 10 ? '继续行驶' : '到达';
    text.textContent = `${minutes.toFixed(2)} 分钟 · ${km.toFixed(2)} 千米 · ${stage}`;
  }
  const state = { time: 0 };
  const clip = anime.createTimeline({ autoplay: false, defaults: { ease: 'linear' },
    onUpdate: () => draw(state.time), onComplete: () => { pause(); draw(Number(bar.max)); } });
  clip.add(state, { time: [0, 4], duration: 2400 })
      .add(state, { time: [4, 6], duration: 1200 })
      .add(state, { time: [6, 10], duration: 2400 });
  function pause() {
    clip.pause();
    play.textContent = '播放';
  }
  function seek(value) {
    pause();
    clip.seek(clip.duration * value / Number(bar.max));
    draw(value);
  }
  function preference() {
    pause();
    play.hidden = reduced.matches;
  }
  c.listen(reduced, 'change', preference);
  c.listen(document, 'visibilitychange', () => { if (document.hidden) pause(); });
  c.on('[data-play]', 'click', () => {
    if (!clip.paused) return pause();
    if (bar.valueAsNumber >= Number(bar.max)) seek(0);
    play.textContent = '暂停';
    clip.play();
  });
  c.on('input', 'input', () => seek(bar.valueAsNumber));
  c.on('[data-step]', 'click', () => seek(stops.find(n => n > bar.valueAsNumber) ?? 0));
  c.on('[data-action="reset"]', 'click', () => seek(0));
  c.cleanup(() => { clip.revert(); draw(0); });
  preference();
  draw(0);
});
