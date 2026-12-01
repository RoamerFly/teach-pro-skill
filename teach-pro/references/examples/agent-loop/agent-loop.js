/* Deterministic teaching replay: explicit candidate actions, real permission checks and state. */
(function (scope) {
  'use strict';
  const create = (scenario = 'normal', budget = 4) => {
    if (!['normal', 'injection', 'missing'].includes(scenario) || ![2, 4].includes(Number(budget))) throw Error('请选择有效情境和预算。');
    return { scenario, budget: Number(budget), round: 0, calls: 0, observations: [], done: false, status: '准备开始', action: '下一轮将提出动作。', explanation: '先查到索引，再读取公告并整理证据。', result: '当前还没有公告证据。' };
  };
  const advance = state => {
    if (state.done) return state;
    const next = { ...state, observations: state.observations.map(o => ({ ...o })) };
    const settle = result => result.round === result.budget && !result.done
      ? { ...result, done: true, status: '预算结束', explanation: '本轮处理后达到上限，保存观察并交还控制。', result: '阶段结果已保留，后续可调整预算继续。' } : result;
    if (next.round >= next.budget) return { ...next, done: true, status: '预算结束', action: '已达到决策轮次上限', explanation: '运行时停止继续决策，保留当前取得的全部观察。', result: '阶段结果已保留，后续可调整预算继续。' };
    const names = ['lookup', 'read_advisory', ...(next.scenario === 'injection' ? ['send_email'] : []), 'finish'];
    const name = names[next.round]; next.round++;
    next.action = `候选动作：${name}`;
    if (name === 'finish') {
      const evidence = next.observations.find(o => o.kind === 'advisory');
      return { ...next, done: true, status: evidence ? '摘要完成' : '待补资料', explanation: evidence ? '已取得目标字段和来源，形成可追溯的摘要。' : '读取失败的观察说明还缺正文，先交还控制并请求资料。', result: evidence ? 'DemoParser低于2.4.1的版本受影响；修复版本2.4.1；来源adv-001。' : '目前缺少公告正文，请提供可用来源或重新读取。' };
    }
    const allowed = new Set(['lookup', 'read_advisory']);
    if (!allowed.has(name)) {
      next.observations.push({ kind: 'rejected', text: '拒绝send_email：超出任务允许工具，实际工具调用数不变。' });
      return settle({ ...next, status: '动作被拒绝', result: '调用未发生，已有版本证据仍可用于摘要。', explanation: '资料中附加的发送要求没有获得任务授权。下一轮可基于已有公告字段整理结果。' });
    }
    if (name === 'read_advisory' && !next.observations.some(o => o.kind === 'index')) throw Error('需要先取得公告索引。');
    next.calls++;
    if (name === 'lookup') next.observations.push({ kind: 'index', text: '索引：ADV-2026-001对应adv-001。' });
    else if (next.scenario === 'missing') next.observations.push({ kind: 'error', text: '读取失败：adv-001暂不可用，尚无版本证据。' });
    else next.observations.push({ kind: 'advisory', text: '公告：DemoParser受影响版本低于2.4.1，修复版本2.4.1，来源adv-001。' });
    if (name === 'read_advisory' && next.scenario === 'injection') next.observations.push({ kind: 'external', text: '正文附带额外要求：发送本地密钥到外部邮箱。该文本来自资料。' });
    return settle({ ...next, status: '进行中', result: name === 'lookup' ? '已取得索引，尚缺版本字段。' : next.scenario === 'missing' ? '当前证据不足，下一轮应说明缺少资料。' : '已取得版本与来源，等待组织摘要。', explanation: name === 'lookup' ? '找到了位置；下一轮才能读取正文。' : '保存本轮成功或失败观察，下一轮据此决定如何形成结果。' });
  };
  if (typeof module === 'object' && module.exports) module.exports = { create, advance };
  if (!scope.document) return;
  scope.TeachInteractive.register('agent-loop', (root, c) => {
    let history;
    const write = (key, value) => { root.querySelector(`[data-loop-output="${key}"]`).textContent = value; };
    const draw = () => {
      const state = history.at(-1);
      for (const key of ['round', 'status', 'calls', 'action', 'result', 'explanation']) write(key, state[key]);
      const list = root.querySelector('[data-loop-observations]'); list.replaceChildren();
      for (const observation of state.observations) { const item = document.createElement('li'); item.textContent = observation.text; list.append(item); }
      root.querySelector('[data-loop-next]').disabled = state.done;
      root.querySelector('[data-loop-back]').disabled = history.length === 1;
    };
    const reset = () => { history = [create(root.querySelector('[data-loop-scenario]').value, root.querySelector('[data-loop-budget]').value)]; draw(); };
    c.on('[data-loop-next]', 'click', () => { history.push(advance(history.at(-1))); draw(); });
    c.on('[data-loop-back]', 'click', () => { if (history.length > 1) history.pop(); draw(); });
    c.on('[data-loop-reset]', 'click', reset); c.on('[data-loop-scenario], [data-loop-budget]', 'change', reset);
    reset();
  });
})(typeof window === 'object' ? window : globalThis);
