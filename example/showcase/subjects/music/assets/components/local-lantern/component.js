TeachInteractive.register('local-lantern', (root, c) => {
  'use strict';
  const beat = 0.75;
  const curve = [329.63, 392, 0, 261.63];
  const noteInput = c.find('[data-notes]');
  const pauseButton = c.find('[data-pause]');
  const stopButton = c.find('[data-stop]');
  const third = c.find('[data-change]');
  const list = name => Array.from(root.querySelectorAll('[data-' + name + ']'));
  const track = { tick:list('tick'), top:list('top'), next:list('next'), drum:list('drum') };
  const names = {listen:'听原曲两遍', pulse:'只听鼓声', guide:'跟拍示范', edit:'听改版'};
  const hints = ['空', '一声', '两声'];
  const initial = '每格一拍。先听两遍，第二遍注意低鼓。';
  const unavailable = '声音播放失败。请检查浏览器声音权限后再点播放，或照下方格子边敲边哼。';
  let active = null;
  let selection = 0;
  let request = 0;
  function announce(text) {
    if (c.find('[data-output="state"]').textContent !== text) c.output('state', text);
  }
  function draw(number) {
    third.classList.toggle('rest', number === 0);
    third.classList.toggle('split', number === 2);
    if (number !== 2) { third.textContent = number ? '哒' : '空'; return; }
    const parts = [0,1].map(() => {
      const note = document.createElement('i');
      note.textContent = '哒';
      return note;
    });
    third.replaceChildren(...parts);
  }
  function cursor(group, column, part) {
    for (const [row, cells] of Object.entries(track)) {
      cells.forEach((cell, n) => cell.classList.toggle('now',
        n === column && (row === 'tick' || row === 'drum' || group === row)));
    }
    Array.from(third.children).forEach((note, n) =>
      note.classList.toggle('sound', group === 'next' && column === 2 && n === part));
  }
  function controls() {
    list('play').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.play === active?.mode)));
    pauseButton.disabled = !active || active.busy;
    pauseButton.textContent = active?.paused ? '继续' : '暂停';
    stopButton.disabled = !active;
  }
  function end(text) {
    const old = active;
    active = null;
    cancelAnimationFrame(request);
    if (old) {
      old.out.disconnect();
      old.ctx.close().catch(() => {});
    }
    cursor('', -1, -1);
    draw(selection);
    controls();
    announce(text);
  }
  // The oscillator and envelope times share the audio clock. Screen refresh never schedules sound.
  function voice(run, at, hz, level, length, drum = false) {
    const tone = run.ctx.createOscillator();
    const envelope = run.ctx.createGain();
    tone.frequency.setValueAtTime(hz, at);
    if (drum) tone.frequency.exponentialRampToValueAtTime(83, at + 0.115);
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(level, at + (drum ? .004 : .011));
    envelope.gain.exponentialRampToValueAtTime(.0001, at + length);
    tone.connect(envelope);
    envelope.connect(run.out);
    tone.start(at);
    tone.stop(at + length + .01);
  }
  function schedule(run) {
    const lead = run.mode === 'guide' ? 4 : 0;
    run.span = run.mode === 'listen' ? 18 : lead + 8;
    run.start = run.ctx.currentTime + .09;
    run.timeline = [];
    for (let step = 0; step < run.span; step++) {
      const second = run.mode === 'listen' && step >= 10;
      const pos = step - lead - (second ? 10 : 0);
      const drumOnly = run.mode === 'pulse' || pos < 0;
      const column = (pos + 4) % 4;
      const phrase = pos < 4 ? 'top' : 'next';
      const label = run.mode === 'listen'
        ? (second ? '第二遍 · 听低鼓，猜下一声。' : '第一遍 · 追着亮音，试着哼回来。')
        : pos < 0 ? '预备 · 四声低鼓后，从一开始数。'
        : names[run.mode] + (pos < 4 ? ' · 前句' : ' · 后句');
      if (pos >= 8) {
        run.timeline.push({label:'稍停两拍，再听一次。', column:-1});
        continue;
      }
      run.timeline.push({label, column:run.mode === 'listen' ? -1 : column, group:drumOnly ? '' : phrase});
      const at = run.start + step * beat;
      voice(run, at, 182, .40, .31, true);
      voice(run, at, 420, .055, .05);
      if (drumOnly) continue;
      const notes = column !== 2 ? 1 : (phrase === 'next' ? run.edit : 0);
      for (let n = 0; n < notes; n++) {
        const when = at + beat * n / notes;
        const pitch = curve[column] || 293.66;
        voice(run, when, pitch, .19, .59 / notes);
        voice(run, when, pitch * 2, .065, .32 / notes);
        voice(run, when, pitch * 3, .022, .15 / notes);
      }
    }
  }
  function frame(run) {
    if (active !== run || run.paused || run.busy) return;
    const elapsed = (run.ctx.currentTime - run.start) / beat;
    if (elapsed >= run.span) {
      end(names[run.mode] + '已结束。' + (run.mode === 'edit'
        ? '后句第三拍选了“' + hints[run.edit] + '”。'
        : '可再播一次，或换一种听法。'));
      return;
    }
    const slot = Math.floor(elapsed);
    if (slot >= 0) {
      const point = run.timeline[slot];
      announce(point.label);
      const half = Math.floor(elapsed * 2);
      if (half !== run.last) {
        cursor(point.group, point.column, half % 2);
        run.last = half;
      }
    }
    request = requestAnimationFrame(() => frame(run));
  }
  async function play(mode) {
    end('准备播放…');
    if (!Object.hasOwn(names, mode)) { announce('请选择上方的播放方式。'); return; }
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) { announce(unavailable); return; }
    let run;
    try {
      const ctx = new Audio();
      run = {ctx, mode, out:ctx.createGain(), busy:true, paused:false, edit:mode === 'edit' ? selection : 0};
      active = run;
      run.out.gain.value = .65;
      run.out.connect(ctx.destination);
      controls();
      draw(run.edit);
      if (ctx.state !== 'running') await ctx.resume();
      if (active !== run) return;
      schedule(run);
      run.busy = false;
      controls();
      frame(run);
    } catch {
      if (!run || active === run) end(unavailable);
    }
  }
  async function togglePause() {
    const run = active;
    if (!run || run.busy) return;
    run.busy = true;
    cancelAnimationFrame(request);
    controls();
    try {
      if (run.paused) await run.ctx.resume();
      else await run.ctx.suspend();
      if (active !== run) return;
      run.busy = false;
      run.paused = !run.paused;
      controls();
      if (run.paused) announce('已暂停，点“继续”从原处接上。');
      else frame(run);
    } catch {
      if (active === run) end(unavailable);
    }
  }
  function reset() {
    selection = 0;
    noteInput.value = '0';
    end(initial);
  }
  c.on('[data-play]', 'click', event => play(event.currentTarget.dataset.play));
  c.on('[data-pause]', 'click', togglePause);
  c.on('[data-stop]', 'click', () => end('播放已停止。已保留你的改动。'));
  c.on('[data-action="reset"]', 'click', reset);
  c.on('[data-notes]', 'change', () => {
    if (!['0','1','2'].includes(noteInput.value)) {
      noteInput.value = String(selection);
      end('请选择空、一声或两声。已恢复上次选择。');
      return;
    }
    selection = Number(noteInput.value);
    end('后句第三拍已选“' + hints[selection] + '”。点“听改版”比较前后句。');
  });
  c.listen(window, 'pagehide', () => end('返回后可重新播放。'));
  c.cleanup(reset);
  reset();
});
