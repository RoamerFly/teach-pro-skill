'use strict';
// Every preview loads the experiment from its actual lesson, only when visible.
const picker = document.querySelector('.subject-picker');
const subjects = [...picker.querySelectorAll('button')];
const showLesson = (button) => {
  for (const item of subjects) {
    const active = item === button;
    item.setAttribute('aria-pressed', String(active));
    const panel = document.getElementById(item.getAttribute('aria-controls'));
    panel.hidden = !active;
    const screen = panel.querySelector('.trial-screen');
    // Removing the previous frame stops playback and releases its audio context.
    if (!active) screen.querySelector('iframe')?.remove();
    else if (location.protocol !== 'file:' && !screen.querySelector('iframe')) {
      const frame = document.createElement('iframe');
      frame.title = panel.querySelector('h3').textContent + ' · 课内实验';
      frame.dataset.liveLesson = '';
      frame.loading = 'lazy';
      frame.src = panel.querySelector('.primary').href;
      screen.append(frame);
    }
  }
};
subjects.forEach(button => button.addEventListener('click', () => {
  showLesson(button);
  const address = new URL(location.href);
  address.searchParams.set('subject', button.getAttribute('aria-controls').replace(/^trial-/, ''));
  address.hash = 'subjects';
  if (location.protocol !== 'file:') history.replaceState(history.state, '', address);
}));
const requested = new URLSearchParams(location.search).get('subject');
showLesson(subjects.find(item => item.getAttribute('aria-controls') === 'trial-' + requested) || subjects[0]);
picker.hidden = false;

const el = id => document.getElementById(id);
const modes = document.querySelectorAll('#labs [data-mode]');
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

const learningPaths = {
  guided: ['跟着示范能做，独立开始时不知道先做哪一步。', '补充课 · 回到第一步', '拆开关键步骤，先一起做，再独立试一次。', '用更短的例子引入新内容，保留必要提示。'],
  transfer: ['原题答对了，条件一变，仍然照搬原步骤。', '补充课 · 对照两个条件', '把两道题并排放，标出哪一步需要换方法。', '继续新内容，先用一道变式检查能否举一反三。'],
  ready: ['能独立解决新问题，还能解释选择这个方法的原因。', '复习安排 · 暂不补课', '把已掌握的内容留到后面穿插复习。', '直接进入新目标，减少提示，增加独立实践。']
};
const plans = [
  '我想学习「{topic}」。请先了解我的目标和基础，安排学习路线，生成第一课的网页教材。以后根据我的作答和疑问继续教学。',
  '请从零系统讲解「{topic}」。按知识之间的依赖关系编写完整网页教材，每个重要概念都用例子解释，合适的地方配上图解和交互演示。',
  '请带我精读我提供的「{topic}」相关资料。按原文顺序解释重点，把图表、术语和结论对应到具体段落，再整理成可查阅的教材。',
  '我想弄明白「{topic}」。先直接回答，再用一个完整例子讲清原因，最后换个条件让我看出区别。',
  '我要复习「{topic}」。根据我提供的考试范围和题型，先用少量练习定位薄弱点，讲清错因，再用变式题检验。',
  '我想通过实践掌握「{topic}」。请设计一个能完成的小项目，先演示核心步骤，再让我独立操作，最后一起检查成果。'
];
let selected = 0;
function showPrompt() {
  const topic = el('goal').value.trim() || '在这里填入你的学习主题';
  el('request').value = '@teach-pro ' + plans[selected].replace('{topic}', () => topic);
  el('request').parentElement.querySelector('[role=status]').textContent = '';
}
function highlight(node) {
  node.classList.remove('updated');
  requestAnimationFrame(() => requestAnimationFrame(() => node.classList.add('updated')));
}
for (const button of document.querySelectorAll('[data-level]')) {
  button.onclick = () => {
    const path = learningPaths[button.dataset.level];
    for (const item of document.querySelectorAll('[data-level]')) item.setAttribute('aria-pressed', String(button === item));
    ['signal', 'support', 'why', 'next'].forEach((id, i) => { el(id).textContent = path[i]; });
    document.querySelector('.focus .node').textContent = button.dataset.level === 'ready' ? '✓' : '＋';
    highlight(document.querySelector('.route'));
  };
}
for (const button of document.querySelectorAll('[data-plan]')) {
  button.onclick = () => {
    selected = Number(button.dataset.plan);
    for (const item of document.querySelectorAll('[data-plan]')) item.setAttribute('aria-pressed', String(button === item));
    showPrompt();
    highlight(document.querySelector('.composer'));
  };
}
el('goal').addEventListener('input', showPrompt);
showPrompt();
for (const button of document.querySelectorAll('[data-copy]')) {
  button.onclick = async () => {
    const target = el(button.dataset.copy);
    const status = button.dataset.copy === 'cli' ? el('cli-result') : button.nextElementSibling;
    if (target === el('request') && !el('goal').value.trim()) {
      status.textContent = '请先填写学习主题';
      el('goal').focus();
      return;
    }
    try {
      await navigator.clipboard.writeText(target.value || target.textContent);
      status.textContent = '已复制';
    } catch {
      if (target.select) target.select();
      else window.getSelection().selectAllChildren(target);
      status.textContent = '已选中文字，请手动复制';
    }
  };
}
const navToggle = el('nav-toggle');
navToggle.onclick = () => navToggle.setAttribute('aria-expanded', String(navToggle.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (!navToggle.contains(event.target)) navToggle.setAttribute('aria-expanded', 'false');
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.focus();
  }
});

// One learner's path through the four stages. No requests or saved learner data.
const stages = [
  ['LEARNER-PROFILE.md', '先了解你的基础', '我看得懂界面，但很难向 AI 说清一个控件该怎么用。', 'Agent 会追问你打算做什么、已经会什么，再用一道入门题确认起点。', '学习目标　能用专业术语描述按钮的行为。'],
  ['index.html', '打开你的第一课', '我想先试一试，点「保存」和点它旁边的箭头有什么区别？', '每课围绕一个具体能力展开。先看例子，再操作图解或实验，把刚学到的概念用在真实场景中。', '交互实验　对照分裂按钮和菜单按钮。'],
  ['learner-chats/', '带着刚写的答案追问', '我把两个控件都写成了菜单按钮，为什么不对？', '连接课内答疑模型后，可以选中文字、附上截图，或让它结合刚填的答案解释差异。', '提示　观察点击左侧文字能否直接保存。'],
  ['learner-submissions/', '换个会话，接着上次学', '读取我的作答和疑难，继续上课。', '本地服务把作答、疑难和对话保存在课程目录。让 Agent 打开原目录，它会推进正式课，按需另配一节或多节补充课。', '下次安排　先辨认另一组按钮，再学习新的控件。']
];
document.querySelectorAll('[data-step]').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-step]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    ['file', 'stage', 'learner', 'response', 'outcome'].forEach((id, i) => {
      document.getElementById(id).textContent = stages[Number(button.dataset.step)][i];
    });
  });
});

// Hash links still lead to complete static explanations when scripts are off.
const labLinks = [...document.querySelectorAll('[data-lab]')];
function selectLab() {
  const chosen = labLinks.find(a => a.hash === location.hash) || labLinks[0];
  for (const link of labLinks) {
    const panel = document.getElementById(link.hash.slice(1));
    const active = link === chosen;
    if (!active && !panel.hidden) {
      const play = panel.querySelector('[data-play]');
      if (play?.textContent === '暂停') play.click();
    }
    panel.hidden = !active;
    link.setAttribute('aria-current', active ? 'true' : 'false');
  }
}
selectLab();
window.addEventListener('hashchange', () => {
  if (labLinks.some(a => a.hash === location.hash)) {
    selectLab();
    document.getElementById('experiments').scrollIntoView({block:'start'});
  }
});
