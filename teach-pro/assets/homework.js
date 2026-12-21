/* Move the actual answer controls into a lesson-local dialog; never clone saved fields. */
(() => {
  'use strict';
  const doc = document, main = doc.querySelector('main');
  if (!main || !window.HTMLDialogElement || main.dataset.homeworkReady) return;
  main.dataset.homeworkReady = 'true';
  const css = doc.createElement('link'); css.rel = 'stylesheet';
  css.href = new URL('homework.css', doc.currentScript.src).href; doc.head.append(css);
  const candidates = [...main.querySelectorAll('[data-save-key]')].filter(field =>
    !field.closest('.tutor-dialog, [data-tutor], [data-homework-dialog]') &&
    (field.matches('[data-quiz], textarea, select') || field.matches('input:not([type="hidden"]):not([type="password"]):not([type="file"]):not([type="radio"]):not([type="checkbox"])')));
  if (!candidates.length) return;

  const dialog = main.querySelector('[data-homework-dialog]') || doc.createElement('dialog');
  dialog.className = 'homework-dialog'; dialog.dataset.homeworkDialog = '';
  dialog.setAttribute('aria-labelledby', 'homework-title');
  dialog.innerHTML = `<header class="homework-header"><div><p class="homework-course"></p><h2 id="homework-title">本课作业</h2></div><span class="homework-save" role="status"></span><button type="button" class="homework-close" aria-label="关闭作业"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header><div class="homework-workspace"><nav class="homework-list" aria-label="作业题目"></nav><div class="homework-panels"></div></div><footer class="homework-footer"><div><button type="button" data-homework-previous>上一题</button><button type="button" data-homework-next>下一题</button> <button type="button" data-homework-reset>重置本题</button></div><p data-homework-error role="status" hidden></p><button type="button" class="homework-finish">完成并返回课堂</button></footer>`;
  if (!dialog.isConnected) main.append(dialog);
  dialog.querySelector('.homework-course').textContent = main.querySelector('h1')?.textContent || doc.title;
  const list = dialog.querySelector('.homework-list'), panels = dialog.querySelector('.homework-panels');
  const saved = dialog.querySelector('.homework-save');
  const local = main.querySelector('[data-save-status]');
  const error = dialog.querySelector('[data-homework-error]');
  const updateSave = () => {
    const state = local?.parentNode.querySelector('.sync-status')?.dataset.state;
    const failed = local?.dataset.state === 'error';
    const synced = state === 'saved', syncing = state === 'pending';
    const offline = state === 'offline' && location.protocol === 'http:' && location.hostname === '127.0.0.1';
    const text = synced ? '已写入课程目录' : syncing ? '正在同步…'
      : failed ? '浏览器保存失败，请下载备份' : local?.dataset.state === 'saved'
        ? (offline ? '已存浏览器，目录未同步' : '已保存到浏览器') : '';
    if (saved.textContent !== text) saved.textContent = text;
    saved.dataset.state = synced ? 'saved' : syncing ? 'pending' : failed ? 'error' : offline ? 'offline' : 'saved';
  };
  if (local) {
    new MutationObserver(updateSave).observe(local.parentNode, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-state'] });
    updateSave();
  }
  const tasks = [], assigned = new Set(); let current = 0, opener = null;
  const value = field => field.matches('[data-quiz]') ? field.querySelector('input:checked')?.value || '' : field.value || '';
  const complete = task => task.fields.length > 0 && task.fields.every(field => value(field).trim().length > 0);
  const show = index => {
    current = index;
    tasks.forEach((task, i) => { task.panel.classList.toggle('is-current', i === index); task.tab.setAttribute('aria-current', i === index ? 'step' : 'false'); });
    dialog.querySelector('[data-homework-previous]').disabled = index === 0;
    dialog.querySelector('[data-homework-next]').disabled = index === tasks.length - 1;
    error.hidden = true;
    if (dialog.open) tasks[index].tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    dialog.querySelector('[data-homework-reset]').hidden = tasks[index].note || tasks[index].record;
    dialog.querySelector('.homework-finish').textContent = tasks[index].record || tasks[index].note ? '返回课堂' : '完成并返回课堂';
    dialog.querySelector('.homework-panels').scrollTop = 0;
  };
  // Completion is a learner action on this device. Keep answers in the original fields only.
  const scope = (doc.body.dataset.courseKey || 'teach-course') + ':' + location.pathname.split('/').pop();
  const marker = task => scope + ':finished:' + task.fields[0].dataset.saveKey;
  function confirmAnswer(task, finished) {
    if (task.note || task.record) return;
    task.finished = finished;
    try {
      if (finished) localStorage.setItem(marker(task), '1');
      else localStorage.removeItem(marker(task));
    } catch { /* The in-page state remains usable without storage. */ }
  }
  function refreshTask(task) {
    const filled = complete(task);
    const done = filled && (task.note || task.record || task.finished);
    const draft = !done && !task.note && !task.record && task.fields.some(field => value(field).trim());
    task.button.textContent = task.note ? (done ? '已记录疑难' : '记录疑难') : task.record ? (done ? '已记录' : '查看实验记录') : done ? '已作答' : draft ? '继续作答' : '开始作答';
    for (const el of [task.button, task.tab]) {
      el.classList.toggle('is-answered', done);
      el.classList.toggle('is-draft', draft);
      el.dataset.answered = String(done);
    }
    task.button.setAttribute('aria-label', task.title + '：' + task.button.textContent);
    task.tab.querySelector('small').textContent = task.note ? (done ? '已记录' : '按需填写') : task.record ? (done ? '已记录' : '尚未记录') : done ? '已作答' : draft ? '草稿' : '待作答';
    if (task.result) {
      task.fields[0].hidden = !filled;
      task.result.hidden = filled;
    }
  }
  const refresh = () => tasks.forEach(refreshTask);
  let questionSequence = 0;
  const hasQuestion = node => Boolean(node.textContent.trim() || node.matches('img,svg,math,picture') || node.querySelector('img,svg,math,picture'));
  const preview = (owner, paper = false) => {
    const copy = owner.cloneNode(true);
    copy.querySelectorAll('button[data-annotation]').forEach(button => {
      const text = doc.createElement('span'); text.append(...button.childNodes); button.replaceWith(text);
    });
    copy.querySelectorAll('script, style, noscript, template, textarea, input, select, button, details, [data-content-panel], .content-dialog, .answer, [data-answer], [data-homework-feedback], .quiz-feedback, [data-quiz-feedback]').forEach(n => n.remove());
    if (!paper) copy.querySelectorAll('label, .quiz-options, [data-homework-response]:not(:has([data-homework-question]))').forEach(n => n.remove());
    if (paper) for (const label of copy.querySelectorAll('label')) {
      const option = doc.createElement('div');
      option.className = 'homework-paper-option';
      option.append(...label.childNodes);
      label.replaceWith(option);
    }
    const nodes = [copy, ...copy.querySelectorAll('*')], ids = new Map(), prefix = `homework-question-${++questionSequence}-`;
    // SVG definitions and accessible MathML descriptions must resolve inside this
    // copy, without duplicating or depending on the classroom's original IDs.
    for (const node of nodes) if (node.id) { const fresh = prefix + ids.size; ids.set(node.id, fresh); node.id = fresh; }
    for (const node of nodes) {
      for (const attr of ['data-save-key', 'data-quiz', 'data-interactive', 'data-homework', 'data-exercise', 'data-homework-response', 'data-homework-question', 'data-correct-answer', 'data-correct', 'data-feedback']) node.removeAttribute(attr);
      for (const attr of [...node.attributes]) {
        if (attr.name.startsWith('on') || ['tabindex', 'autofocus', 'contenteditable'].includes(attr.name)) {
          node.removeAttribute(attr.name);
          continue;
        }
        let next = attr.value;
        if (['href', 'xlink:href'].includes(attr.name) && next.startsWith('#') && ids.has(next.slice(1))) next = '#' + ids.get(next.slice(1));
        if (['aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns', 'aria-details', 'aria-activedescendant', 'aria-errormessage', 'headers', 'for'].includes(attr.name))
          next = next.split(/\s+/).map(id => ids.get(id) || id).join(' ');
        next = next.replace(/url\(\s*(['"]?)#([^)'"\s]+)\1\s*\)/g, (whole, quote, id) => ids.has(id) ? `url(${quote}#${ids.get(id)}${quote})` : whole);
        if (next !== attr.value) node.setAttributeNS(attr.namespaceURI, attr.name, next);
      }
    }
    if (owner.hasAttribute('data-homework-question') || owner.matches('img,svg,math,picture,figure')) copy.classList.add('homework-question');
    else copy.setAttribute('class', 'homework-question');
    return copy;
  };
  const questionFor = (owner, first, label, title) => {
    // Capture before moving controls. A question may live outside a legacy field wrapper.
    const refs = [owner.getAttribute('aria-describedby'), first.getAttribute('aria-describedby')]
      .filter(Boolean).flatMap(value => value.split(/\s+/));
    const referenced = refs.map(id => doc.getElementById(id)).filter(node => node && main.contains(node));
    const explicit = [...owner.querySelectorAll('[data-homework-question]')].filter(node => !node.parentElement.closest('[data-homework-question]'));
    const box = doc.createElement('div'); box.className = 'homework-question';
    // Quiz-owned prompts move with the live quiz. Only its external prompt needs
    // a separate copy; other tasks can mark several text/figure/formula blocks.
    const sources = owner.matches('[data-quiz]') ? referenced.filter(node => !owner.contains(node)) : explicit.length ? explicit : referenced;
    if (sources.length) {
      for (const source of [...new Set(sources)]) box.append(preview(source));
      return box;
    }
    if (owner.matches('[data-quiz]')) return box;
    if (!owner.matches('textarea,input,select,[data-quiz]')) {
      const content = preview(owner);
      if (hasQuestion(content) && (content.textContent.trim() !== title || content.querySelector('img,svg,math,picture'))) return content;
    }
    // Preserve full question labels used by old lessons; a generic label is not a question.
    if (label && /[？?：:]|怎样|为什么|如何|预测.*[，,]/.test(label.textContent) && label.textContent.trim() !== title) {
      const text = doc.createElement('p'); text.textContent = label.textContent; box.append(text); return box;
    }
    let previous = (owner.matches('textarea,input,select') ? label || first : owner).previousElementSibling;
    if (previous?.matches('p')) box.append(preview(previous));
    return box;
  };
  function add(owner, fields, standalone = false) {
    fields.forEach(field => assigned.add(field));
    const first = fields[0], label = first.id ? main.querySelector(`label[for="${CSS.escape(first.id)}"]`) : null;
    const footer = first.closest('#learning-input');
    const note = Boolean(footer) && (/questions?$/.test(first.dataset.saveKey) || /疑难|追问|讨论/.test(label?.textContent || '') || footer.querySelectorAll('[data-save-key]').length === 1);
    const sourceHeading = [...owner.querySelectorAll('h2,h3,h4,legend')].find(node =>
      !node.closest('details, [data-content-panel], [data-answer], .answer, [data-homework-feedback], [data-quiz-feedback], [data-homework-response]'))?.cloneNode(true);
    sourceHeading?.querySelector('.content-heading-number')?.remove();
    const headingText = sourceHeading?.textContent;
    const record = fields.every(f => f.hasAttribute('data-experiment-record'));
    const rawTitle = owner.dataset.homeworkTitle || headingText || label?.textContent || '学习检查';
    const title = record ? '实验记录' : note ? '本课疑难记录' : owner.hasAttribute('data-homework-optional') && !owner.dataset.homeworkTitle ? '探索前预测（选填）' : rawTitle.trim().slice(0, 100);
    const question = record ? null : questionFor(owner, first, label, title);
    const task = { title, fields, note, optional: owner.hasAttribute('data-homework-optional'), record, finished: false };
    try { task.finished = localStorage.getItem(marker(task)) === '1'; } catch {}
    const entry = doc.createElement('div'); entry.className = 'homework-entry';
    if (standalone) {
      const text = doc.createElement('span'); text.textContent = title; entry.append(text);
      (label || first).before(entry);
    } else if (owner.matches('[data-quiz]')) {
      const classroomQuestion = preview(owner);
      if (hasQuestion(classroomQuestion)) entry.append(classroomQuestion);
      owner.before(entry);
    }
    else {
      if (!owner.querySelector('h2,h3,h4,p,legend') && !owner.getAttribute('aria-describedby')) { const text = doc.createElement('span'); text.textContent = title; entry.append(text); }
      owner.append(entry);
    }
    if (!note && !task.record) {
      const paper = doc.createElement('div');
      paper.className = 'homework-paper';
      // A legacy answer wrapper may also contain its prompt. Preserve that part at the original position.
      const wrappedPrompts = [...owner.querySelectorAll('[data-homework-response] [data-homework-question]')];
      for (const prompt of wrappedPrompts) {
        if (!prompt.closest('[data-quiz]') && !prompt.parentElement.closest('[data-homework-question]')) paper.append(preview(prompt, true));
      }
      for (const quiz of fields.filter(field => field.matches('[data-quiz]'))) {
        const copy = preview(quiz, true);
        copy.removeAttribute('aria-describedby'); // External prompts remain in their original print position.
        paper.append(copy);
      }
      if (fields.some(field => !field.matches('[data-quiz]'))) {
        const blank = doc.createElement('div'); blank.className = 'homework-paper-blank';
        paper.append(blank);
      }
      entry.after(paper);
    }
    const button = doc.createElement('button'); button.type = 'button'; button.className = 'homework-open'; button.dataset.homeworkOpen = '';
    button.dataset.homeworkKey = first.dataset.saveKey; button.setAttribute('aria-haspopup', 'dialog'); button.setAttribute('aria-controls', 'course-homework'); entry.append(button);
    if (note || task.record) button.classList.add('is-note');
    const panel = doc.createElement('section'); panel.className = 'homework-panel'; panel.dataset.homeworkPanel = ''; panel.dataset.homeworkKey = first.dataset.saveKey;
    const heading = doc.createElement('h3'); heading.textContent = title; panel.append(heading);
    if (question && hasQuestion(question)) panel.append(question);
    const response = doc.createElement('div'); response.className = 'homework-response'; panel.append(response);
    // Keep live fields below main so the Tutor's immediate snapshot still sees every answer.
    if (standalone) {
      const lab = first.closest('[data-interactive]');
      if (first.hasAttribute('data-experiment-record') && lab) lab.dataset.experimentRecordId = first.id;
      if (label && !label.contains(first)) response.append(label);
      response.append(first);
      if (record && first.readOnly) {
        if (label && !label.contains(first)) {
          if (label.textContent.trim() === '已提交的实验数据') label.textContent = title;
          label.hidden = true;
        }
        first.hidden = true;
        first.setAttribute('aria-label', '实验记录');
        task.result = doc.createElement('p');
        task.result.className = 'experiment-empty';
        task.result.textContent = '还没有实验记录。在实验中调整参数，再点“记录这次结果”。';
        response.append(task.result);
        if (lab) {
          const visit = doc.createElement('button');
          visit.type = 'button'; visit.className = 'visit-experiment'; visit.textContent = '前往实验';
          visit.addEventListener('click', () => {
            opener = lab.querySelector('input:not(:disabled), select:not(:disabled), button:not(:disabled)') || entry;
            if (!opener.matches('input,select,button')) opener.tabIndex = -1;
            dialog.close();
            opener.scrollIntoView({block: 'center'});
          });
          response.append(visit);
        }
      }
      while (entry.nextElementSibling?.matches('details')) response.append(entry.nextElementSibling);
    } else if (owner.matches('[data-quiz]')) response.append(owner);
    else {
      const explicit = [...owner.querySelectorAll('[data-homework-response]')];
      if (explicit.length) {
        const roots = new Set(explicit);
        for (const field of fields) if (!explicit.some(node => node.contains(field))) {
          let block = field;
          while (block.parentElement !== owner) block = block.parentElement;
          roots.add(block);
          if (field.id) { const fieldLabel = owner.querySelector(`label[for="${CSS.escape(field.id)}"]`); if (fieldLabel) roots.add(fieldLabel); }
        }
        const ordered = [...roots].filter(node => ![...roots].some(other => other !== node && other.contains(node)))
          .sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
        for (const node of ordered) response.append(node);
      }
      else {
        const children = [...owner.children];
        const start = children.findIndex(child => child !== entry && (fields.some(f => child === f || child.contains(f)) || child === label));
        if (start >= 0) children.slice(start).filter(child => child !== entry && !child.matches('.homework-paper')).forEach(child => response.append(child));
      }
    }
    const tab = doc.createElement('button'); tab.type = 'button';
    if (note || task.record) tab.classList.add('is-note');
    const tabTitle = doc.createElement('span'); tabTitle.textContent = title;
    tab.append(tabTitle, doc.createElement('small')); list.append(tab); panels.append(panel);
    task.panel = panel; task.tab = tab; task.button = button; const index = tasks.length; tasks.push(task);
    button.addEventListener('click', () => {
      opener = button; show(index); dialog.showModal();
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      doc.dispatchEvent(new CustomEvent('teach:answers-restored'));
      const field = task.fields.find(f => !f.readOnly) || task.fields[0];
      (field.matches('[data-quiz]') ? field.querySelector('input') : field)?.focus({ preventScroll: true });
    });
    tab.addEventListener('click', () => { show(index); doc.dispatchEvent(new CustomEvent('teach:answers-restored')); });
  }
  // New markup may group several fields; old workspaces are enhanced without changing keys or HTML.
  for (const owner of [...main.querySelectorAll('[data-homework], [data-exercise="open"], [data-quiz]')]) {
    if (owner.closest('[data-homework-dialog]')) continue;
    const fields = candidates.filter(f => !assigned.has(f) && (owner === f || owner.contains(f)));
    if (fields.length) add(owner, fields);
  }
  for (const field of candidates) if (!assigned.has(field)) add(field, [field], true);
  const records = main.querySelector('#learning-input');
  if (records) {
    records.classList.add('learning-record-bar');
    const actions = records.querySelector('.learning-input-actions');
    if (actions) {
      const tools = doc.createElement('details'); tools.className = 'record-tools';
      const summary = doc.createElement('summary'); summary.textContent = '记录工具';
      actions.before(tools); tools.append(summary, actions);
      tools.addEventListener('click', event => { if (event.target.closest('button')) { tools.open = false; summary.focus({ preventScroll: true }); } });
      doc.addEventListener('click', event => { if (!tools.contains(event.target)) tools.open = false; });
      tools.addEventListener('keydown', event => { if (event.key === 'Escape' && tools.open) { event.preventDefault(); event.stopPropagation(); tools.open = false; summary.focus(); } });
    }
  }
  dialog.id = 'course-homework'; show(0); refresh();
  dialog.querySelector('.homework-close').addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-homework-previous]').addEventListener('click', () => { show(current - 1); doc.dispatchEvent(new CustomEvent('teach:answers-restored')); });
  dialog.querySelector('[data-homework-next]').addEventListener('click', () => { show(current + 1); doc.dispatchEvent(new CustomEvent('teach:answers-restored')); });
  dialog.querySelector('[data-homework-reset]').addEventListener('click', () => {
    const task = tasks[current];
    task.panel.querySelectorAll('details[open]').forEach(section => { section.open = false; });
    for (const field of task.fields) {
      if (field.matches('[data-quiz]')) {
        field.querySelectorAll('input[type="radio"]').forEach(radio => { radio.checked = false; });
        field.dispatchEvent(new Event('change', { bubbles: true }));
      } else if (!field.readOnly) {
        field.value = '';
        field.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
    error.dataset.state = 'reset';
    error.textContent = '本题已重置';
    error.hidden = false;
    panels.scrollTop = 0;
    refresh();
  });
  for (const type of ['input', 'change']) panels.addEventListener(type, () => { error.hidden = true; });
  dialog.querySelector('.homework-finish').addEventListener('click', () => {
    const task = tasks[current];
    if (!task.record && !task.note && !task.optional && !complete(task)) {
      error.dataset.state = 'error'; error.textContent = '请先完成这道题，或点右上角关闭后稍后继续。'; error.hidden = false;
      const missing = task.fields.find(f => !value(f).trim());
      (missing?.matches('[data-quiz]') ? missing.querySelector('input:not(:disabled)') : missing)?.focus();
      return;
    }
    confirmAnswer(task, complete(task));
    refreshTask(task);
    dialog.close();
  });
  dialog.addEventListener('close', () => {
    refresh();
    opener?.focus({ preventScroll: true });
    if (saved.dataset.state === 'error') {
      doc.dispatchEvent(new CustomEvent('teach:notice', { detail: { text: saved.textContent, state: 'error' } }));
    }
  });
  for (const type of ['input','change']) panels.addEventListener(type, event => {
    const task = tasks.find(t => t.fields.some(f => f.contains(event.target)));
    if (!task) return;
    if (task.finished) confirmAnswer(task, false);
    refreshTask(task);
  });
  panels.addEventListener('click', event => {
    if (!event.target.closest('[data-quiz-submit]')) return;
    const task = tasks[current];
    if (task.fields.length === 1 && complete(task)) {
      confirmAnswer(task, true);
      refreshTask(task);
    }
  });
  doc.addEventListener('teach:answers-restored', event => {
    const changed = event.detail?.changed;
    if (changed) for (const task of tasks) {
      if (task.fields.some(f => changed.includes(f.dataset.saveKey))) confirmAnswer(task, false);
    }
    refresh();
  });
  doc.addEventListener('teach:answers-cleared', () => {
    tasks.forEach(task => confirmAnswer(task, false));
    refresh();
  });
})();
