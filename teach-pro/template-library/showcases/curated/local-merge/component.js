TeachInteractive.register('local-merge', (root, c) => {
  const cards = { A: 2, B: 5, C: 2, D: 3 };
  const choice = c.find('select'), next = c.find('[data-next]'), back = c.find('[data-back]');
  const tools = c.find('[data-tools]');
  let step = 0;
  function draw() {
    const left = ['A', 'B'], right = ['C', 'D'], done = [];
    let reason = '队首 2A 与 2C 的号码相同，可以比较两种取法。';
    for (let turn = 0; turn < step; turn++) {
      const a = left[0], b = right[0], tied = a && b && cards[a] === cards[b];
      const takeLeft = !b || (a && (cards[a] < cards[b] || (tied && choice.value === 'left')));
      const picked = (takeLeft ? left : right).shift();
      reason = !a || !b ? '另一队已经取空，直接取出剩余队首。' :
        tied ? '两个队首号码相等，按当前约定取' + (takeLeft ? '左队' : '右队') + '。' :
        '比较队首 ' + cards[a] + ' 和 ' + cards[b] + '，先取较小值。';
      done.push(picked);
    }
    for (const item of root.querySelectorAll('[data-card]')) {
      item.dataset.taken = String(done.includes(item.dataset.card));
    }
    c.find('[data-sequence]').textContent = done.map(k => cards[k] + k).join(' → ') || '空';
    c.find('[data-reading]').textContent = '第 ' + step + '/4 步。' + reason;
    back.disabled = step === 0;
    next.disabled = step === 4;
  }
  tools.hidden = false;
  c.listen(next, 'click', () => { step++; draw(); });
  c.listen(back, 'click', () => { step--; draw(); });
  c.listen(choice, 'change', draw);
  function reset() { step = 0; choice.value = 'left'; draw(); }
  c.listen(c.find('[data-reset]'), 'click', reset);
  c.cleanup(() => { reset(); tools.hidden = true; });
  draw();
});
