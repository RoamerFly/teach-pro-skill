TeachInteractive.register('local-shear', (root, c) => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const slider = c.find('input'), svg = c.find('svg'), handle = c.find('[data-handle]');
  const play = c.find('[data-play]'), cut = c.find('[data-cut]');
  const set = (key, d) => c.find('[data-'+key+']').setAttribute('d',d);
  const label = (key,x,y,text) => {
    const t=c.find('[data-'+key+']');
    t.setAttribute('x',x); t.setAttribute('y',y); t.textContent=text;
  };
  let dx=4, h=3, joined=false, grip=null, clip=null, destination=0;
  const stop = () => { clip?.cancel(); clip=null; };
  function draw() {
    const shift=40*dx, left=60+shift, right=left+240, y=204-40*h;
    const s=Math.hypot(h,dx), side=Number.isInteger(s)?String(s):s.toFixed(s-h<.005?3:2);
    slider.value=dx;
    c.find('pattern').setAttribute('x', joined?left:60);
    set('target', 'M'+left+' '+y+'H'+right+'V204H'+left+'Z');
    set('face', 'M'+left+' '+y+'H'+right+'L300 204H'+left+'Z');
    set('piece','M60 204L'+left+' '+y+'V204Z');
    c.find('[data-piece]').setAttribute('transform', 'translate('+(joined?240:0)+' 0)');
    set('angle','M'+left+' '+y+'V204h13v-13h-13');
    label('h',left+34,204-20*h+7,'高 '+h);
    label('b',180+(joined?shift:0),230,'底 6');
    label('side',Math.max(105,48+shift/2),204-20*h-12,joined||dx<2.3?'':'侧边'+(Number.isInteger(s)?' ':' ≈ ')+side);
    handle.setAttribute('transform','translate('+shift+' '+(y-84)+')');
    handle.style.display=joined?'none':'';
    const result='右移 '+dx+' 厘米 · 原图侧边'+(Number.isInteger(s)?' ':'约 ')+side+' 厘米 · 面积 6 × '+h+' = '+6*h+' 平方厘米';
    c.find('output').textContent=result;
    cut.disabled=dx===0;
    cut.textContent=joined?'放回三角形':'拼成长方形';
    c.find('[data-lift]').textContent=h===3?'抬高 1 厘米':'降低 1 厘米';
    play.textContent=clip?'暂停':(reduced.matches||!window.anime?'':'慢慢')+(destination===0?'回正':'右推');
    const note=joined?'三角形向右平移 6 厘米，填满缺口。现在有 6 列、'+h+' 排，每格 1 平方厘米。':
      dx===0?'侧边与底垂直，侧边本身就是高。图形已经是长方形。':
      '每小格边长 1 厘米。'+(h===4?'比原来多一排，面积增加 6 平方厘米。':'上下两条虚线相隔 3 厘米。')+' 顺着带直角标记的线剪开，左边的三角形能填满右侧缺口。';
    c.find('figcaption').textContent=note;
    svg.setAttribute('aria-label',result+'。'+note);
  }
  function locate(x) {
    if (!Number.isFinite(x)) return;
    dx=Math.max(0,Math.min(4,Math.round(x*10)/10));
    joined=false; draw();
  }
  function adjust(x) {
    stop(); destination=x>=4?0:4; locate(x);
  }
  const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x;
  c.listen(handle,'pointerdown',e=>{
    if (e.button!==0 || grip) return;
    stop(); draw();
    grip={id:e.pointerId,start:point(e),x:dx};
    handle.setPointerCapture(e.pointerId);
  });
  c.listen(handle,'pointermove',e=>{
    if (e.pointerId===grip?.id) adjust(grip.x+(point(e)-grip.start)/40);
  });
  c.listen(handle,'lostpointercapture',()=>{grip=null;});
  c.on('input','input',()=>adjust(slider.valueAsNumber));
  c.on('[data-play]','click',()=>{
    if (clip) { stop(); draw(); return; }
    if (reduced.matches || !window.anime || dx===destination) return adjust(destination);
    const state={x:dx};
    clip=anime.animate(state,{x:destination,duration:Math.abs(destination-dx)*900,ease:'linear',autoplay:false,
      onUpdate:()=>locate(state.x), onComplete:()=>{clip=null;adjust(destination);}});
    joined=false;draw();clip.play();
  });
  c.on('[data-cut]','click',()=>{stop();joined=!joined && dx>0;draw();});
  c.on('[data-lift]','click',()=>{stop();h=7-h;joined=false;draw();});
  function reset(){grip=null;h=3;adjust(4);}
  c.on('[data-action="reset"]','click',reset);
  c.listen(reduced,'change',()=>{stop();draw();});
  c.listen(document,'visibilitychange',()=>{if(document.hidden){stop();draw();}});
  c.cleanup(reset);
  draw();
});
