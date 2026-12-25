TeachInteractive.register('local-split', (root,c) => {
  const $ = c.find, bar = $('input'), play = $('[data-play]'), more = $('.more'), main = $('.main');
  const pointer = $('.pointer'), options = $('.options'), receipt = $('.receipt');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!window.anime) { $('.controller').hidden = $('.paths').hidden = true; return; }
  const frame = {seconds:0};
  let route='PDF', manual=false, time=0, stage=0;
  const clip=window.anime.animate(frame,{seconds:[0,6], duration:6000, autoplay:false, ease:'linear',
    onUpdate:()=>draw(frame.seconds), onComplete:()=>{pause();draw(6)}});
  const requestAt=()=>route==='PNG'?1:3;
  const stops=()=>route==='PNG'?[0,1,2,3,6]:[0,1,2,3,4,5,6];
  const clamp=n=>Math.max(0,Math.min(1,n));
  const curve=n=>clamp(n)**2*(3-2*clamp(n));
  function draw(t){
    time=Math.round(t*100)/100;
    const direct=route==='PNG', start=requestAt(), progress=clamp((time-start)/2);
    stage=time<1?0:time<start?1:progress<1?2:3;
    const open=stage===1, busy=stage===2, done=stage===3, pct=Math.floor(progress*100);
    const heading=['准备导出','菜单已展开','正在导出 '+route,'已生成 '+route][stage];
    const detail=[direct?'点主区会直接使用默认的 PNG 格式。':'试点箭头，看看请求数会不会增加。',
      '只显示可选格式。现在按 Esc 收起，仍然没有请求。',
      '已发出一次请求。两区暂时锁定，防止重复导出。','这次生成了一个文件。下次点主区依然导出 PNG。'][stage];
    if ($('.phase').textContent!==heading) $('.phase').textContent=heading;
    $('.explain').textContent=detail;
    $('[data-count]').textContent=stage>=2?'1':'0';
    $('[data-file]').textContent=done?'1':'0';
    $('.clock').textContent=time.toFixed(2)+' s';
    bar.value=time;
    main.disabled=more.disabled=false;
    main.setAttribute('aria-disabled',String(busy));
    more.setAttribute('aria-disabled',String(busy));
    more.setAttribute('aria-expanded',String(open));
    options.hidden=!open; receipt.hidden=open;
    receipt.classList.toggle('ok',done);
    $('.main span').textContent=busy?'导出中 '+pct+'%':'导出 PNG';
    $('.receipt strong').textContent=done?'暮色山脊.'+route.toLowerCase():busy?'正在生成 '+route:'尚未生成文件';
    $('.receipt span').textContent=done?'模拟导出成功':busy?'请等待任务完成':'主区直出 · 箭头展开';
    $('[data-route="PNG"]').setAttribute('aria-pressed',String(direct));
    $('[data-route="PDF"]').setAttribute('aria-pressed',String(!direct));
    const choose=curve((time-1.42)/1.1), approach=curve(time/.8), leave=curve((time-start-.12)/.6);
    const x0=direct?52:89;
    const x=18+(x0-18)*approach+(direct?0:(57-x0)*choose)+18*leave;
    const y=125-98*approach+(direct?0:(route==='JPG'?98:54)*choose)+23*leave;
    pointer.hidden=manual||reduced.matches||time>start+.8;
    pointer.style.left=x+'%'; pointer.style.top=y+'px';
    const ripple=clamp((time-(time>=start?start:1))/.45);
    $('.pointer i').style.transform='scale('+(.4+ripple)+')';
    $('.pointer i').style.opacity=time<1?'0':String(1-ripple);
    for(const item of options.children) item.classList.toggle('aim',open&&!manual&&choose>.8&&item.dataset.format===route);
  }
  function pause(){clip.pause();play.textContent='播放'}
  function seek(t){pause();clip.seek(t*1000,true);draw(t)}
  function startPlayback(){
    if(reduced.matches) return;
    play.textContent='暂停';clip.play();
  }
  function reset(r='PDF'){route=r;manual=false;seek(0)}
  function submit(format){
    if(stage===2)return;
    manual=true;route=format;seek(requestAt());
    if(format!=='PNG')more.focus({preventScroll:true});
    if(reduced.matches)seek(requestAt()+2);else startPlayback();
  }
  function dismiss(){reset(); more.focus({preventScroll:true})}
  c.on('[data-route]','click',e=>reset(e.currentTarget.dataset.route));
  c.on('[data-play]','click',()=>{
    if(!clip.paused)return pause();
    manual=false;
    if(time>=6)seek(0);
    startPlayback();
  });
  c.on('input','input',()=>{manual=false;seek(bar.valueAsNumber)});
  c.on('[data-back]','click',()=>{manual=false;seek(stops().reverse().find(n=>n<time)??0)});
  c.on('[data-step]','click',()=>{manual=false;seek(stops().find(n=>n>time)??0)});
  c.on('[data-action="reset"]','click',()=>reset());
  c.on('.main','click',()=>submit('PNG'));
  c.on('.more','click',()=>{
    if(stage===2)return;
    if(stage===1)return dismiss();
    route='PDF'; manual=true;seek(1);
  });
  c.on('[data-format]','click',e=>submit(e.currentTarget.dataset.format));
  c.listen(document,'keydown',e=>{
    if(e.key==='Escape' && stage===1 && root.contains(document.activeElement)) {e.preventDefault();dismiss()}
  });
  c.listen(document,'visibilitychange',()=>{if(document.hidden)pause()});
  function preference(){pause();play.hidden=reduced.matches;draw(time)}
  c.listen(reduced,'change',preference);
  c.cleanup(()=>{pause();clip.revert();route='PDF';manual=false;draw(0);main.disabled=more.disabled=true});
  preference();
});
