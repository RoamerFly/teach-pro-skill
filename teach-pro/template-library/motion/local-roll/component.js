TeachInteractive.register('local-roll', (root, c) => {
  const bar = c.find('input'), text = c.find('output'), play = c.find('[data-play]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!window.anime) { c.find('.transport').hidden = true; return; }
  const wheel = c.find('[data-wheel]'), trail = c.find('[data-trail]');
  const stops = [0, 90, 180, 270, 360];
  function draw(angle) {
    const theta = angle * Math.PI / 180;
    wheel.setAttribute('transform', `translate(${90 + 70 * theta} 140) rotate(${angle})`);
    trail.setAttribute('stroke-dashoffset', 1 - (1 - Math.cos(theta / 2)) / 2);
    bar.value = angle;
    text.textContent = `${Math.round(angle)}° · 轮心高度 1 · 标记点高度 ${(1 - Math.cos(theta)).toFixed(2)}`;
  }
  const state = { angle: 0 };
  const clip = anime.animate(state, { angle: [0, 360], duration: 6000, ease: 'linear',
    autoplay: false, onUpdate: () => draw(state.angle), onComplete: pause });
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
