'use strict';
const el = id => document.getElementById(id);
const modes = document.querySelectorAll('[data-mode]');
const widget = document.querySelector('.widget');
const choices = el('options').querySelectorAll('button');

function setOpen(open) {
  el('options').hidden = !open;
  el('toggle').setAttribute('aria-expanded', String(open));
}
function chooseMode(split) {
  setOpen(false);
  for (const mode of modes) mode.setAttribute('aria-pressed', String((mode.dataset.mode === 'split') === split));
  el('save').hidden = !split;
  el('toggle').querySelector('span').hidden = split;
  el('toggle').setAttribute('aria-label', split ? '更多保存方式' : '下载');
  choices[0].textContent = split ? '另存副本' : 'PNG 图片';
  choices[1].textContent = split ? '下载文件' : 'JPG 图片';
  el('term').textContent = split ? 'Split Button' : 'Menu Button';
  el('hint').textContent = split ? '左侧直接保存草稿，箭头打开更多选项。' : '整块按钮只展开菜单，选定格式后才下载。';
  el('status').textContent = split ? '试试分别点击「保存」和右侧箭头' : '点击「下载」，再选一种格式';
}
for (const mode of modes) mode.onclick = () => chooseMode(mode.dataset.mode === 'split');
el('save').onclick = () => {
  setOpen(false);
  el('status').textContent = '草稿已保存，点击主按钮就能完成操作。';
};
el('toggle').onclick = () => setOpen(el('options').hidden);
for (const choice of choices) choice.onclick = () => {
  el('status').textContent = '模拟执行「' + choice.textContent + '」';
  setOpen(false);
  el('toggle').focus();
};
widget.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    setOpen(false);
    el('toggle').focus();
  }
});
document.addEventListener('click', event => { if (!widget.contains(event.target)) setOpen(false); });
widget.addEventListener('focusout', event => { if (!widget.contains(event.relatedTarget)) setOpen(false); });
