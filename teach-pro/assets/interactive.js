/* Local teaching primitives. Models are also exported for deterministic Node tests. */
(function (scope) {
  'use strict';
  const finite = value => {
    if (!['number', 'string'].includes(typeof value) || typeof value === 'string' && !value.trim()) throw new Error('请输入有限数字。');
    const n = Number(value); if (!Number.isFinite(n)) throw new Error('请输入有限数字。'); return n;
  };
  // Compensated addition retains small terms when opposite signs cancel.
  const compensatedSum = (values, divisor = 1) => {
    let sum = 0, correction = 0;
    for (const value of values) {
      const term = value / divisor, next = sum + term;
      if (!Number.isFinite(next)) return next;
      correction += Math.abs(sum) >= Math.abs(term) ? (sum - next) + term : (term - next) + sum;
      sum = next;
    }
    return sum + correction;
  };
  const statistics = values => {
    if (!Array.isArray(values) || !values.length || values.length > 100) throw new Error('请输入 1 到 100 个数字。');
    const data = values.map(finite), sorted = [...data].sort((a, b) => a - b), n = sorted.length;
    let total = compensatedSum(data), mean = total / n;
    if (!Number.isFinite(total)) {
      // A power of two greater than the largest sample count keeps all
      // partial sums finite without rounding normal terms at this scale.
      const scaled = compensatedSum(data, 128);
      total = scaled * 128;
      mean = scaled / (n / 128);
    }
    const lower = sorted[(n - 1) >> 1], upper = sorted[n >> 1], middleSum = lower + upper;
    // The exact mean lies in the sample interval, even when rounding the
    // scaled sum before division would push the estimate outside it.
    mean = Math.min(sorted.at(-1), Math.max(sorted[0], mean));
    const median = Number.isFinite(middleSum) ? middleSum / 2 : lower / 2 + upper / 2;
    return { sorted, mean, median, count: n, total, range: sorted.at(-1) - sorted[0] };
  };
  const gradientPoint = (x, curvature) => {
    const gradient = 2 * (curvature * x), loss = (curvature * x) * x;
    if (![x, gradient, loss].every(Number.isFinite)) throw new Error('数值超出计算范围，请回退或减小学习率。');
    return { x, gradient, loss };
  };
  const gradientStep = (x, rate, curvature = 1) => {
    x = finite(x); rate = finite(rate); curvature = finite(curvature);
    if (rate < 0 || curvature <= 0) throw new Error('学习率须为非负数，曲率须大于零。');
    const { gradient } = gradientPoint(x, curvature);
    const step = -rate * gradient, next = gradientPoint(x + step, curvature);
    if (!Number.isFinite(next.x - x)) throw new Error('步长超出计算范围。');
    return { ...next, gradient, step: next.x - x };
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
  const matrix = value => {
    if (!Array.isArray(value) || !value.length || value.length > 16 || !Array.isArray(value[0]) || !value[0].length || value[0].length > 16 || value.some(row => !Array.isArray(row) || row.length !== value[0].length)) throw new Error('矩阵须为 1–16 行、1–16 列的等长二维数字数组。');
    return value.map(row => row.map(finite));
  };
  const transpose = value => { const a = matrix(value); return a[0].map((_, j) => a.map(row => row[j])); };
  const multiply = (left, right) => {
    const a = matrix(left), b = matrix(right);
    if (a[0].length !== b.length) throw new Error('矩阵乘法要求 A 的列数等于 B 的行数。');
    return matrix(a.map(row => b[0].map((_, j) => row.reduce((sum, v, k) => sum + v * b[k][j], 0))));
  };
  const matrixCalculation = (operation, left, right) => {
    const a = matrix(left), dims = m => `${m.length}×${m[0].length}`;
    let result, stages = [], rule, interpretation;
    if (operation === 'transpose') {
      result = transpose(a); rule = 'B[j,i] = A[i,j]；行列位置交换，数值不变。';
      interpretation = '转置把每一行放到对应的列；不是求逆。';
    } else if (operation === 'outer') {
      const b = matrix(right);
      if (a.length !== 1 || b.length !== 1) throw new Error('外积输入使用单行向量，例如 [[1,2]] 与 [[3,4]]。');
      result = multiply(transpose(a), b); rule = 'C[i,j] = a[i] × b[j]；列向量乘行向量。';
      interpretation = '每一对分量相乘，输出行数取自第一个向量，列数取自第二个向量。';
    } else if (operation === 'multiply') {
      const b = matrix(right); result = multiply(a, b); rule = 'C[i,j] = Σₖ A[i,k] × B[k,j]。';
      interpretation = '一行与一列逐项相乘后求和；内维度必须一致。';
    } else if (operation === 'normalize') {
      if (a.some(row => row.some(v => v < 0))) throw new Error('行归一化参考模型只接受非负数。');
      result = a.map(row => { const sum = row.reduce((s, v) => s + v, 0); if (!Number.isFinite(sum)) throw new Error('行和超出计算范围。'); return row.map(v => sum === 0 ? 0 : v / sum); });
      rule = 'P[i,j] = A[i,j] ÷ Σⱼ A[i,j]；零行保留为零。';
      interpretation = '非零行的和为 1；零行表示没有可归一的观测，不能解释为概率分布。';
    } else if (operation === 'cooccurrence') {
      if (a.length < 2 || a.some(row => row.some(v => v < 0) || Math.abs(row.reduce((s, v) => s + v, 0) - 1) > 1e-8)) throw new Error('异流配对须有至少两条流；每行是非负且和为 1 的软分配。');
      const n = a.length, totals = [a[0].map((_, j) => a.reduce((s, row) => s + row[j], 0))];
      const all = multiply(transpose(totals), totals), self = multiply(transpose(a), a);
      const pairs = all.map((row, i) => row.map((v, j) => v - self[i][j]));
      result = pairs.map(row => row.map(v => v / (n * (n - 1))));
      stages = [{ label: 'b：逐列相加', value: totals }, { label: 'bbᵀ：全部有序配对', value: all }, { label: 'Σᵢ wᵢwᵢᵀ：自身项', value: self }, { label: '扣除自身项', value: pairs }];
      rule = `C = (bbᵀ − Σᵢ wᵢwᵢᵀ) ÷ (${n}×${n - 1})；b = Σᵢ wᵢ。`;
      interpretation = '排除同一条流与自己配对；两条不同流同包形仍贡献对角项。这里按有序异流对等权，矩阵总和为 1。';
    } else if (operation === 'projection') {
      const b = matrix(right);
      if (a.some(row => row.some(v => v < 0) || Math.abs(row.reduce((s, v) => s + v, 0) - 1) > 1e-8) || b.length !== 1 || b[0].length !== a.length || b[0].some(v => v < 0) || Math.abs(b[0].reduce((s, v) => s + v, 0) - 1) > 1e-8) throw new Error('投影须用非负、每行和为 1 的 P，以及和为 1、长度等于 P 行数的单行权重 w。');
      const sqrt = a.map(row => row.map(Math.sqrt)); result = multiply(b, sqrt);
      stages = [{ label: '√P：逐元素平方根', value: sqrt }]; rule = 'c[j] = Σᵢ w[i] × √P[i,j]；逐元素开方后作加权和。';
      interpretation = 'c 是投影特征；其分量和不必为 1，不能称为归一化概率。';
    } else throw new Error('请选择已注册的矩阵运算。');
    result = matrix(result);
    return { result, stages, rule, interpretation, dimensions: `${dims(a)} → ${dims(result)}`, sum: compensatedSum(result.flat()) };
  };
  const parameterValue = (model, x, a = 1, b = 0) => {
    x = finite(x); a = finite(a); b = finite(b);
    if (!['linear', 'quadratic'].includes(model)) throw new Error('仅支持 linear 与 quadratic 显式模型。');
    const result = a * (model === 'quadratic' ? x * x : x) + b;
    if (!Number.isFinite(result)) throw new Error('结果超出计算范围，请减小参数。');
    return result;
  };
  const compareStatistics = (values, outlier) => {
    if (values.length < 2 || values.length > 99) throw new Error('对照请输入 2–99 个基准数字；仅替换最后一个值。');
    const baseline = statistics(values), changed = statistics([...values.slice(0, -1), finite(outlier)]);
    return { baseline, changed, meanShift: changed.mean - baseline.mean, medianShift: changed.median - baseline.median };
  };
  const models = { statistics, gradientStep, binaryStart, binaryStep, matrixCalculation, transpose, multiply, parameterValue, compareStatistics };
  if (typeof module === 'object' && module.exports) module.exports = models;
  if (!scope.document) return;
  const doc = scope.document, factories = new Map(), mounted = new WeakMap();
  const number = n => Number.isInteger(n) ? String(n) : Number(n.toPrecision(6)).toString();
  const representable = n => Number.isFinite(n) ? number(n) : '超出数值范围';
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
    const disposers = [], cleanups = [], initialControls = [...root.querySelectorAll('[data-interactive-action]')];
    const listen = (target, event, action) => { target.addEventListener(event, action); disposers.push(() => target.removeEventListener(event, action)); };
    mounted.set(root, () => { disposers.forEach(dispose => dispose()); cleanups.forEach(cleanup => cleanup()); root.classList.remove('is-interactive'); initialControls.forEach(button => button.disabled = true); mounted.delete(root); });
    const find = selector => root.querySelector(selector);
    const output = (name, text) => { const el = find(`[data-output="${name}"]`); if (el) el.textContent = text; };
    const error = message => { root.setAttribute('aria-invalid', String(Boolean(message))); const el = find('[data-interactive-error]'); if (el) { el.textContent = message; el.hidden = !message; el.setAttribute('role', 'status'); } };
    const stateActions = '[data-action="step"], [data-action="back"], [data-action="record"]';
    let invalidateResults;
    const clearResultsOnError = (graphic, invalidate = () => {}) => {
      const node = find(graphic);
      const staticLabel = node?.getAttribute('aria-label');
      invalidateResults = () => {
        invalidate();
        node?.replaceChildren();
        if (node) {
          if (staticLabel === null) node.removeAttribute('aria-label');
          else node.setAttribute('aria-label', staticLabel);
        }
        root.querySelectorAll('[data-output]').forEach(el => { el.textContent = ''; });
      };
    };
    const safely = action => (...args) => {
      try { action(...args); error(''); root.querySelectorAll('[data-action="record"]').forEach(b => b.disabled = false); }
      catch (e) {
        invalidateResults?.();
        error(e.message);
        root.querySelectorAll(stateActions).forEach(b => b.disabled = true);
      }
    };
    const on = (selector, event, action) => root.querySelectorAll(selector).forEach(el => {
      const run = safely(action);
      listen(el, event, e => {
        if (invalidateResults && el.disabled && el.matches(stateActions)) return;
        run(e);
        if (event === 'click' && el.dataset.action === 'reset' && root.getAttribute('aria-invalid') === 'false') {
          doc.dispatchEvent(new CustomEvent('teach:notice', { detail: { text: el.dataset.resetNotice || '已重置当前实验' } }));
        }
      });
    });
    const report = text => {
      const field = find('[data-experiment-record][data-save-key]') || doc.getElementById(root.dataset.experimentRecordId || '');
      if (!field) throw new Error('本实验尚未提供记录字段。');
      field.value = text;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
      const failed = doc.querySelector('[data-save-status]')?.dataset.state === 'error';
      const detail = failed ? { text: '实验记录已填入，浏览器保存失败，请检查同步或下载备份', state: 'error' }
        : { text: '实验数据已填入本课记录' };
      doc.dispatchEvent(new CustomEvent('teach:notice', { detail }));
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
        if (invalidateResults ? root.getAttribute('aria-invalid') !== 'true' : !find('[data-interactive-error]')?.textContent) safely(action)();
      });
      observer.observe(find('.lab-scene') || root);
      disposers.push(() => observer.disconnect());
    };
    const context = { find, output, on, safely, report, remember, restored, resize, models, number, parse, svgNode, listen, clearResultsOnError, cleanup: action => cleanups.push(action) };
    root.querySelectorAll('[data-interactive-action]').forEach(button => button.disabled = false);
    safely(() => { factories.get(root.dataset.interactive)(root, context); root.classList.add('is-interactive'); })();
    listen(doc, 'teach:answers-cleared', () => {
      root.querySelectorAll('[data-quiz-feedback]').forEach(el => { el.textContent = ''; });
    });
  }
  function register(name, factory) {
    if (factories.has(name)) throw new Error('交互名称已注册：' + name);
    factories.set(name, factory);
    doc.querySelectorAll('[data-interactive]').forEach(mount);
  }
  const destroy = root => mounted.get(root)?.();
  scope.TeachInteractive = { register, models, mount, destroy };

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
    c.cleanup(() => { steps.forEach(step => step.hidden = false); root.querySelectorAll('[data-walkthrough-controls]').forEach(node => node.hidden = true); });
    render(); followHash(); c.listen(scope, 'hashchange', followHash);
  });

  register('statistics', (root, c) => {
    c.clearResultsOnError('[data-chart]');
    const data = c.find('[data-input="values"]'), outlier = c.find('[data-input="outlier"]');
    const defaults = { values: data.value, outlier: outlier.value };
    let result;
    const draw = () => {
      const base = c.parse(data.value), tail = finite(outlier.value); result = statistics([...base, tail]);
      c.output('outlier', number(tail)); c.output('mean', number(result.mean)); c.output('median', number(result.median));
      c.output('sorted', result.sorted.join('、')); c.output('count', result.count);
      c.output('range', representable(result.range));
      const { total } = result;
      c.output('calculation', Number.isFinite(total) ? `总和 ${number(total)} ÷ ${result.count} = ${number(result.mean)}` : `总和超出浮点数范围；缩放后计算得到均值 ${number(result.mean)}。`);
      const chart = c.find('[data-chart]'); chart.replaceChildren();
      const width = Math.max(250, chart.clientWidth || 640); chart.setAttribute('viewBox', `0 0 ${width} 165`);
      const lo = Math.min(0, result.sorted[0]), hi = Math.max(0, result.sorted.at(-1));
      const scale = Math.max(-lo, hi) || 1, span = hi / scale - lo / scale || 1;
      const x = v => 26 + (v / scale - lo / scale) / span * (width - 52);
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
    c.clearResultsOnError('[data-chart]', () => { history = []; });
    const boundedValue = (control, label) => {
      const value = finite(control.value), minimum = control.getAttribute('min'), maximum = control.getAttribute('max');
      if ((minimum !== null && value < finite(minimum)) || (maximum !== null && value > finite(maximum))) {
        throw new Error(`${label}超出控件范围（${minimum ?? '无下限'} 至 ${maximum ?? '无上限'}）。`);
      }
      return value;
    };
    const reset = () => {
      const x = boundedValue(start, '起点'), eta = boundedValue(rate, '学习率'), a = boundedValue(curve, '曲率');
      if (eta < 0 || a <= 0) throw new Error('学习率须为非负数，曲率须大于零。');
      const factor = 1 - 2 * (eta * a);
      if (!Number.isFinite(factor)) throw new Error('更新系数超出计算范围，请减小学习率或曲率。');
      history = [{ ...gradientPoint(x, a), step: 0 }];
      settings = { start: x, rate: eta, curvature: a, factor };
      draw();
    };
    const draw = () => {
      const last = history.at(-1), { rate: eta, curvature: a, factor } = settings;
      c.output('rate', number(eta)); c.output('x', number(last.x)); c.output('loss', number(last.loss));
      c.output('gradient', number(last.gradient)); c.output('step', number(last.step)); c.output('iteration', history.length - 1);
      c.output('rule', `x_next = (1 − 2 × ${number(eta)} × ${number(a)})x = ${number(factor)}x`);
      c.output('behavior', last.x === 0 ? '到达精确最优点 x = 0。' : eta === 0 ? '学习率为零，位置保持不变。' : Math.abs(factor) < 1 ? '该二次函数下收敛；观察位置与损失逐步趋近零。' : Math.abs(factor) === 1 ? '非零起点等幅震荡，损失保持不变。' : '非零起点发散，离最优点越来越远。');
      c.find('[data-action="back"]').disabled = history.length < 2;
      c.find('[data-action="step"]').disabled = Math.abs(last.x) > 1e12;
      c.output('range', Math.abs(last.x) > 1e12 ? '已到展示范围；回退或重置后继续比较。' : '曲线随轨迹缩放；虚线连接连续两步，圆点位于真实损失曲线上。');
      const chart = c.find('[data-chart]'); chart.replaceChildren();
      const width = Math.max(250, chart.clientWidth || 640); chart.setAttribute('viewBox', `0 0 ${width} 270`);
      const scale = history.reduce((max, point) => Math.max(max, Math.abs(point.x)), 1);
      const center = width / 2;
      const coordinates = unit => {
        const x = center + unit * (center - 30), y = 235 - unit ** 2 * 200;
        if (![x, y].every(Number.isFinite)) throw new Error('轨迹超出绘图范围。');
        return `${x},${y}`;
      };
      // Normalize x first. For L(x)=a*x² the normalized height is x²
      // in plot units, so sampling the curve cannot overflow the loss.
      const plot = point => coordinates(point.x / scale / 1.1);
      const pts = Array.from({ length: 81 }, (_, i) => coordinates(i / 40 - 1));
      chart.append(svgNode('line', { x1: 25, x2: width - 25, y1: 235, y2: 235, class: 'lab-axis' }));
      chart.append(svgNode('line', { x1: center, x2: center, y1: 25, y2: 240, class: 'lab-axis' }));
      chart.append(svgNode('polyline', { points: pts.join(' '), class: 'lab-curve' }));
      chart.append(svgNode('polyline', { points: history.map(plot).join(' '), class: 'lab-path' }));
      history.forEach((p, i) => {
        const [cx, cy] = plot(p).split(',');
        chart.append(svgNode('circle', { cx, cy, r: i === history.length - 1 ? 8 : 3, class: i === history.length - 1 ? 'lab-current' : 'lab-dot' }));
      });
      chart.append(svgNode('text', { x: center + 10, y: 256 }, '0'));
      chart.append(svgNode('text', { x: width - 30, y: 256 }, 'x'));
      chart.append(svgNode('text', { x: center + 10, y: 23 }, `L(x) = ${number(a)}x²`));
    };
    c.on('[data-input]', 'input', reset);
    c.on('[data-action="reset"]', 'click', reset);
    c.on('[data-action="step"]', 'click', () => {
      const next = gradientStep(history.at(-1).x, settings.rate, settings.curvature);
      history.push({ ...gradientPoint(next.x, settings.curvature), step: next.step });
      draw();
    });
    c.on('[data-action="back"]', 'click', () => { if (history.length > 1) history.pop(); draw(); });
    c.on('[data-action="record"]', 'click', () => { const last = history.at(-1); c.report(`实验记录（自行提交）：L(x)=${settings.curvature}x²，起点 ${settings.start}，学习率 ${settings.rate}；执行 ${history.length - 1} 步，x=${number(last.x)}，损失=${number(last.loss)}。参数变化后迭代重新开始。`); });
    reset(); c.resize(draw);
  });

  register('binary', (root, c) => {
    const values = c.find('[data-input="values"]'), target = c.find('[data-input="target"]'); let history;
    c.clearResultsOnError('[data-array]', () => { history = []; });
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

  // Only explicit finite models run here. Author JSON is data, never executable expressions.
  const inputsOf = root => [...root.querySelectorAll('[data-input]')];
  function connectInputs(root, c, draw) {
    const inputs = inputsOf(root), defaults = inputs.map(input => input.value);
    const checkNumber = input => {
      if (input.type !== 'number') return;
      finite(input.value);
      if (!input.checkValidity()) throw new Error(`输入超出允许范围或步长，请按控件范围修正（${input.min || '无下限'} 至 ${input.max || '无上限'}）。`);
    };
    // A range and number field may share a data-input name and stay synchronized.
    const restore = values => { inputs.forEach((input, i) => { if (values && typeof values[i] === 'string') input.value = values[i]; }); };
    if (c.restored?.inputs?.length === inputs.length) restore(c.restored.inputs);
    const drawChecked = () => { inputs.forEach(checkNumber); draw(); };
    const render = () => { drawChecked(); c.remember({ inputs: inputs.map(input => input.value) }); };
    c.on('[data-input]', 'input', event => {
      const source = event.currentTarget;
      checkNumber(source);
      inputs.filter(input => input !== source && input.dataset.input === source.dataset.input).forEach(input => input.value = source.value);
      render();
    });
    c.on('[data-action="reset"]', 'click', () => { restore(defaults); render(); });
    // Ignore malformed saved exploration instead of making a course unreadable.
    if (c.restored?.inputs?.length === inputs.length) {
      try { drawChecked(); } catch { restore(defaults); drawChecked(); }
    } else drawChecked();
    c.resize(drawChecked);
  }
  function chartLines(chart, series, domain, labels) {
    if (!chart) return;
    chart.replaceChildren();
    const width = Math.max(250, chart.clientWidth || 640), height = 250;
    chart.setAttribute('viewBox', `0 0 ${width} ${height}`);
    const points = series.flat(), low = Math.min(0, ...points.map(p => p[1])), high = Math.max(1, ...points.map(p => p[1]));
    const scale = Math.max(1, Math.abs(low), Math.abs(high));
    const px = v => 42 + (v - domain[0]) / (domain[1] - domain[0]) * (width - 66);
    const py = v => 210 - (v / scale - low / scale) / (high / scale - low / scale) * 180;
    chart.append(svgNode('line', { x1: 42, x2: width - 24, y1: py(0), y2: py(0), class: 'lab-axis' }));
    chart.append(svgNode('line', { x1: 42, x2: 42, y1: 24, y2: 212, class: 'lab-axis' }));
    chart.append(svgNode('text', { x: 40, y: 236, 'text-anchor': 'middle' }, number(domain[0])));
    chart.append(svgNode('text', { x: width - 24, y: 236, 'text-anchor': 'end' }, number(domain[1])));
    chart.append(svgNode('text', { x: 40, y: 18 }, `纵轴 ${number(low)} 至 ${number(high)}`));
    series.forEach((data, i) => {
      const cls = i ? 'lab-series-b' : 'lab-series-a';
      chart.append(svgNode('polyline', { points: data.map(p => `${px(p[0])},${py(p[1])}`).join(' '), class: cls }));
      if (data.length <= 12) data.forEach(p => chart.append(svgNode('circle', { cx: px(p[0]), cy: py(p[1]), r: 5, class: cls })));
    });
    chart.setAttribute('aria-label', labels);
  }
  register('parameter', (root, c) => {
    c.clearResultsOnError('[data-chart]');
    const draw = () => {
      const model = c.find('[data-input="model"]')?.value || root.dataset.model || 'linear';
      const x = finite(c.find('[data-input="x"]').value), a = finite(c.find('[data-input="a"]')?.value ?? 1), b = finite(c.find('[data-input="b"]')?.value ?? 0);
      const control = c.find('[data-input="x"]'), minimum = finite(control.min || -5), maximum = finite(control.max || 5);
      if (maximum <= minimum || x < minimum || x > maximum) throw new Error('x 须在控件声明的有效范围内；最小值须小于最大值。');
      const result = parameterValue(model, x, a, b), rule = `y = ${number(a)} × ${model === 'quadratic' ? `(${number(x)})²` : number(x)} + ${number(b)} = ${number(result)}`;
      c.output('result', number(result)); c.output('rule', rule); c.output('x', number(x));
      c.output('state', x === minimum || x === maximum ? '边界状态：x 已在展示区间端点。' : a === 0 ? '临界状态：a = 0，改变 x 不再改变 y。' : '正常状态：图上的点与当前代入结果同步。');
      const points = Array.from({ length: 65 }, (_, i) => { const v = minimum + (maximum - minimum) * i / 64; return [v, parameterValue(model, v, a, b)]; });
      const chart = c.find('[data-chart]'); chartLines(chart, [points, [[x, result]]], [minimum, maximum], rule);
    };
    connectInputs(root, c, draw);
  });
  register('comparison', (root, c) => {
    c.clearResultsOnError('[data-chart]');
    if (root.dataset.model && root.dataset.model !== 'statistics') throw new Error('对照实验台当前支持 statistics 模型。');
    const draw = () => {
      const values = c.parse(c.find('[data-input="values"]').value), tail = finite(c.find('[data-input="outlier"]').value);
      const result = compareStatistics(values, tail), { baseline, changed } = result;
      c.output('mean', number(changed.mean)); c.output('median', number(changed.median));
      c.output('baseline-mean', number(baseline.mean)); c.output('baseline-median', number(baseline.median));
      c.output('mean-shift', representable(result.meanShift)); c.output('median-shift', representable(result.medianShift));
      c.output('explanation', `两方案使用同一组 ${values.length} 个位置，仅将最后的 ${number(values.at(-1))} 替换为 ${number(tail)}；均值变化 ${representable(result.meanShift)}，中位数变化 ${representable(result.medianShift)}。中位数是否改变取决于排序后的中间位置，不保证永远不变。`);
      chartLines(c.find('[data-chart]'), [values.map((v, i) => [i, v]), [...values.slice(0, -1), tail].map((v, i) => [i, v])], [0, values.length - 1], '同一坐标：实线为基准数据，虚线为只替换末值的数据；横轴为原位置，纵轴为数值。');
    };
    connectInputs(root, c, draw);
  });
  register('matrix', (root, c) => {
    const resultNode = c.find('[data-matrix-result]');
    if (!resultNode) throw new Error('矩阵组件需要 data-matrix-result 输出区。');
    c.clearResultsOnError('[data-matrix-result]', () => {
      root.querySelectorAll('.matrix-source').forEach(cell => cell.classList.remove('matrix-source'));
    });
    // The original fields remain the source for persistence, reset and older lessons.
    if (!c.find('[data-output="substitution"]')) {
      const formula = doc.createElement('p');
      formula.dataset.output = 'substitution'; formula.className = 'formula-step';
      resultNode.after(formula); c.cleanup(() => formula.remove());
    }
    const editors = new Map();
    for (const field of root.querySelectorAll('[data-input="matrix-a"], [data-input="matrix-b"]')) {
      const name = field.dataset.input.endsWith('a') ? 'A' : 'B';
      const described = field.labels?.[0]?.textContent.trim();
      const holder = doc.createElement('fieldset'), legend = doc.createElement('legend');
      legend.textContent = described && !described.includes('JSON') ? described : '矩阵 ' + name;
      const grid = doc.createElement('div'); grid.className = 'matrix-input-grid';
      const raw = doc.createElement('details'), summary = doc.createElement('summary');
      summary.textContent = '编辑 ' + name + ' 的原始数组';
      const anchor = field.closest('label') || field;
      const separate = field.labels?.[0];
      if (separate && separate !== anchor) { const hidden = separate.hidden; separate.hidden = true; c.cleanup(() => separate.hidden = hidden); }
      anchor.before(holder); raw.append(summary, anchor); holder.append(legend, grid, raw);
      holder.className = 'matrix-editor';
      editors.set(name, {field, grid});
      c.cleanup(() => { holder.before(anchor); holder.remove(); });
      c.listen(grid, 'input', c.safely(event => {
        const cell = event.target;
        if (!cell.matches('input')) return;
        const cells = [...grid.querySelectorAll('input')];
        if (cells.some(input => !Number.isFinite(input.valueAsNumber))) {
          throw new Error('请在每个矩阵格填入有限数字，再查看结果。');
        }
        const values = [];
        for (const input of cells) {
          const row = Number(input.dataset.row);
          (values[row] ||= []).push(input.valueAsNumber);
        }
        field.value = JSON.stringify(values);
        field.dispatchEvent(new Event('input', {bubbles: true}));
        // The shared input handler already owns any validation feedback.
        if (root.getAttribute('aria-invalid') === 'true') throw new Error(c.find('[data-interactive-error]')?.textContent || '请检查矩阵维度与运算条件。');
      }));
    }
    function syncGrid(name, values) {
      if (!values || !editors.has(name)) return;
      const rows = matrix(values), grid = editors.get(name).grid;
      const shape = rows.length + 'x' + rows[0].length;
      if (grid.dataset.shape !== shape) {
        grid.replaceChildren(); grid.dataset.shape = shape;
        grid.style.gridTemplateColumns = 'repeat(' + rows[0].length + ', minmax(3.6em, 1fr))';
        rows.forEach((row, i) => row.forEach((_, j) => {
          const cell = doc.createElement('input'); cell.type = 'number'; cell.step = 'any';
          cell.dataset.row = i; cell.dataset.col = j;
          cell.setAttribute('aria-label', name + ' 第 ' + (i+1) + ' 行第 ' + (j+1) + ' 列');
          grid.append(cell);
        }));
      }
      for (const cell of grid.children) {
        const value = rows[cell.dataset.row][cell.dataset.col];
        if (cell.valueAsNumber !== value) cell.value = value;
      }
    }
    const original = resultNode.innerHTML;
    c.cleanup(() => { resultNode.innerHTML = original; });
    const draw = () => {
      let left, right;
      try { left = JSON.parse(c.find('[data-input="matrix-a"]').value); const value = c.find('[data-input="matrix-b"]')?.value; if (value?.trim()) right = JSON.parse(value); }
      catch { throw new Error('请输入合法 JSON 矩阵，例如 [[1,0],[0,1]]。'); }
      const operation = c.find('[data-input="operation"]')?.value || root.dataset.operation || 'transpose';
      syncGrid('A', left); syncGrid('B', right);
      const calculated = matrixCalculation(operation, left, right);
      resultNode.replaceChildren();
      const stages = [...calculated.stages, { label: '运算结果', value: calculated.result }];
      stages.forEach(stage => {
        const wrap = doc.createElement('div'); wrap.className = 'lab-matrix-wrap';
        const table = doc.createElement('table'), caption = doc.createElement('caption'), body = doc.createElement('tbody'); caption.textContent = stage.label;
        const header = table.createTHead().insertRow();
        const corner = doc.createElement('th'); corner.textContent = '行 / 列'; header.append(corner);
        stage.value[0].forEach((_, j) => { const th = doc.createElement('th'); th.scope = 'col'; th.textContent = j + 1; header.append(th); });
        stage.value.forEach((row, i) => { const tr = doc.createElement('tr');
          const th = doc.createElement('th'); th.scope = 'row'; th.textContent = i + 1; tr.append(th);
          row.forEach((v, j) => { const td = doc.createElement('td'); td.textContent = number(v); td.dataset.cell = `${i},${j}`; td.tabIndex = 0; td.setAttribute('aria-label', `${stage.label}，第 ${i + 1} 行第 ${j + 1} 列：${number(v)}`); tr.append(td); }); body.append(tr); });
        table.prepend(caption); table.append(body); wrap.append(table); resultNode.append(wrap);
      });
      const activate = td => {
        resultNode.querySelectorAll('td').forEach(cell => cell.classList.toggle('is-current', cell === td));
        const [i, j] = td.dataset.cell.split(',').map(Number);
        const stage = [...resultNode.children].indexOf(td.closest('.lab-matrix-wrap'));
        if (stage === calculated.stages.length) {
          explain(i, j);
        } else {
          for (const {grid} of editors.values()) {
            grid.querySelectorAll('.matrix-source').forEach(cell => cell.classList.remove('matrix-source'));
          }
          const label = calculated.stages[stage].label;
          let terms;
          if (operation === 'projection') terms = '√' + number(left[i][j]);
          else if (stage === 0) terms = left.map(row => number(row[j])).join(' + ');
          else if (stage === 1) {
            const totals = calculated.stages[0].value[0];
            terms = number(totals[i]) + ' × ' + number(totals[j]);
          } else if (stage === 2) {
            terms = left.map(row => number(row[i]) + '×' + number(row[j])).join(' + ');
          } else {
            terms = number(calculated.stages[1].value[i][j]) + ' − ' + number(calculated.stages[2].value[i][j]);
          }
          c.output('substitution', label + ' [' + (i+1) + ',' + (j+1) + ']：' + terms + ' = ' + td.textContent);
        }
        c.output('cell', `当前：第 ${i + 1} 行第 ${j + 1} 列 = ${td.textContent}；${td.closest('table').caption.textContent}。`);
      };
      resultNode.querySelectorAll('td').forEach(td => { td.addEventListener('focus', () => activate(td)); td.addEventListener('click', () => activate(td)); });
      c.output('dimensions', calculated.dimensions); c.output('calculation', calculated.rule); c.output('sum', representable(calculated.sum)); c.output('interpretation', calculated.interpretation);
      explain(0, 0);
      function explain(i, j) {
        const inputs = [];
        const take = (name, r, col, value) => { inputs.push([name,r,col]); return number(value); };
        let detail;
        if (operation === 'multiply') {
          detail = left[i].map((v,k) => take('A',i,k,v)+'×'+take('B',k,j,right[k][j])).join(' + ');
        } else if (operation === 'outer') {
          detail = take('A',0,i,left[0][i])+'×'+take('B',0,j,right[0][j]);
        } else if (operation === 'transpose') {
          detail = 'A['+(j+1)+','+(i+1)+'] = '+take('A',j,i,left[j][i]);
        } else if (operation === 'projection') {
          detail = right[0].map((v,k) => take('B',0,k,v)+'×√'+take('A',k,j,left[k][j])).join(' + ');
        } else if (operation === 'normalize') {
          const sum = left[i].reduce((a,v)=>a+Number(v),0);
          left[i].forEach((v,k)=>take('A',i,k,v));
          detail = sum ? number(left[i][j])+' ÷ '+number(sum) : '零行按约定保留零';
        } else {
          detail = '('+number(calculated.stages[1].value[i][j])+' − '+number(calculated.stages[2].value[i][j])+') ÷ '+(left.length*(left.length-1));
        }
        for (const [name,{grid}] of editors) for (const cell of grid.children) {
          cell.classList.toggle('matrix-source', inputs.some(([key,r,col])=>key===name && r===Number(cell.dataset.row) && col===Number(cell.dataset.col)));
        }
        c.output('substitution', '结果['+(i+1)+','+(j+1)+']：'+detail+' = '+number(calculated.result[i][j]));
      }
      c.output('cell', '用 Tab 或点击查看矩阵格的行列位置。');
    };
    connectInputs(root, c, draw);
  });
  // Precomputed steps must come from an actual deterministic trace, explained in static HTML.
  register('stepper', (root, c) => {
    const steps = [...root.querySelectorAll('[data-step]')], choices = [...root.querySelectorAll('[data-step-go]')];
    if (!steps.length || steps.some(step => !step.id) || new Set(steps.map(s => s.id)).size !== steps.length || choices.length !== steps.length || new Set(choices.map(b => b.dataset.stepGo)).size !== steps.length || choices.some(b => !steps.some(s => s.id === b.dataset.stepGo))) throw new Error('步进器的步骤 id 与 data-step-go 按钮须一一对应。');
    let index = Math.max(0, steps.findIndex(step => step.id === c.restored?.step)), timer = null;
    const stop = () => { scope.clearInterval(timer); timer = null; const play = c.find('[data-action="play"]'); if (play) { play.textContent = '播放'; play.setAttribute('aria-pressed', 'false'); } };
    const draw = () => {
      steps.forEach((step, i) => {
        step.classList.toggle('is-current', i === index);
        step.dataset.traceState = i < index ? 'past' : i === index ? 'current' : 'pending';
      });
      choices.forEach(button => { const active = button.dataset.stepGo === steps[index].id; button.setAttribute('aria-current', active ? 'step' : 'false'); button.setAttribute('aria-controls', button.dataset.stepGo); });
      root.querySelectorAll('[data-state-for]').forEach(node => node.classList.toggle('is-current', node.dataset.stateFor === steps[index].id));
      const lines = (steps[index].dataset.lines || '').split(/[ ,]+/);
      root.querySelectorAll('[data-code-line]').forEach(line => line.classList.toggle('is-current', lines.includes(line.dataset.codeLine)));
      c.output('step-status', `第 ${index + 1}/${steps.length} 步：${steps[index].querySelector('h3,h4')?.textContent || steps[index].dataset.label || steps[index].id}`);
      c.output('variables', steps[index].dataset.variables || '变量见本步骤的静态说明。');
      const back = c.find('[data-action="back"]'), next = c.find('[data-action="step"]'); if (back) back.disabled = index === 0; if (next) next.disabled = index === steps.length - 1;
      c.remember({ step: steps[index].id }); if (index === steps.length - 1) stop();
    };
    const select = value => { index = Math.max(0, Math.min(steps.length - 1, value)); draw(); };
    c.on('[data-step-go]', 'click', event => { stop(); select(steps.findIndex(s => s.id === event.currentTarget.dataset.stepGo)); });
    c.on('[data-step-go]', 'keydown', event => { const own = steps.findIndex(s => s.id === event.currentTarget.dataset.stepGo), value = { ArrowRight: own + 1, ArrowDown: own + 1, ArrowLeft: own - 1, ArrowUp: own - 1, Home: 0, End: steps.length - 1 }[event.key]; if (value !== undefined) { event.preventDefault(); stop(); select(value); choices.find(b => b.dataset.stepGo === steps[index].id)?.focus(); } });
    c.on('[data-action="step"]', 'click', () => { stop(); select(index + 1); });
    c.on('[data-action="back"]', 'click', () => { stop(); select(index - 1); });
    c.on('[data-action="reset"]', 'click', () => { stop(); select(0); });
    c.on('[data-action="play"]', 'click', () => { if (timer) return stop(); if (index === steps.length - 1) select(0); const play = c.find('[data-action="play"]'); play.textContent = '暂停'; play.setAttribute('aria-pressed', 'true'); timer = scope.setInterval(c.safely(() => select(index + 1)), 1800); });
    c.listen(doc, 'visibilitychange', () => { if (doc.hidden) stop(); });
    c.cleanup(() => { stop(); steps.forEach(step => delete step.dataset.traceState); root.querySelectorAll('.is-current').forEach(node => node.classList.remove('is-current')); }); draw();
  });
  register('dependency', (root, c) => {
    const buttons = [...root.querySelectorAll('[data-node]')], panels = [...root.querySelectorAll('[data-node-panel]')];
    if (!buttons.length || buttons.some(b => !panels.some(p => p.id === b.dataset.node))) throw new Error('每个知识节点须有对应的静态输入、处理与输出讲解。');
    let index = Math.max(0, buttons.findIndex(b => b.dataset.node === c.restored?.node));
    const draw = () => { buttons.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === index)); b.setAttribute('aria-controls', b.dataset.node); }); panels.forEach(p => p.classList.toggle('is-current', p.id === buttons[index].dataset.node)); c.output('node-status', `当前节点：${buttons[index].textContent}`); c.remember({ node: buttons[index].dataset.node }); };
    c.on('[data-node]', 'click', event => { index = buttons.indexOf(event.currentTarget); draw(); });
    c.on('[data-node]', 'keydown', event => { const own = buttons.indexOf(event.currentTarget), next = { ArrowRight: own + 1, ArrowDown: own + 1, ArrowLeft: own - 1, ArrowUp: own - 1, Home: 0, End: buttons.length - 1 }[event.key]; if (next !== undefined) { event.preventDefault(); index = Math.max(0, Math.min(buttons.length - 1, next)); draw(); buttons[index].focus(); } });
    c.on('[data-action="reset"]', 'click', () => { index = 0; draw(); });
    c.cleanup(() => panels.forEach(p => p.classList.remove('is-current'))); draw();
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
    c.cleanup(() => {
      for (const note of notes) note.hidden = false;
      for (const button of buttons) button.removeAttribute('aria-pressed');
      if (fallback) { fallback.hidden = false; fallback.textContent = initial; }
    });
    select(null);
  });
})(typeof window === 'object' ? window : globalThis);
