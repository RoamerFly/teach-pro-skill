TeachInteractive.register('local-merge', (root, c) => {
  const lane = name => [...c.find('[data-lane="' + name + '"]').querySelectorAll('[data-card]')];
  const queues = [lane('left'), lane('right')].map(items => items.map(item => ({
    id: item.dataset.card, value: Number(item.firstChild.textContent)
  })));
  const total = queues[0].length + queues[1].length;
  const choice = c.find('select'), next = c.find('[data-next]'), back = c.find('[data-back]');
  const tools = c.find('[data-tools]');
  let step = 0;
  function draw() {
    const [left, right] = queues.map(queue => queue.slice()), done = [];
    let reason = '先比较两个队首；当数值相同时，再看取队约定。';
    for (let turn = 0; turn < step; turn++) {
      const a = left[0], b = right[0], tied = a && b && a.value === b.value;
      const takeLeft = !b || (a && (a.value < b.value || (tied && choice.value === 'left')));
      const picked = (takeLeft ? left : right).shift();
      reason = !a || !b ? '另一队已经取空，直接取出剩余队首。' :
        tied ? '两个队首号码相等，按当前约定取' + (takeLeft ? '左队' : '右队') + '。' :
        '比较队首 ' + a.value + ' 和 ' + b.value + '，先取较小值。';
      done.push(picked);
    }
    for (const item of root.querySelectorAll('[data-card]')) {
      item.dataset.taken = String(done.some(card => card.id === item.dataset.card));
    }
    c.find('[data-sequence]').textContent = done.map(card => String(card.value) + card.id).join(' → ') || '空';
    c.find('[data-reading]').textContent = '第 ' + step + '/' + total + ' 步。' + reason;
    back.disabled = step === 0;
    next.disabled = step === total;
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
