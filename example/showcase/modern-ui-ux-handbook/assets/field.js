(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const groups = all('.group'), cards = all('.cards article');
  const query = $('#query'), dialog = $('#builder'), quiz = $('#quiz');
  const byId = new Map(cards.map(card => [card.id,card]));
  const storage = 'teach-pro.ui-guide.selection.v1';
  const name = card => card.querySelector('h3').firstChild.textContent.trim();
  const prompt = card => name(card) + '（' + card.querySelector('small').textContent + '）　' + card.querySelector('p').textContent;
  const clean = s => s.toLowerCase().replace(/[\s，。／、：·_-]/g,'');
  const words = new Map(cards.map(c => [c,clean(c.dataset.terms+' '+c.querySelector('h3').textContent+' '+c.querySelector('p').textContent+' '+c.querySelector('.sample').textContent)]));
  const loose = s => clean(s).replace(/(我想让|我想|我要|想要|一个|这个|请问|那种|功能|怎么|什么|东西|叫做|如何|可以|的时候|的|了|吗|点一下)/g,'');
  const selected = new Set();
  try {for(const id of JSON.parse(localStorage.getItem(storage)||'[]')) if(byId.has(id)) selected.add(id);} catch {}
  let hide=false, timer;
  function toast(msg){
    clearTimeout(timer); $('#feedback').textContent=msg;
    timer=setTimeout(()=>$('#feedback').textContent='',2000);
  }
  function sync(){
    $('#cart b').textContent=selected.size;
    for(const c of cards){
      const on=selected.has(c.id), button=c.querySelector('.add');
      c.classList.toggle('selected',on);
      button.textContent=on?'✓ 已加入':'＋ 加入需求';
      button.setAttribute('aria-pressed',on);
      button.setAttribute('aria-label',(on?'移除':'加入')+name(c));
      c.querySelector('.copy').setAttribute('aria-label','复制'+name(c)+'提示词');
    }
    try {localStorage.setItem(storage,JSON.stringify([...selected]));}
    catch {dialog.querySelector('p').textContent='当前浏览器限制存储，已选项只在本页保留。';}
  }
  function flip(c,on){c.querySelector('.reveal').hidden=on;c.querySelector('.guess').hidden=!on;}
  function route(scroll=false){
    const section=document.getElementById(location.hash.slice(1));
    const g=section?.closest('.group') || groups[0];
    const i=groups.indexOf(g);
    const terms=query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let count=0;
    for(const group of groups){
      let seen=0;
      for(const card of group.querySelectorAll('article')){
        const hit=terms.length?terms.every(q=>words.get(card).includes(clean(q)) || (loose(q).length>=2 && loose(words.get(card)).includes(loose(q))) || clean(group.querySelector('h2').textContent).includes(clean(q))):group===g;
        card.hidden=!hit;
        if(hit)seen++;
      }
      group.hidden=seen===0;count+=seen;
    }
    $('#matches').textContent=terms.length?(count?'匹配 '+count+' 项。清空可回到当前组。':'没有匹配项。试试“托盘”“切换”或英文名称。'):'';
    const links=all('[data-section]');
    for(const link of links)link.removeAttribute('aria-current');
    if(!terms.length){
      links[i].setAttribute('aria-current','page');
      const list=$('.sidenav'), l=links[i];
      if(list.scrollWidth>list.clientWidth)list.scrollLeft=l.offsetLeft-list.clientWidth/2+l.offsetWidth/2;
      if(l.offsetTop+l.offsetHeight>list.offsetTop+list.scrollTop+list.clientHeight || l.offsetTop<list.offsetTop+list.scrollTop)list.scrollTop=l.offsetTop-list.offsetTop;
    }
    $('#turn').hidden=!!terms.length;
    const [prev,next]=all('#turn a');
    prev.href=i?'#'+groups[i-1].id:'#group-16';next.href=i===15?'#group-1':'#'+groups[i+1].id;
    prev.textContent='← '+groups[(i+15)%16].querySelector('h2').lastChild.textContent;
    next.textContent=groups[(i+1)%16].querySelector('h2').lastChild.textContent+' →';
    if(scroll)window.scrollTo({top:0,behavior:'instant'});
    if(section?.matches('article')&&!terms.length)requestAnimationFrame(()=>section.scrollIntoView({block:'center'}));
  }
  function compose(){
    const task=$('#project').value.trim()||'当前应用';
    $('#brief').value=selected.size?'请为'+task+'实现以下交互，沿用现有界面风格。\n'+[...selected].map((id,i)=>(i+1)+'. '+prompt(byId.get(id))).join('\n')+'\n请先指出互相冲突的要求，再给出实现，并逐项列出可手动验证的操作和预期结果。':'';
    $('#copyall').disabled=$('#clear').disabled=!selected.size;
  }
  function parts(){
    const area=$('#parts');area.replaceChildren();
    for(const id of selected){
      const btn=document.createElement('button');btn.textContent=name(byId.get(id))+' ×';
      btn.onclick=()=>{selected.delete(id);sync();parts();};area.append(btn);
    }
    $('#presets').hidden=selected.size>0;
    compose();
  }
  async function copy(text,button){
    try {await navigator.clipboard.writeText(text);}
    catch {
      const area=document.createElement('textarea');area.value=text;
      area.style.cssText='position:fixed;top:0;left:0;opacity:0';
      (dialog.open?dialog:document.body).append(area);area.select();
      let ok=false;try{ok=document.execCommand('copy');}catch{}area.remove();button.focus();
      if(!ok){if(dialog.open){$('#brief').select();button.textContent='已选中，按 Ctrl / ⌘ + C';}else window.prompt('请手动复制这段需求',text);return;}
    }
    const old=button.textContent;button.textContent='✓ 已复制';
    setTimeout(()=>{button.textContent=old.startsWith('✓')?(button.id?'复制完整提示词':'复制提示词'):old;},1400);
  }
  for(const c of cards){
    c.querySelector('.guess').onclick=()=>{flip(c,false);c.querySelector('.copy').focus({preventScroll:true});};
    c.querySelector('.copy').onclick=e=>copy(prompt(c),e.currentTarget);
    c.querySelector('.add').onclick=()=>{
      if(selected.has(c.id))selected.delete(c.id);else selected.add(c.id);
      sync();toast('已选 '+selected.size+' 项，可在“组合提示词”中查看');
    };
  }
  quiz.onclick=()=>{hide=!hide;quiz.setAttribute('aria-pressed',hide);quiz.textContent=hide?'显示全部名称':'看图认名';cards.forEach(c=>flip(c,hide));all('.tip').forEach(t=>t.hidden=hide);};
  $('#cart').onclick=()=>{parts();dialog.showModal();};
  $('#project').oninput=compose;
  $('#copyall').onclick=e=>copy($('#brief').value,e.currentTarget);
  $('#clear').onclick=()=>{selected.clear();sync();parts();};
  const packs=[['close-behavior','close-to-tray','tray-menu','remember-my-choice','background-task-center'],['streaming-response','stop-generating','conversation-branching','attachment-preview']];
  all('[data-pack]').forEach((btn,i)=>btn.onclick=()=>{if(!$('#project').value.trim()||['桌面下载器','AI 对话框'].includes($('#project').value.trim()))$('#project').value=i?'AI 对话框':'桌面下载器';packs[i].forEach(id=>selected.add(id));sync();parts();});
  query.oninput=()=>route(true);
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href^="#group-"]');
    if(!link||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();query.value='';
    if(location.hash!==link.hash)history.pushState(null,'',link.hash);
    route(true);
  });
  function start(){
    if(['#lessons','#review','#roadmap'].includes(location.hash)){location.replace('./handbook.html'+location.hash);return;}
    query.value='';route(true);
  }
  window.addEventListener('hashchange',start);
  document.body.classList.add('ready');sync();start();
})();
