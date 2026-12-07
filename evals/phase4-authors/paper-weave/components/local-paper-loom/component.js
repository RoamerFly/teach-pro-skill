TeachInteractive.register('local-paper-loom', (root, c) => {
  const initial = [true, false, true, false];
  let starts = initial.slice();
  const rows = c.find('tbody').rows;
  function render() {
    let matches = 0;
    let longest = 1;
    for (let col = 0; col < 4; col++) {
      let previous;
      let run = 0;
      for (let row = 0; row < 4; row++) {
        const weft = col % 2 === 0 ? starts[row] : !starts[row];
        if (weft === previous) {
          matches += 1;
          run += 1;
        } else {
          run = 1;
        }
        longest = Math.max(longest, run);
        previous = weft;
        const cell = rows[row].cells[col + 1];
        cell.dataset.top = weft ? 'weft' : 'warp';
        cell.firstElementChild.textContent = weft ? '纬' : '经';
      }
    }
    const top = starts[0] ? '纬' : '经';
    c.find('[data-reading]').textContent = '同列上下相邻的 12 对交点中有 ' + matches + ' 对同面。最长连续同面为 ' + longest + ' 格。左上角露' + top + '。';
  }
  function reset() {
    starts = initial.slice();
    render();
  }
  c.on('[data-row]', 'click', event => {
    const row = Number(event.currentTarget.dataset.row);
    starts[row] = !starts[row];
    render();
  });
  c.on('[data-all]', 'click', () => {
    starts = starts.map(start => !start);
    render();
  });
  c.on('[data-reset]', 'click', reset);
  c.cleanup(reset);
  render();
});
