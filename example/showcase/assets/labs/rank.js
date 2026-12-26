TeachInteractive.register('local-rank',(root,c)=>{
  const list=c.find('ol'), cards=[...list.children], inputs=[...root.querySelectorAll('[data-scores] input')];
  const buttons=[...root.querySelectorAll('[data-mode]')], read=c.find('[data-read]'), verdict=c.find('[data-verdict]');
  const query=c.find('[data-test] input'), work=c.find('[data-work]'), arrange=rowMotion(list,c);
  const ids=[1,2,3,4];
  let stage='raw', scores=[];
  function valid(){
    scores=inputs.map(input=>input.valueAsNumber);
    inputs.forEach((input,i)=>input.setAttribute('aria-invalid',String(!Number.isInteger(scores[i])||scores[i]<0||scores[i]>100)));
    return inputs.every(input=>input.getAttribute('aria-invalid')==='false');
  }
  const score=id=>scores[id-1];
  function audit(order){
    for(let i=1;i<4;i++){
      const a=order[i-1], b=order[i];
      if(score(a)<score(b))return a+' 号 '+score(a)+' 分排在 '+b+' 号 '+score(b)+' 分前面。先把高分排在前。';
    }
    const groups=[...new Set(order.map(score))].map(n=>order.filter(id=>score(id)===n)).filter(g=>g.length>1);
    if(!groups.length)return '分数降序正确。没有同分者，无法检验同分先后。';
    const passed=groups.every(g=>g.every((id,i)=>!i||g[i-1]<id));
    return '分数降序正确。'+groups.map(g=>score(g[0])+' 分 '+g.join('→')+(g.every((id,i)=>!i||g[i-1]<id)?' 保序':' 颠倒')).join('，')+'。'+(passed?'本次符合要求。':'请对照报名号。');
  }
  function draw(move=true){
    const good=valid(), ready=good&&stage!=='raw';
    buttons.forEach(btn=>{
      btn.disabled=btn.dataset.mode==='reg'?!good:!ready;
      btn.setAttribute('aria-pressed',String(btn.dataset.mode===stage));
    });
    const order=stage==='raw'?[3,1,4,2]:ids.slice();
    if(good&&(stage==='stable'||stage==='reverse')){
      order.sort((a,b)=>score(b)-score(a)||(stage==='reverse'?b-a:a-b));
    }
    cards.forEach((el,i)=>{
      el.querySelector('span').textContent=inputs[i].getAttribute('aria-invalid')==='true'?'待改':scores[i]+' 分';
      el.dataset.tie=good&&scores.filter(s=>s===scores[i]).length>1?'yes':'no';
    });
    arrange(order.map(id=>cards[id-1]),move);
    const label={raw:'导入顺序',reg:'报名顺序',stable:'稳定排分',reverse:'同分反序'}[stage];
    read.textContent=!good?'请把“待改”的分数填为 0 至 100 的整数。':label+' '+order.join(' → ')+'。'+(stage==='raw'?'先按报名号排好。':stage==='reg'?'这是两种排分方式共同的起点。':audit(order));
  }
  function clear(){verdict.textContent='用上方分数核对，号码 1 到 4 各填一次。';}
  function check(){
    const digits=query.value.replace(/[、,，\s→]/g,'');
    verdict.textContent=!valid()?'请先修正分数。':digits.split('').sort().join('')!=='1234'?'请按榜单顺序填 1、2、3、4 各一次，不能漏号或重复。':digits+'　'+audit(digits.split('').map(Number));
  }
  function reset(){inputs.forEach(el=>el.value=el.defaultValue);stage='raw'; query.value='';clear();draw(false);}
  buttons.forEach(btn=>c.listen(btn,'click',()=>{stage=btn.dataset.mode;draw();}));
  inputs.forEach(input=>c.listen(input,'input',()=>{stage='raw';clear();draw(false);}));
  c.listen(query,'input',clear);
  c.listen(query,'keydown',e=>{if(e.key==='Enter'){e.preventDefault();check();}});
  c.on('[data-check]','click',check);
  c.on('[data-action="reset"]','click',reset);
  c.cleanup(()=>{reset();work.hidden=true;list.append(...cards);});
  work.hidden=false;
  reset();
  // 等宽单行。按目标次序逐个归位，移动的对象从上方通过，其他对象平移让位。
  function rowMotion(row, context) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const cards = [...row.children];
    let clip, lift, width;
    function stop() {
      clip?.cancel();
      clip = null;
      for (const card of cards) card.style.transform = '';
    }
    function measure() {
      const room = reduced.matches || !window.anime ? 0 : Math.max(...cards.map(el => el.offsetHeight)) + 8;
      const size = row.getBoundingClientRect().width;
      if (width === size && lift === room) return;
      stop();
      width = size;
      lift = room;
      row.style.paddingBlockStart = lift + 'px';
    }
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    context.listen(reduced, 'change', measure);
    context.listen(document, 'visibilitychange', stop);
    context.cleanup(() => { observer.disconnect(); stop(); row.style.paddingBlockStart = ''; });
    measure();

    return (next, animate = true) => {
      stop();
      const order = [...row.children], steps = [];
      if (order.every((node, i) => node === next[i])) return;
      row.append(...next);
      measure();
      if (!animate || !lift) return;
      const slots = next.map(el => el.getBoundingClientRect().left);
      next.forEach((card, i) => {
        const from = order.indexOf(card);
        if (from === i) return;
        const before = order.slice();
        order.splice(i, 0, ...order.splice(from, 1));
        steps.push({card, before, after: order.slice()});
      });
      const clock = {step: 0};
      function draw() {
        const i = Math.min(Math.floor(clock.step), steps.length - 1);
        const {card, before, after} = steps[i], t = clock.step - i;
        const slide = Math.min(1, Math.max(0, 2 * t - .5));
        const height = lift * Math.min(1, 4 * t, 4 * (1 - t));
        next.forEach((node, j) => {
          const start = slots[before.indexOf(node)], end = slots[after.indexOf(node)];
          const dx = start + (end - start) * slide - slots[j];
          node.style.transform = `translate(${dx}px, ${node === card ? -height : 0}px)`;
        });
      }
      draw();
      clip = anime.animate(clock, {step: steps.length, duration: 680 * steps.length,
        ease: 'linear', onUpdate: draw, onComplete: stop});
    };
  }
});
