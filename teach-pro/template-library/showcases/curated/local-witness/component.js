TeachInteractive.register('local-witness', (root, c) => {
  const facts = { '甲': [true, true], '乙': [false, true], '丙': [true, false], '丁': [false, false] };
  const labels = ['领钥匙', '登记'], records = [...root.querySelectorAll('[data-record]')];
  const tools = c.find('[data-tools]'), choice = c.find('select');
  let selected = '乙';
  function draw() {
    const first = choice.value === 'forward' ? 0 : 1, second = 1 - first;
    const [condition, promise] = [facts[selected][first], facts[selected][second]];
    for (const button of records) {
      button.disabled = false;
      button.setAttribute('aria-pressed', String(button.dataset.record === selected));
    }
    const finding = !condition ? '条件未发生，与这句话相容。' :
      promise ? '条件发生，要求也满足，与这句话相容。' : '条件发生而要求落空，这是一条反例。';
    c.find('[data-reading]').textContent = selected + '：' + labels[first] + (condition ? ' ✓' : ' ×') +
      '，' + labels[second] + (promise ? ' ✓' : ' ×') + '。' + finding;
  }
  function reset() { choice.value = 'forward'; selected = '乙'; draw(); }
  tools.hidden = false;
  c.listen(choice, 'change', draw);
  for (const button of records) c.listen(button, 'click', () => { selected = button.dataset.record; draw(); });
  c.listen(c.find('[data-reset]'), 'click', reset);
  c.cleanup(() => { reset(); tools.hidden = true; records.forEach(button => button.disabled = true); });
  draw();
});
