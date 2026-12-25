TeachInteractive.register('local-variants',(root,c)=>{
  const star=c.find('[data-star]');
  let views=0,saved=false;
  function draw(event=''){
    star.setAttribute('aria-pressed',String(saved));
    c.find('output').textContent=event+'模拟预览 '+views+' 次 · '+(saved?'已收藏':'未收藏');
  }
  function reset(){views=0;saved=false;draw()}
  c.on('[data-sample]','click',e=>{views++;draw(e.currentTarget.dataset.sample+'按钮 · ')});
  c.on('[data-star]','click',()=>{saved=!saved;draw()});
  c.on('[data-action="reset"]','click',reset);
  root.querySelectorAll('button').forEach(el=>el.disabled=false);
  c.cleanup(()=>{reset();root.querySelectorAll('button').forEach(el=>el.disabled=true)});
  reset();
});
