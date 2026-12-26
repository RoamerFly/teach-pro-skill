TeachInteractive.register('local-phrase', (root, c) => {
  if (!window.anime) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const line=c.find('[data-line]'), [only,...words]=line.children;
  const controls=[...root.querySelectorAll('[data-focus]')];
  const readings=['只有小林借了一本书，其他人没有借。','这里对比借与买。小林只是借了一本书，没有买。','小林只借了一本书，没多借。'];
  let clip;
  function stop(){clip?.revert();clip=null;}
  function focus(index,animate=true){
    stop();
    const order=words.slice();
    order.splice(index,0,only);
    line.replaceChildren(...order.flatMap((word,i)=>i?[' ',word]:[word]));
    only.textContent=index===0?'Only':'only';
    words.forEach((word,i)=>word.classList.toggle('focus',i===index));
    controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    c.find('output').textContent=readings[index];
    if (animate && !reduced.matches) {
      clip=anime.animate([only,words[index]],{y:[0,-8,0],delay:anime.stagger(150),duration:470,ease:'outQuad'});
    }
  }
  controls.forEach((b,i)=>c.listen(b,'click',()=>focus(i)));
  c.listen(reduced,'change',stop);
  c.cleanup(()=>focus(0,false));
  focus(0,false);
});
