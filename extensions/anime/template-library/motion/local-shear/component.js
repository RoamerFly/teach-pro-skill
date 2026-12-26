TeachInteractive.register('local-shear', (root, c) => {
  if (!window.anime) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const slider = c.find('input'), svg = c.find('svg'), handle = c.find('[data-handle]');
  const state = { x: 0 };
  let clip, grip;
  function draw(x) {
    state.x = Math.max(-2, Math.min(2, x));
    slider.value = state.x;
    const dx = 40 * state.x;
    c.find('[data-face]').setAttribute('d', `M${120+dx} 42h240L360 162H120Z`);
    handle.setAttribute('transform', `translate(${dx},0)`);
    c.find('output').textContent = `水平位移 ${state.x.toFixed(1)} 格 · 斜边长 ${Math.hypot(3,state.x).toFixed(2)} 格 · 面积 18 平方格`;
    c.find('[data-next]').textContent = state.x > 0 ? '向左倾斜' : '向右倾斜';
  }
  function move(x) {
    clip?.cancel();
    if (reduced.matches) return draw(x);
    clip = anime.animate(state, {x, duration:650, ease:'inOutQuad', onUpdate:()=>draw(state.x)});
  }
  const point = e => (new DOMPoint(e.clientX,e.clientY)).matrixTransform(svg.getScreenCTM().inverse()).x;
  c.listen(handle,'pointerdown',e=>{
    if (e.button !== 0 || grip) return;
    clip?.cancel();
    grip = {id:e.pointerId, start:point(e), x:state.x};
    handle.setPointerCapture(e.pointerId);
  });
  c.listen(handle,'pointermove',e=>{
    if (e.pointerId === grip?.id) draw(Math.round((grip.x+(point(e)-grip.start)/40)*10)/10);
  });
  c.listen(handle,'lostpointercapture',()=>{grip=null;});
  c.on('input','input',()=>{clip?.cancel();draw(slider.valueAsNumber);});
  c.on('[data-next]','click',()=>move(state.x>0?-2:2));
  c.on('[data-action="reset"]','click',()=>move(0));
  c.listen(reduced,'change',()=>clip?.complete());
  c.cleanup(()=>{clip?.cancel();draw(0);});
  draw(0);
});
