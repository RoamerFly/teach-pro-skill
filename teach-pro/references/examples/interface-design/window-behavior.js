/* A lesson-local state model, never an operating-system window controller. */
(function (scope) {
  'use strict';
  const initial = () => ({ surface: 'window', process: true, task: 'running', progress: 40, preference: 'ask', prompt: false, note: '窗口在前台，后台传输进行到40%。' });
  function transition(state, action, remember = false) {
    const s = { ...state };
    if (action === 'reset') return initial();
    if (action === 'clear-preference') { s.preference = 'ask'; s.note = '关闭行为恢复为每次询问。'; return s; }
    if (action === 'close' && s.surface === 'window') {
      if (s.preference === 'ask') { s.prompt = true; s.note = '先选择窗口消失后，任务继续还是暂停。'; }
      else return transition({ ...s, prompt: true }, s.preference, false);
    } else if (action === 'cancel' && s.prompt) { s.prompt = false; s.note = '取消关闭，窗口和传输保持原样。'; }
    else if (action === 'background' && s.prompt) {
      s.surface = 'tray'; s.prompt = false; if (remember) s.preference = 'background';
      s.note = '窗口收起到通知区域，进程仍运行，任务继续；可从通知区域打开。';
    } else if (action === 'quit' && s.prompt) {
      s.surface = 'none'; s.process = false; s.prompt = false; if (s.task === 'running') s.task = 'paused';
      if (remember) s.preference = 'quit';
      s.note = '已退出本原型应用，未完成任务暂停并保留进度；再次启动后可继续。';
    } else if (action === 'minimize' && s.surface === 'window' && !s.prompt) {
      s.surface = 'taskbar'; s.note = '窗口最小化到任务栏，进程与任务继续。';
    } else if (action === 'restore' && s.process && ['tray', 'taskbar'].includes(s.surface)) {
      s.surface = 'window'; s.note = '窗口回到前台，显示当前真实任务进度。';
    } else if (action === 'launch' && !s.process) {
      s.process = true; s.surface = 'window'; s.note = '应用已重新启动；先前未完成任务处于暂停，可主动继续。';
    } else if (action === 'resume' && s.process && s.task === 'paused') {
      s.task = 'running'; s.note = '从保留的进度继续传输。';
    } else if (action === 'tick' && s.process && s.task === 'running') {
      s.progress = Math.min(100, s.progress + 20); if (s.progress === 100) s.task = 'complete';
      s.note = s.task === 'complete' ? '传输已完成，状态更新为完成。' : `传输推进到${s.progress}%，窗口位置不影响本原型的任务执行。`;
    }
    return s;
  }
  if (typeof module === 'object' && module.exports) module.exports = { initial, transition };
  if (!scope.document || !scope.TeachInteractive) return;
  scope.TeachInteractive.register('window-behavior', (root, c) => {
    let state = initial(), timer = null, frame = 0, playing = false, logs = [];
    const sequence = ['close', 'background', 'tick', 'restore'];
    const panel = c.find('[data-ui-window]'), prompt = c.find('[data-ui-choice]');
    const labels = { window: '前台窗口', tray: '通知区域', taskbar: '任务栏', none: '无窗口' };
    const tasks = { running: '传输中', paused: '已暂停', complete: '已完成' };
    const preferences = { ask: '每次询问', background: '关闭时后台继续', quit: '关闭时暂停并退出' };
    const stop = () => { if (timer !== null) clearTimeout(timer); timer = null; playing = false; };
    const draw = () => {
      panel.hidden = state.surface !== 'window'; prompt.hidden = !state.prompt;
      c.find('[data-ui-restore]').hidden = !state.process || !['tray', 'taskbar'].includes(state.surface);
      c.find('[data-ui-restore]').textContent = state.surface === 'tray' ? '通知区域：打开文件助手' : '任务栏：恢复文件助手';
      c.find('[data-ui-launch]').hidden = state.process;
      c.find('[data-ui-progress]').value = state.progress;
      c.output('job-label', `课程作业.pdf · ${tasks[state.task]}`);
      c.output('window-note', `窗口已打开；任务${tasks[state.task]}，由本原型应用执行。`);
      c.output('progress', state.progress + '%'); c.output('surface', labels[state.surface]);
      c.output('process', state.process ? '运行中' : '已退出'); c.output('task', tasks[state.task]);
      c.output('preference', preferences[state.preference]); c.output('feedback', state.note);
      c.find('[data-ui-action="tick"]').disabled = !state.process || state.task !== 'running' || state.prompt;
      c.find('[data-ui-action="resume"]').disabled = !state.process || state.task !== 'paused' || state.prompt;
      c.find('[data-ui-action="clear-preference"]').disabled = state.preference === 'ask';
      c.find('[data-ui-pause]').disabled = !playing;
      c.find('[data-ui-back]').disabled = frame === 0;
      c.find('[data-ui-play]').disabled = playing;
      c.find('[data-ui-play]').textContent = frame === sequence.length ? '重播演示' : frame ? '继续演示' : '播放状态演示';
      c.output('frame', `演示 ${frame} / ${sequence.length}：关闭 → 后台 → 任务推进 → 恢复窗口`);
      const log = c.find('[data-ui-log]'); log.replaceChildren();
      for (const text of logs.slice(-5)) { const li = scope.document.createElement('li'); li.textContent = text; log.append(li); }
      root.dataset.surface = state.surface;
    };
    const act = (action, record = true) => {
      state = transition(state, action, c.find('[data-ui-remember]').checked);
      if (record) logs.push(state.note);
      if (!state.prompt) c.find('[data-ui-remember]').checked = false;
      draw();
    };
    const play = () => {
      if (!frame || frame === sequence.length) { state = initial(); logs = []; frame = 0; c.find('[data-ui-remember]').checked = false; }
      playing = true; draw();
      const advance = () => {
        if (!playing) return;
        act(sequence[frame++]);
        if (frame === sequence.length) { stop(); draw(); return; }
        timer = setTimeout(advance, 1800);
      };
      timer = setTimeout(advance, 800);
    };
    c.on('[data-ui-action]', 'click', event => {
      stop(); frame = 0; const button = event.currentTarget; act(button.dataset.uiAction);
      if (state.prompt) c.find('[data-ui-action="background"]').focus({ preventScroll: true });
      else if (!button.getClientRects().length) {
        (state.surface === 'window' ? c.find('[data-ui-action="close"]') : state.process ? c.find('[data-ui-restore]') : c.find('[data-ui-launch]'))?.focus({ preventScroll: true });
      }
    });
    c.on('[data-ui-reset]', 'click', () => { stop(); frame = 0; logs = []; c.find('[data-ui-remember]').checked = false; state = initial(); draw(); });
    c.on('[data-ui-play]', 'click', play);
    c.on('[data-ui-pause]', 'click', () => { stop(); draw(); });
    c.on('[data-ui-back]', 'click', () => {
      stop(); frame = Math.max(0, frame - 1); state = initial(); logs = []; c.find('[data-ui-remember]').checked = false;
      for (const action of sequence.slice(0, frame)) { state = transition(state, action); logs.push(state.note); }
      draw();
    });
    root.addEventListener('keydown', event => { if (event.key === 'Escape' && state.prompt) { event.preventDefault(); stop(); act('cancel'); c.find('[data-ui-action="close"]').focus(); } });
    scope.document.addEventListener('visibilitychange', () => { if (scope.document.hidden) { stop(); draw(); } });
    scope.addEventListener('pagehide', stop);
    scope.document.addEventListener('close', event => { if (event.target.contains(root)) { stop(); draw(); } }, true);
    c.on('[data-action="record"]', 'click', () => c.report(`原型观察：窗口=${labels[state.surface]}；进程=${state.process ? '运行' : '退出'}；任务=${tasks[state.task]}，进度${state.progress}%；偏好=${preferences[state.preference]}。最近变化：${logs.slice(-3).join(' ') || '尚未操作。'}`));
    draw();
  });
})(typeof window === 'object' ? window : globalThis);
