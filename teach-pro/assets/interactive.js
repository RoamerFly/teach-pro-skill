/* Local teaching primitives. Models are also exported for deterministic Node tests. */
(function (scope) {
  'use strict';
  const finite = value => {
    if (!['number', 'string'].includes(typeof value) || typeof value === 'string' && !value.trim()) throw new Error('请输入有限数字。');
    const n = Number(value); if (!Number.isFinite(n)) throw new Error('请输入有限数字。'); return n;
  };
  const statistics = values => {
    if (!Array.isArray(values) || !values.length || values.length > 100) throw new Error('请输入 1 到 100 个数字。');
    const sorted = values.map(finite).sort((a, b) => a - b), n = sorted.length;
    const mean = sorted.reduce((sum, x) => sum + x / n, 0);
    const median = n % 2 ? sorted[(n - 1) / 2] : sorted[n / 2 - 1] / 2 + sorted[n / 2] / 2;
    return { sorted, mean, median, count: n };
  };
  const gradientStep = (x, rate, curvature = 1) => {
    x = finite(x); rate = finite(rate); curvature = finite(curvature);
    if (rate < 0 || curvature <= 0) throw new Error('学习率须为非负数，曲率须大于零。');
    const gradient = 2 * curvature * x, next = x - rate * gradient, loss = curvature * next * next;
    if (![gradient, next, loss].every(Number.isFinite)) throw new Error('数值超出计算范围，请回退或减小学习率。');
    return { x: next, gradient, step: next - x, loss };
  };
  const binaryStart = (values, target) => {
    const array = values.map(finite); target = finite(target);
    if (!array.length || array.length > 32 || array.some((v, i) => i && array[i - 1] > v)) throw new Error('请输入 1 到 32 个已升序排列的数字。');
    return { array, target, low: 0, high: array.length - 1, mid: null, found: null, done: false, note: '候选区间是整个数组。' };
  };
  const binaryStep = state => {
    if (state.done) return { ...state };
    const next = { ...state }, mid = Math.floor((state.low + state.high) / 2), value = state.array[mid];
    next.mid = mid;
    if (value === state.target) { next.found = mid; next.done = true; next.note = `位置 ${mid} 的值等于目标，查找完成。`; }
    else if (value < state.target) { next.low = mid + 1; next.note = `${value} 小于 ${state.target}，连同左侧一起排除；low = ${next.low}。`; }
    else { next.high = mid - 1; next.note = `${value} 大于 ${state.target}，连同右侧一起排除；high = ${next.high}。`; }
    if (next.low > next.high) { next.done = true; next.note += ' 候选区间为空，目标不在数组中。'; }
    return next;
  };
  const models = { statistics, gradientStep, binaryStart, binaryStep };
  if (typeof module === 'object' && module.exports) module.exports = models;
  if (!scope.document) return;
  const doc = scope.document, factories = new Map(), mounted = new WeakSet();
  const number = n => Number.isInteger(n) ? String(n) : Number(n.toPrecision(6)).toString();
  const parse = text => {
    const pieces = String(text).trim().split(/[\s,，、;；]+/);
    if (!pieces[0]) throw new Error('先输入一组数字。');
    return pieces.map(finite);
  };
  const svgNode = (tag, attrs, text) => {
    const node = doc.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attrs || {})) node.setAttribute(name, value);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  function mount(root) {
    if (mounted.has(root) || !factories.has(root.dataset.interactive)) return;
    mounted.add(root);
    const find = selector => root.querySelector(selector);
    const output = (name, text) => { const el = find(`[data-output="${name}"]`); if (el) el.textContent = text; };
    const error = message => { const el = find('[data-interactive-error]'); if (el) { el.textContent = message; el.hidden = !message; } };
    const safely = action => (...args) => {
      try { action(...args); error(''); root.querySelectorAll('[data-action="record"]').forEach(b => b.disabled = false); }
      catch (e) { error(e.message); root.querySelectorAll('[data-action="step"], [data-action="back"], [data-action="record"]').forEach(b => b.disabled = true); }
    };
    const on = (selector, event, action) => root.querySelectorAll(selector).forEach(el => el.addEventListener(event, safely(action)));
    const report = text => {
      const field = find('[data-experiment-record][data-save-key]') || doc.getElementById(root.dataset.experimentRecordId || '');
      if (!field) throw new Error('本实验尚未提供记录字段。');
      field.value = text;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
    };
    // Exploration storage is separate from formal answers; no click counts or trajectories become evidence.
    const key = `teach-exploration:${doc.body.dataset.courseKey || 'course'}:${location.pathname}:${root.id}`;
    const remember = value => { if (root.dataset.remember !== 'true' || !root.id) return; try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
    let restored = null;
    if (root.dataset.remember === 'true' && root.id) { try { restored = JSON.parse(localStorage.getItem(key)); } catch {} }
    const resize = action => {
      if (typeof ResizeObserver !== 'function') return;
      let last = 0;
      const observer = new ResizeObserver(entries => {
        const width = Math.round(entries[0].contentRect.width);
        if (width === last) return;
        last = width;
        if (!find('[data-interactive-error]')?.textContent) safely(action)();
      });
      observer.observe(find('.lab-scene') || root);
    };
    const context = { find, output, on, safely, report, remember, restored, resize, models, number, parse, svgNode };
    root.querySelectorAll('[data-interactive-action]').forEach(button => button.disabled = false);
    safely(() => { factories.get(root.dataset.interactive)(root, context); root.classList.add('is-interactive'); })();
    doc.addEventListener('teach:answers-cleared', () => {
      root.querySelectorAll('[data-quiz-feedback]').forEach(el => { el.textContent = ''; });
    });
  }
  function register(name, factory) {
    if (factories.has(name)) throw new Error('交互名称已注册：' + name);
    factories.set(name, factory);
    doc.querySelectorAll('[data-interactive]').forEach(mount);
  }
  scope.TeachInteractive = { register, models, mount };

  // Learner-controlled example reading: keep the whole process visible and
  // align one explanation with it. Reading position is not assessment evidence.
  register('walkthrough', (root, c) => {
    const steps = [...root.querySelectorAll('[data-walkthrough-step]')];
    const controls = [...root.querySelectorAll('[data-walkthrough-go]')];
    if (steps.length < 2 || steps.some(step => !step.id) || new Set(steps.map(step => step.id)).size !== steps.length ||
        controls.length !== steps.length || new Set(controls.map(button => button.dataset.walkthroughGo)).size !== steps.length ||
        controls.some(button => button.tagName !== 'BUTTON' || !steps.some(step => step.id === button.dataset.walkthroughGo)))
      throw new Error('讲读步骤与过程入口需要一一对应。');
    let index = Math.max(0, steps.findIndex(step => step.id === c.restored?.step));
    let expanded = c.restored?.expanded === true;
    root.querySelectorAll('.walkthrough-layout table').forEach(table => {
      table.setAttribute('role', 'table');
      const labels = [...table.querySelectorAll('thead th')].map(th => th.textContent);
      table.querySelectorAll('thead,tbody').forEach(group => group.setAttribute('role', 'rowgroup'));
      table.querySelectorAll('tr').forEach(row => row.setAttribute('role', 'row'));
      table.querySelectorAll('th').forEach(th => th.setAttribute('role', 'columnheader'));
      table.querySelectorAll('tbody tr').forEach(row => [...row.children].forEach((cell, i) => { cell.dataset.walkthroughLabel = labels[i] || ''; cell.setAttribute('role', 'cell'); }));
    });
    const previous = c.find('[data-walkthrough-previous]'), next = c.find('[data-walkthrough-next]');
    const view = c.find('[data-walkthrough-view]'), status = c.find('[data-walkthrough-status]');
    const render = () => {
      root.classList.toggle('walkthrough-expanded', expanded);
      steps.forEach((step, i) => { step.hidden = !expanded && i !== index; });
      controls.forEach(button => {
        const active = button.dataset.walkthroughGo === steps[index].id;
        button.setAttribute('aria-current', active ? 'step' : 'false');
        button.setAttribute('aria-controls', button.dataset.walkthroughGo);
        button.setAttribute('aria-expanded', String(expanded || active));
      });
      root.querySelectorAll('[data-walkthrough-node]').forEach(node => node.classList.toggle('is-current', node.dataset.walkthroughNode === steps[index].id));
      if (previous) previous.disabled = index === 0;
      if (next) next.disabled = index === steps.length - 1;
      if (view) { view.textContent = expanded ? '逐步讲读' : '展开全部讲读'; view.setAttribute('aria-pressed', String(expanded)); }
      if (status) status.textContent = `第 ${index + 1} / ${steps.length} 步 · ${steps[index].querySelector('h3,h4')?.textContent || ''}`;
      c.remember({ step: steps[index].id, expanded });
    };
    const select = (value, focus = false) => {
      index = Math.max(0, Math.min(steps.length - 1, value)); render();
      if (focus) controls.find(button => button.dataset.walkthroughGo === steps[index].id)?.focus({ preventScroll: true });
    };
    c.on('[data-walkthrough-go]', 'click', event => select(steps.findIndex(step => step.id === event.currentTarget.dataset.walkthroughGo)));
    c.on('[data-walkthrough-go]', 'keydown', event => {
      const own = steps.findIndex(step => step.id === event.currentTarget.dataset.walkthroughGo);
      const value = { ArrowDown: own + 1, ArrowRight: own + 1, ArrowUp: own - 1, ArrowLeft: own - 1, Home: 0, End: steps.length - 1 }[event.key];
      if (value !== undefined) { event.preventDefault(); select(value, true); }
    });
    c.on('[data-walkthrough-previous]', 'click', () => select(index - 1, true));
    c.on('[data-walkthrough-next]', 'click', () => select(index + 1, true));
    c.on('[data-walkthrough-view]', 'click', () => { expanded = !expanded; render(); });
    const followHash = () => {
      let target; try { target = doc.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { return; }
      const found = steps.findIndex(step => step === target || step.contains(target));
      if (found >= 0) { select(found); target.scrollIntoView({ block: 'start', behavior: 'instant' }); }
    };
    root.querySelectorAll('[data-walkthrough-controls]').forEach(node => { node.hidden = false; });
    controls.forEach(button => { button.disabled = false; });
    render(); followHash(); scope.addEventListener('hashchange', followHash);
  });

  register('statistics', (root, c) => {
    const data = c.find('[data-input="values"]'), outlier = c.find('[data-input="outlier"]');
    const defaults = { values: data.value, outlier: outlier.value };
    let result;
    const draw = () => {
      const base = c.parse(data.value), tail = finite(outlier.value); result = statistics([...base, tail]);
      c.output('outlier', number(tail)); c.output('mean', number(result.mean)); c.output('median', number(result.median));
      c.output('sorted', result.sorted.join('、')); c.output('count', result.count);
      const total = result.mean * result.count;
      c.output('calculation', Number.isFinite(total) ? `总和 ${number(total)} ÷ ${result.count} = ${number(result.mean)}` : `总和超出浮点数范围；逐项分摊得到均值 ${number(result.mean)}。`);
      const chart = c.find('[data-chart]'); chart.replaceChildren();
      const width = Math.max(250, chart.clientWidth || 640); chart.setAttribute('viewBox', `0 0 ${width} 165`);
      const lo = Math.min(0, ...result.sorted), hi = Math.max(lo + 1, ...result.sorted), scale = Math.max(1, Math.abs(lo), Math.abs(hi));
      const x = v => 26 + (v / scale - lo / scale) / (hi / scale - lo / scale) * (width - 52);
      chart.append(svgNode('line', { x1: 26, y1: 88, x2: width - 26, y2: 88, class: 'lab-axis' }));
      result.sorted.forEach((v, i) => chart.append(svgNode('circle', { cx: x(v), cy: 65 - (i % 3) * 12, r: 5, class: 'lab-dot' })));
      for (const [value, name, y, cls] of [[result.mean, '均值', 115, 'lab-mean'], [result.median, '中位数', 144, 'lab-median']]) {
        chart.append(svgNode('line', { x1: x(value), x2: x(value), y1: 42, y2: y - 12, class: cls }));
        chart.append(svgNode('text', { x: Math.max(65, Math.min(width - 65, x(value))), y, 'text-anchor': 'middle', class: cls }, `${name} ${number(value)}`));
      }
      c.remember({ values: data.value, outlier: outlier.value });
    };
    if (c.restored) { try { statistics([...c.parse(c.restored.values), finite(c.restored.outlier)]); data.value = c.restored.values; outlier.value = c.restored.outlier; } catch {} }
    c.on('[data-input]', 'input', draw);
    c.on('[data-action="reset"]', 'click', () => { data.value = defaults.values; outlier.value = defaults.outlier; draw(); });
    c.on('[data-action="record"]', 'click', () => { draw(); c.report(`实验记录（自行提交）：数据 ${result.sorted.join('、')}；均值 ${number(result.mean)}；中位数 ${number(result.median)}。`); });
    draw(); c.resize(draw);
  });

  register('gradient', (root, c) => {
    const start = c.find('[data-input="start"]'), rate = c.find('[data-input="rate"]'), curve = c.find('[data-input="curvature"]');
    let history = [], settings;
    const configuration = () => ({ start: finite(start.value), rate: finite(rate.value), curvature: finite(curve.value) });
    const reset = () => { settings = configuration(); gradientStep(settings.start, settings.rate, settings.curvature); history = [{ x: settings.start, loss: settings.curvature * settings.start ** 2, gradient: 2 * settings.curvature * settings.start, step: 0 }]; draw(); };
    const draw = () => {
      const last = history.at(-1), { rate: eta, curvature: a } = settings, factor = 1 - 2 * eta * a;
      c.output('rate', number(eta)); c.output('x', number(last.x)); c.output('loss', number(last.loss));
      c.output('gradient', number(2 * a * last.x)); c.output('step', number(last.step)); c.output('iteration', history.length - 1);
      c.output('rule', `x_next = (1 − 2 × ${number(eta)} × ${number(a)})x = ${number(factor)}x`);
      c.output('behavior', last.x === 0 ? '到达精确最优点 x = 0。' : eta === 0 ? '学习率为零，位置保持不变。' : Math.abs(factor) < 1 ? '该二次函数下收敛；观察位置与损失逐步趋近零。' : Math.abs(factor) === 1 ? '非零起点等幅震荡，损失保持不变。' : '非零起点发散，离最优点越来越远。');
      c.find('[data-action="back"]').disabled = history.length < 2;
      c.find('[data-action="step"]').disabled = Math.abs(last.x) > 1e12;
      c.output('range', Math.abs(last.x) > 1e12 ? '已到展示范围；回退或重置后继续比较。' : '曲线随轨迹缩放；虚线连接连续两步，圆点位于真实损失曲线上。');
      const chart = c.find('[data-chart]'); chart.replaceChildren();
      const width = Math.max(250, chart.clientWidth || 640); chart.setAttribute('viewBox', `0 0 ${width} 270`);
      const bound = Math.max(1, ...history.map(p => Math.abs(p.x))) * 1.1;
      const center = width / 2;
      const x = v => center + v / bound * (center - 30), y = v => 235 - (v / a / bound / bound) * 200;
      const pts = Array.from({ length: 81 }, (_, i) => { const v = -bound + i / 80 * bound * 2; return `${x(v)},${y(a * v * v)}`; });
      chart.append(svgNode('line', { x1: 25, x2: width - 25, y1: 235, y2: 235, class: 'lab-axis' }));
      chart.append(svgNode('line', { x1: center, x2: center, y1: 25, y2: 240, class: 'lab-axis' }));
      chart.append(svgNode('polyline', { points: pts.join(' '), class: 'lab-curve' }));
      chart.append(svgNode('polyline', { points: history.map(p => `${x(p.x)},${y(p.loss)}`).join(' '), class: 'lab-path' }));
      history.forEach((p, i) => chart.append(svgNode('circle', { cx: x(p.x), cy: y(p.loss), r: i === history.length - 1 ? 8 : 3, class: i === history.length - 1 ? 'lab-current' : 'lab-dot' })));
      chart.append(svgNode('text', { x: center + 10, y: 256 }, '0'));
      chart.append(svgNode('text', { x: width - 30, y: 256 }, 'x'));
      chart.append(svgNode('text', { x: center + 10, y: 23 }, `L(x) = ${number(a)}x²`));
    };
    c.on('[data-input]', 'input', reset);
    c.on('[data-action="reset"]', 'click', reset);
    c.on('[data-action="step"]', 'click', () => { history.push(gradientStep(history.at(-1).x, settings.rate, settings.curvature)); draw(); });
    c.on('[data-action="back"]', 'click', () => { if (history.length > 1) history.pop(); draw(); });
    c.on('[data-action="record"]', 'click', () => { const last = history.at(-1); c.report(`实验记录（自行提交）：L(x)=${settings.curvature}x²，起点 ${settings.start}，学习率 ${settings.rate}；执行 ${history.length - 1} 步，x=${number(last.x)}，损失=${number(last.loss)}。参数变化后迭代重新开始。`); });
    reset(); c.resize(draw);
  });

  register('binary', (root, c) => {
    const values = c.find('[data-input="values"]'), target = c.find('[data-input="target"]'); let history;
    const reset = () => { history = [binaryStart(c.parse(values.value), finite(target.value))]; draw(); };
    const draw = () => {
      const state = history.at(-1), row = c.find('[data-array]'); row.replaceChildren();
      state.array.forEach((v, i) => {
        const cell = doc.createElement('div'); cell.className = 'lab-cell';
        cell.classList.toggle('is-excluded', i < state.low || i > state.high); cell.classList.toggle('is-mid', i === state.mid); cell.classList.toggle('is-found', i === state.found);
        const index = doc.createElement('small'); index.textContent = `位置 ${i}`;
        const value = doc.createElement('strong'); value.textContent = v;
        const label = doc.createElement('span'); label.textContent = i === state.found ? '找到' : i === state.mid ? '本步比较' : i < state.low || i > state.high ? '已排除' : '候选';
        cell.append(index, value, label); row.append(cell);
      });
      c.output('state', `low = ${state.low} · high = ${state.high} · mid = ${state.mid === null ? '待比较' : state.mid}`);
      c.output('explanation', state.note); c.output('iteration', history.length - 1);
      c.find('[data-action="back"]').disabled = history.length < 2;
      c.find('[data-action="step"]').disabled = state.done;
    };
    c.on('[data-input]', 'input', reset);
    c.on('[data-action="reset"]', 'click', reset);
    c.on('[data-action="step"]', 'click', () => { if (!history.at(-1).done) history.push(binaryStep(history.at(-1))); draw(); });
    c.on('[data-action="back"]', 'click', () => { if (history.length > 1) history.pop(); draw(); });
    c.on('[data-action="record"]', 'click', () => { const s = history.at(-1); c.report(`实验记录（自行提交）：数组 ${s.array.join('、')}，目标 ${s.target}；比较 ${history.length - 1} 次；${s.note}`); });
    reset();
  });

  // A text-first primitive: discover evidence in the original sentence, then explain it independently.
  register('annotation', (root, c) => {
    const buttons = [...root.querySelectorAll('[data-annotation]')], notes = [...root.querySelectorAll('[data-annotation-note]')];
    const fallback = c.find('[data-annotation-default]'), initial = fallback?.textContent || c.find('[data-output="annotation"]')?.textContent || '选择句中的证据，比较它支持的结论范围。';
    if (buttons.some(button => button.dataset.annotationRef && !notes.some(note => note.id === button.dataset.annotationRef)))
      throw new Error('点读短语需对应本区域内的句旁讲解。');
    const select = active => {
      buttons.forEach(button => { button.setAttribute('aria-pressed', String(button === active)); if (button.dataset.annotationRef) button.setAttribute('aria-controls', button.dataset.annotationRef); });
      notes.forEach(note => { note.hidden = note.id !== active?.dataset.annotationRef; });
      if (fallback) { fallback.hidden = Boolean(active?.dataset.annotationRef); fallback.textContent = active ? active.dataset.annotation : initial; }
      else c.output('annotation', active ? active.dataset.annotation : initial);
    };
    c.on('[data-annotation]', 'click', event => {
      const button = event.currentTarget, active = button.getAttribute('aria-pressed') !== 'true';
      select(active ? button : null);
    });
    c.on('[data-action="reset"]', 'click', () => select(null));
    select(null);
  });
})(typeof window === 'object' ? window : globalThis);
