TeachInteractive.register('local-frame', (root,c) => {
  const slider=c.find('input[type=range]'), controls=c.find('[data-controls]');
  const map=c.find('[data-map]'), crop=c.find('[data-crop]');
  function update(x) {
    if (!Number.isInteger(x) || x < 0 || x > 420 || x % 10) {
      update(0);
      throw new Error('画框已回到最左。请在 0 到 420 格之间按 10 格移动。');
    }
    const end=x+540;
    const peak=x<230?'山尖在框内。':x===230?'山尖贴左边。':'山尖在框外。';
    const person=end<564?'手和人还在框外。':end<660?'右边只露出手势的一部分。':end<700?'右边截到脸。':end<820?'能看见笑脸，右边截到人物。':end===820?'人物贴住右边。':'手势和人物的右轮廓都留下了。';
    const boat=x<360?'船身完整。':x===360?'船尾贴左边。':'左边切掉了部分船身。';
    const sign=end<864?'牌子在框外。':end<959?'牌子从右边露出。':'整块牌子入画。';
    const note=peak+person+boat+sign;
    slider.value=String(x);
    slider.setAttribute('aria-valuetext','左边 '+x+' 格，右边 '+end+' 格');
    c.find('[data-outline]').setAttribute('x',x);
    c.find('[data-left]').setAttribute('width',x);
    const right=c.find('[data-right]');
    right.setAttribute('x',end);
    right.setAttribute('width',960-end);
    crop.setAttribute('viewBox',x+' 0 540 360');
    crop.setAttribute('aria-label','取景结果，'+note);
    map.setAttribute('aria-label','原图的白框从 '+x+' 到 '+end+' 格');
    c.find('[data-position]').textContent=x+' 至 '+end+' 格';
    c.find('[data-status]').textContent=note;
    root.querySelectorAll('[data-pick]').forEach(el=>{
      if (el.dataset.action!=='reset') el.setAttribute('aria-pressed',String(Number(el.dataset.pick)===x));
    });
  }
  c.on('input[type=range]','input',()=>update(slider.valueAsNumber));
  c.on('[data-pick]','click',event=>update(Number(event.currentTarget.dataset.pick)));
  c.cleanup(()=>{update(0);controls.hidden=true;});
  update(0);
  controls.hidden=false;
});
