// Optional offline author check. Inspect actual text fragments, including clipped ancestors.
({items, print}) => {
  const lesson = document.querySelector('main article.lesson-body') || document.querySelector('main article');
  const excluded = 'script,style,template,textarea,button,select,dialog,[data-homework-feedback],[data-feedback],.quiz-feedback,[aria-hidden="true"]';
  function visible(el) {
    for (let p = el; p; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (p.matches(excluded) || s.display === 'none' || s.contentVisibility === 'hidden' ||
          s.visibility !== 'visible' || Number(s.opacity) === 0 || p.matches('details:not([open])')) return false;
    }
    return true;
  }
  const nodes = el => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const all = [];
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (n.textContent.trim() && visible(n.parentElement)) all.push(n);
    }
    return all;
  };
  function inspect(t) {
    const el = t.parentElement;
    const range = new Range();
    range.selectNodeContents(t);
    const box = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    if (style.color === 'rgba(0, 0, 0, 0)' || parseFloat(style.fontSize) < 1) return 'transparent';
    if (!print) el.scrollIntoView({block:'center', inline:'center', behavior:'instant'});
    let clipped = false, overlay = false;
    const rects = Array.from(range.getClientRects()).filter(r => r.width > 0 && r.height > 0);
    if (!rects.length) return 'empty';
    for (const r of [rects[0], rects.at(-1)]) {
      let x = r.x + r.width / 2, y = r.y + r.height / 2;
      for (let p = el; p; p = p.parentElement) {
        const s = getComputedStyle(p);
        const b = p.getBoundingClientRect();
        if (s.clipPath !== 'none' || s.clip !== 'auto') {
          if (b.width <= 1 || b.height <= 1 || s.clipPath === 'inset(50%)') return 'clipped';
          clipped = true;
        }
        for (const [v, a, z, mode] of [[x,b.left,b.right,s.overflowX],[y,b.top,b.bottom,s.overflowY]]) {
          if (['clip','hidden'].includes(mode) && (z-a <= 1 || v < a || v >= z)) return 'clipped';
        }
      }
      if (print) continue;
      if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) {
        clipped = true;
        continue;
      }
      const front = document.elementFromPoint(x,y);
      if (front && !el.contains(front) && !front.contains(el)) {
        for (let p = front; p; p = p.parentElement) {
          const s = getComputedStyle(p);
          if (s.position === 'fixed' && p.getBoundingClientRect().height >= innerHeight &&
              s.opacity === '1' && s.backgroundColor.startsWith('rgb(')) return 'covered';
        }
        overlay = true;
      }
    }
    if (overlay || clipped || box.width < 1) return 'inspect';
    return 'visible';
  }
  const seen = [];
  let previous;
  for (const item of items) {
    const el = document.getElementById(item.id);
    const texts = el ? nodes(el) : [];
    const preview = texts.map(t => t.textContent.trim()).join(' ');
    const row = {...item, text:preview, status:'visible'};
    const rect = el?.getBoundingClientRect();
    if (el) row.box = [rect.width,rect.height].map(Math.round);
    if (!el || !lesson?.contains(el)) row.status = 'missing';
    else if (previous && (previous.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING)) row.status = 'order';
    else if (!texts.length) row.status = 'hidden';
    else {
      const states = texts.map(inspect);
      const bad = states.filter(s => !['visible','inspect'].includes(s));
      if (bad.length === states.length) row.status = bad[0];
      else if (states.some(s => s !== 'visible')) row.status = 'inspect';
    }
    if (el) previous = el;
    seen.push(row);
  }
  return seen;
}
