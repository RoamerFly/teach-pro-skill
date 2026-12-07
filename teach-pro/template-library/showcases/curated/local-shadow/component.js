TeachInteractive.register('local-shadow', (root, c) => {
  const range = c.find('input'), svg = c.find('svg'), board = c.find('[data-board]');
  const tools = c.find('[data-tools]');
  tools.hidden = false;
  function draw() {
    const distance = range.valueAsNumber, length = distance / 2;
    const boardX = 42 + 46 * distance, endX = boardX + 46 * length;
    board.setAttribute('transform', 'translate(' + boardX + ' 0)');
    c.find('[data-ray]').setAttribute('d', 'M42 42L' + endX + ' 180');
    c.find('[data-shadow]').setAttribute('d', 'M' + boardX + ' 180H' + endX);
    c.find('[data-distance]').textContent = distance + ' m';
    c.find('[data-reading]').textContent = distance === 0
      ? '影长 0 m。挡板位于灯的正下方，影子末端与挡板底端重合。'
      : '影长 ' + length + ' m。水平距离 ' + distance + ' m ÷ 高度差 2 m × 板高 1 m = ' + length + ' m。地面末端在 ' + (distance + length) + ' m 处。';
  }
  c.listen(range, 'input', draw);
  c.listen(board, 'pointerdown', event => {
    if (event.button !== 0) return;
    board.setPointerCapture(event.pointerId);
  });
  c.listen(board, 'pointermove', event => {
    if (!board.hasPointerCapture(event.pointerId)) return;
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    range.value = Math.round((point.x - 42) / 46 * 2) / 2;
    draw();
  });
  function reset() { range.value = 3; draw(); }
  c.listen(c.find('[data-reset]'), 'click', reset);
  c.cleanup(() => { reset(); tools.hidden = true; });
  draw();
});
