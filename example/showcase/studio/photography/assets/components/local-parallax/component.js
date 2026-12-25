TeachInteractive.register('local-parallax', (root, c) => {
  const range = c.find('input'), play = c.find('[data-play]'), panel = c.find('.vf-panel');
  const person = c.find('[data-traveler]'), tower = c.find('[data-tower]'), boat = c.find('[data-boat]'), plants = c.find('[data-plants]');
  const mark = c.find('[data-mark]'), measure = c.find('[data-distance]'), scene = c.find('svg');
  const distance = c.find('[data-cm]'), gap = c.find('[data-gap]'), note = c.find('[data-note]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const frame = { cm: 0 };
  function render(value) {
    const cm = Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : 0;
    const shift = depth => 720 * cm / 100 / depth;
    const space = +(shift(3) - shift(12)).toFixed(1);
    const at = (obj, x, y = 0) => obj.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    at(person, 470 - shift(3));
    at(tower, 470 - shift(12));
    at(boat, 155 - shift(36), 220);
    at(plants, -shift(2));
    at(mark, 470 - shift(3));
    measure.setAttribute('d', 'M0 25V12M0 18H' + space + 'v7V12');
    range.value = cm;
    distance.textContent = '右移 ' + cm + ' 厘米';
    gap.textContent = '中心相距 ' + space + ' 格';
    note.textContent = cm === 0 ? '塔顶正对帽心' : cm < 49 ? '塔轴仍在帽檐内侧' : cm < 62 ? '看帽檐右端与塔身' : '帽檐与塔身已分开';
    scene.setAttribute('aria-label', '海湾日落。' + [distance, gap, note].map(el => el.textContent).join('，'));
  }
  if (!window.anime) { panel.hidden = true; return; }
  const clip = window.anime.animate(frame, {cm: [0, 100], ease: 'linear', autoplay: false, duration: 7000, onUpdate: () => render(frame.cm), onComplete: pause});
  function pause() { clip.pause(); play.textContent = '播放'; }
  function go(cm) {
    pause();
    const safe = Number.isFinite(cm) ? Math.max(0,Math.min(100, cm)) : 0;
    clip.seek(clip.duration * safe / 100);
    render(safe);
  }
  function preference() { pause(); play.hidden = reduce.matches; }
  c.listen(reduce, 'change', preference);
  c.listen(document, 'visibilitychange', () => { if (document.hidden) pause(); });
  c.on('[data-play]', 'click', () => {
    if (!clip.paused) return pause();
    if (range.valueAsNumber === 100) go(0);
    play.textContent = '暂停';
    clip.play();
  });
  c.on('input', 'input', () => go(range.valueAsNumber));
  c.on('[data-half]', 'click', () => go(50));
  c.on('[data-end]', 'click', () => go(100));
  c.on('[data-action="reset"]','click', () => go(0));
  c.cleanup(() => { pause(); clip.revert(); render(0); });
  preference();
  render(0);
});
