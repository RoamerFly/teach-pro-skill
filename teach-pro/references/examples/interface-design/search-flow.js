/* Local search prototype for studying a complete interaction, with explicit response steps. */
(function (scope) {
  'use strict';
  const catalogue = ['交互设计基础', '界面信息层次', '交互原型与可用性观察'];
  const initial = () => ({ phase: 'idle', query: '', items: [], selected: '', note: '输入关键词，查找你想学习的课程。' });
  function transition(state, action, value = '') {
    const s = { ...state, items: [...state.items] };
    if (action === 'reset') return initial();
    if (action === 'search' && s.phase !== 'loading') {
      s.query = String(value).trim(); s.items = []; s.selected = '';
      s.phase = s.query ? 'loading' : 'idle';
      s.note = s.query ? `正在查找“${s.query}”；等待返回结果。` : '先输入关键词，再开始搜索。';
    } else if (action === 'resolve' && s.phase === 'loading') {
      s.items = catalogue.filter(title => title.includes(s.query));
      s.phase = s.items.length ? 'results' : 'empty';
      s.note = s.items.length ? `“${s.query}”找到${s.items.length}门课，可以打开详情。` : `没有找到“${s.query}”相关课程，可以修改关键词。`;
    } else if (action === 'fail' && s.phase === 'loading') {
      s.phase = 'error'; s.note = `“${s.query}”的请求失败，关键词已保留，可以重试。`;
    } else if (action === 'retry' && s.phase === 'error') {
      s.phase = 'loading'; s.note = `正在重试“${s.query}”。`;
    } else if (action === 'open' && s.phase === 'results' && s.items.includes(value)) {
      s.phase = 'detail'; s.selected = value; s.note = `已打开“${value}”，返回后保留搜索结果。`;
    } else if (action === 'back' && s.phase === 'detail') {
      s.phase = 'results'; s.selected = ''; s.note = `已回到“${s.query}”的${s.items.length}项结果。`;
    }
    return s;
  }
  if (typeof module === 'object' && module.exports) module.exports = { initial, transition };
  if (!scope.document || !scope.TeachInteractive) return;
  scope.TeachInteractive.register('search-flow', (root, c) => {
    let state = initial();
    const input = c.find('[data-search-input]'), items = c.find('[data-search-results]');
    const labels = { idle: '等待输入', loading: '加载中', results: '结果列表', empty: '无匹配结果', error: '请求失败', detail: '课程详情' };
    function draw() {
      c.output('search-status', state.note); c.output('search-phase', labels[state.phase]);
      c.output('search-query', state.query || '尚未提交');
      items.replaceChildren();
      if (state.phase === 'results') state.items.forEach(title => {
        const li = document.createElement('li'), button = document.createElement('button');
        button.type = 'button'; button.textContent = title; button.addEventListener('click', c.safely(() => act('open', title)));
        li.append(button); items.append(li);
      });
      const detail = c.find('[data-search-detail]'); detail.hidden = state.phase !== 'detail';
      c.output('search-title', state.selected);
      for (const action of ['resolve', 'fail']) c.find(`[data-search-action="${action}"]`).disabled = state.phase !== 'loading';
      c.find('[data-search-action="retry"]').hidden = state.phase !== 'error';
      c.find('[data-search-action="back"]').hidden = state.phase !== 'detail';
      c.find('[data-search-submit]').disabled = state.phase === 'loading';
    }
    function act(action, value) { state = transition(state, action, value); if (action === 'reset') input.value = '交互'; draw(); }
    c.on('[data-search-form]', 'submit', event => { event.preventDefault(); act('search', input.value); });
    c.on('[data-search-action]', 'click', event => act(event.currentTarget.dataset.searchAction));
    c.on('[data-action="record"]', 'click', () => c.report(`搜索观察：关键词“${state.query || '尚未提交'}”；当前状态：${labels[state.phase]}；反馈：${state.note}`));
    draw();
  });
})(typeof window === 'object' ? window : globalThis);
