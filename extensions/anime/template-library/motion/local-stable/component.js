TeachInteractive.register('local-stable', (root, c) => {
  if (!window.anime) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const list = c.find('ol'), items=[...list.children];
  const ordered=[...items].sort((a,b)=>Number(a.dataset.n)-Number(b.dataset.n));
  const clips=[];
  function stop(){clips.splice(0).forEach(a=>a.revert());}
  function arrange(sorted, animate=true){
    stop();
    const left = items.map(el=>el.getBoundingClientRect().left);
    const next = sorted ? ordered : items;
    list.append(...next);
    c.find('output').textContent=sorted ? '从小到大 · 甲仍在丙之前' : '原序 · 两个 3 分别排在第 1 和第 3 位';
    if (animate && !reduced.matches) items.forEach((el,i)=>{
      const dx=left[i]-el.getBoundingClientRect().left;
      if (dx) clips.push(anime.animate(el,{x:[dx,0],y:[0,dx>0?-42:42,0],duration:1150,ease:'inOutQuad'}));
    });
  }
  c.on('[data-sort]','click',()=>arrange(true));
  c.on('[data-action="reset"]','click',()=>arrange(false));
  c.listen(reduced,'change',stop);
  c.listen(window,'resize',stop);
  c.cleanup(()=>arrange(false,false));
  arrange(false,false);
});
