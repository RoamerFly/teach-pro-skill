TeachInteractive.register('local-window', (root,c)=>{
  const original=root.innerHTML, get=c.find;
  c.cleanup(()=>{root.innerHTML=original});
  const start=get('[data-start]'), extra=get('[data-extra]');
  function draw(){
    const a=+start.value, b=a+4, n=+extra.value, lo=Math.max(1,a-n), hi=Math.min(100000,b+n);
    get('[data-top]').textContent=a; get('[data-pad]').textContent=n;
    const frag=document.createDocumentFragment();
    for(let i=lo;i<=hi;i++){
      const row=document.createElement('div'), live=i>=a&&i<=b;
      row.className=live?'seen':'spare';
      row.textContent='第 '+i+' 行　'+(live?'视口内':'缓冲');
      frag.append(row);
    }
    get('.band').replaceChildren(frag);
    get('[role=status]').textContent='可见 '+a+' – '+b+'，绘制 '+lo+' – '+hi+'，共 '+(hi-lo+1)+' 行。';
  }
  for(const b of root.querySelectorAll('[data-edge]')) c.listen(b,'click',()=>{start.value=b.dataset.edge;draw()});
  c.listen(start,'input',draw); c.listen(extra,'input',draw);
  c.listen(get('[data-reset]'),'click',()=>{start.value=4001;extra.value=2;draw()});
  draw();
});
