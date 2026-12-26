TeachInteractive.register('local-siren', (root,c) => {
  const get=c.find, dir=get('[data-dir]'), speed=get('[data-speed]'), time=get('[data-time]'), play=get('[data-play]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'), stops=Array.from(root.querySelectorAll('[data-stop]'));
  const attr=(key,name,val)=>get('[data-'+key+']').setAttribute(name,val);
  const show=(key,val)=>{ get('[data-'+key+']').textContent=val; };
  const num=x=>String(+x.toFixed(2)), sec=t=>(t/1000).toFixed(3);
  function model(t) {
    const v=speed.valueAsNumber, sign=Number(dir.value);
    const shift=sign*v*0.2, dist=102-shift, end=Math.round(200+dist/0.34);
    const car=102-sign*v*t/1000;
    return {v,dist,car,end,sign,at:[0,200,300,end],gap:end-300,
      a:Math.min(102,t*0.34), b:Math.min(dist,Math.max(0,t-200)*0.34)};
  }
  function draw(ms) {
    const t=Math.max(0,Math.min(530,Math.round(ms))), m=model(t);
    const x=d=>591-d*4.5, xb=x(m.dist);
    time.value=t;
    show('clock',sec(t)+' 秒');
    show('v',num(m.v));
    show('vehicle',(m.v===0?'车静止':m.sign===1?'车向右':'车向左')+' · 距你 '+num(m.car)+' 米');
    attr('car','transform','translate('+x(m.car)+' 60) scale('+m.sign+' 1)');
    attr('road','d','M52 60H591M132 120H591'+(t<200?'':'M'+xb+' 182H591'));
    attr('track','d',t<200?'':'M'+xb+' 64V182');
    attr('path-a','d','M132 120H'+x(102-m.a));
    attr('dot-a','cx',x(102-m.a));
    attr('path-b','d',t<200?'':'M'+xb+' 182H'+x(m.dist-m.b));
    attr('dot-b','visibility',t<200?'hidden':'visible');
    attr('dot-b','x',x(m.dist-m.b)-6);
    const first=t<300?'A 还剩 '+num(102-m.a)+' 米':'A 已到 · 0.300 秒';
    const second=t<200?'B 尚未发出':t>=m.end?'B 已到 · '+sec(m.end)+' 秒':'B 还剩 '+num(m.dist-m.b)+' 米';
    show('label-a',first); show('label-b',second);
    get('svg').setAttribute('aria-label',sec(t)+' 秒，'+first+'，'+second);
    stops.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(t===m.at[i])));
    const msg=t===0?'A 刚从 102 米外出发。车上的警笛还在响。':
      t===200?'B 刚从 '+num(m.dist)+' 米外发出。A 已走 '+num(m.a)+' 米。':
      t<200?'A 从 102 米外出发，已走 '+num(m.a)+' 米。B 要等到第 0.200 秒才发出。':
      t<300?'B 从 '+num(m.dist)+' 米外发出。此刻 A 已走 '+num(m.a)+' 米，B 已走 '+num(m.b)+' 米。':
      t===300?'A 刚到，B 还在路上，离你还有 '+num(m.dist-m.b)+' 米。':
      t<m.end?'A 到达后，你又等了 '+sec(t-300)+' 秒。B 离你还有 '+num(m.dist-m.b)+' 米。':
      '到达间隔 '+sec(m.end)+' − 0.300 = '+sec(m.gap)+' 秒。100 次振动 ÷ '+sec(m.gap)+' 秒 '+(m.v?'≈ ':'= ')+Math.round(100000/m.gap)+' Hz，'+(!m.v?'与原音相同。':m.sign===1?'音调升高。':'音调降低。');
    get('output').textContent=msg;
  }
  let clip=null;
  const clock={ms:0};
  function pause(){if(clip)clip.pause();play.textContent='播放';}
  function seek(t){pause();if(clip)clip.seek(clip.duration*t/530);draw(t);}
  function reset(){speed.value=17;dir.value=1;seek(200);}
  if(window.anime)clip=window.anime.animate(clock,{ms:[0,530],ease:'linear',duration:7950,autoplay:false,onUpdate:()=>draw(clock.ms),onComplete:pause});
  function pref(){pause();play.hidden=reduced.matches||!clip;}
  c.on('[data-play]','click',()=>{
    if(!clip || !clip.paused)return pause();
    if(time.valueAsNumber>=model(0).end)seek(0);
    play.textContent='暂停'; clip.play();
  });
  c.on('[data-time]','input',()=>seek(time.valueAsNumber));
  function adjust(){seek(stops[3].getAttribute('aria-pressed')==='true'?model(0).end:time.valueAsNumber);}
  c.on('[data-speed]','input',adjust);
  c.on('[data-dir]','change',adjust);
  c.on('[data-stop]','click',e=>seek(model(0).at[Number(e.currentTarget.dataset.stop)]));
  c.on('[data-action="reset"]','click',reset);
  c.listen(document,'visibilitychange',()=>{if(document.hidden)pause();});
  c.listen(reduced,'change',pref);
  c.cleanup(()=>{pause();if(clip)clip.revert();clip=null;reset();});
  pref();reset();
});
