TeachInteractive.register('local-stable', (root, c) => {
  const list = c.find('ol'), items = [...list.children];
  const ordered = [...items].sort((a, b) => Number(a.dataset.n) - Number(b.dataset.n));
  const arrange = rowMotion(list, c);
  function show(sorted, animate = true) {
    arrange(sorted ? ordered : items, animate);
    c.find('output').textContent = sorted ? '从小到大 · 甲仍在丙之前' : '原序 · 两个 3 分别排在第 1 和第 3 位';
  }
  c.on('[data-sort]', 'click', () => show(true));
  c.on('[data-action="reset"]', 'click', () => show(false));
  c.cleanup(() => show(false, false));
  show(false, false);

  // 等宽单行。按目标次序逐个归位，移动的对象从上方通过，其他对象平移让位。
  function rowMotion(row, context) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const cards = [...row.children];
    let clip, lift, width;
    function stop() {
      clip?.cancel();
      clip = null;
      for (const card of cards) card.style.transform = '';
    }
    function measure() {
      const room = reduced.matches || !window.anime ? 0 : Math.max(...cards.map(el => el.offsetHeight)) + 8;
      const size = row.getBoundingClientRect().width;
      if (width === size && lift === room) return;
      stop();
      width = size;
      lift = room;
      row.style.paddingBlockStart = lift + 'px';
    }
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    context.listen(reduced, 'change', measure);
    context.listen(document, 'visibilitychange', stop);
    context.cleanup(() => { observer.disconnect(); stop(); row.style.paddingBlockStart = ''; });
    measure();

    return (next, animate = true) => {
      stop();
      const order = [...row.children], steps = [];
      if (order.every((node, i) => node === next[i])) return;
      row.append(...next);
      measure();
      if (!animate || !lift) return;
      const slots = next.map(el => el.getBoundingClientRect().left);
      next.forEach((card, i) => {
        const from = order.indexOf(card);
        if (from === i) return;
        const before = order.slice();
        order.splice(i, 0, ...order.splice(from, 1));
        steps.push({card, before, after: order.slice()});
      });
      const clock = {step: 0};
      function draw() {
        const i = Math.min(Math.floor(clock.step), steps.length - 1);
        const {card, before, after} = steps[i], t = clock.step - i;
        const slide = Math.min(1, Math.max(0, 2 * t - .5));
        const height = lift * Math.min(1, 4 * t, 4 * (1 - t));
        next.forEach((node, j) => {
          const start = slots[before.indexOf(node)], end = slots[after.indexOf(node)];
          const dx = start + (end - start) * slide - slots[j];
          node.style.transform = `translate(${dx}px, ${node === card ? -height : 0}px)`;
        });
      }
      draw();
      clip = anime.animate(clock, {step: steps.length, duration: 680 * steps.length,
        ease: 'linear', onUpdate: draw, onComplete: stop});
    };
  }
});
