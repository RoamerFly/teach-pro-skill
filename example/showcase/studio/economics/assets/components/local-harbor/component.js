TeachInteractive.register('local-harbor',(root,c)=>{
  if(!window.anime){root.querySelectorAll('.dock-ui').forEach(el=>el.hidden=true);return;}
  const bar=c.find('input'), play=c.find('[data-play]'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const bus=c.find('[data-bus]'),boat=c.find('[data-boat]'),orders=Array.from(root.querySelectorAll('[data-order]')),pays=Array.from(root.querySelectorAll('[data-pay]'));
  let price=5;
  const state={minute:0};
  function draw(t){
    const n=Math.floor(t+0.000001),jobs=Math.max(0,Math.floor((n-20)/10)),earned=price*jobs,d=earned-12;
    bar.value=n;
    bus.setAttribute('transform','translate('+(12+501*t/60)+' 121)');
    boat.setAttribute('transform','translate('+(12+501*Math.min(t/20,1))+' 199)');
    const stage=n===0?'出发':n<20?'途中':n===20?'快船到岸':n===60?'公交到站':'接单中';
    const time=n===60?'09:00':'08:'+String(n).padStart(2,'0');
    c.find('[data-clock]').textContent=time+'　'+stage;
    c.find('[data-wage]').textContent='每单 '+price+' 元';
    c.find('[data-earned]').textContent='已收 '+earned+' 元';
    c.find('[data-diff]').textContent=d===0?'持平':(d>0?'多 ':'少 ')+Math.abs(d)+' 元';
    c.find('[data-diff]').setAttribute('fill',d<0?'#ffbe7c':'#8ef4dd');
    orders.forEach((el,i)=>{el.setAttribute('fill',i<jobs?'#06745f':'#305466');el.setAttribute('stroke',i===jobs&&n>=20?'#ffce8c':'none');el.setAttribute('stroke-width',2);});
    pays.forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.pay)===price));
    const line=n<20?'两边都买了票，快船多花了 12 元。':n<30?'已经到岸，第一单还没做完。到 08:30 才有收入。':
      '完成 '+jobs+' 单，收入 '+earned+' 元，'+(d===0?'恰好抵消多付的 12 元。':d<0?'还差 '+(-d)+' 元才能补回票价差。':'扣除多付的票款还多 '+d+' 元。');
    c.find('output').textContent=line;
    bar.setAttribute('aria-valuetext',time+' '+line);
  }
  const anim=window.anime.animate(state,{minute:[0,60],duration:12000,ease:'linear',autoplay:false,onUpdate:()=>draw(state.minute),onComplete:pause});
  function pause(){anim.pause();play.textContent='播放';}
  function seek(n){pause();anim.seek(n*200);draw(n);}
  c.on('[data-play]','click',()=>{if(!anim.paused)return pause();if(bar.valueAsNumber===60)seek(0);play.textContent='暂停';anim.play();});
  c.on('[data-step]','click',()=>seek([20,30,40,50,60].find(t=>t>bar.valueAsNumber)??0));
  c.on('input','input',()=>seek(bar.valueAsNumber));
  pays.forEach(el=>c.listen(el,'click',()=>{price=Number(el.dataset.pay);seek(bar.valueAsNumber);}));
  c.on('[data-action="reset"]','click',()=>{price=5;seek(0);});
  function mode(){pause();play.hidden=reduced.matches;}
  c.listen(reduced,'change',mode);
  c.listen(document,'visibilitychange',()=>{if(document.hidden)pause();});
  c.cleanup(()=>{anim.revert();price=5;draw(0);});
  mode();draw(0);
});
