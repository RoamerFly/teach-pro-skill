/* Course-wide model settings only; no lesson context or chat is read here. */
(() => {
  'use strict';
  const section = document.querySelector('[data-tutor-settings-page]');
  if (!section) return;
  const form = section.querySelector('.tutor-config');
  const status = section.querySelector('.tutor-status');
  const current = section.querySelector('[data-settings-current]');
  const test = section.querySelector('[data-settings-test]');
  const fetchModels = section.querySelector('[data-settings-models]');
  const forget = section.querySelector('[data-settings-forget]');
  const disconnect = section.querySelector('[data-settings-disconnect]');
  const remember = form.elements.remember_key;
  const storageHint = section.querySelector('[data-storage-hint]');
  let keySaved = false;
  const kind = form.elements.kind;
  const model = form.elements.model;
  const manual = section.querySelector('[data-model-manual]');
  const keyToggle = section.querySelector('[data-key-toggle]');
  const protocol = section.querySelector('[data-settings-protocol]');
  let kinds = {};
  let token = '', online = false, configured = false, busy = false;
  const lesson = new URLSearchParams(location.search).get('lesson');
  if (/^[a-z0-9][a-z0-9-]{0,79}$/.test(lesson || '')) {
    document.querySelectorAll('[data-settings-return]').forEach(link => {
      link.href = './lessons/' + lesson + '.html#lesson-tutor';
      link.textContent = '返回本课答疑 →';
    });
  }
  function say(message, state = 'ready') { status.textContent = message; status.dataset.state = state; }
  function controls() {
    section.querySelectorAll('button, input, select').forEach(field => { field.disabled = !online || busy; });
    form.querySelector('button[type="submit"]').disabled = !online || busy;
    fetchModels.disabled = !online || busy;
    test.disabled = !online || busy || !configured;
    forget.disabled = !online || busy;
    disconnect.disabled = !online || busy || !configured;
    remember.disabled = !online || busy;
    syncManual();
  }
  async function api(route, body) {
    const options = { credentials: 'omit', cache: 'no-store', headers: { 'X-Teach-Token': token } };
    if (body !== undefined) { options.method = 'POST'; options.headers['Content-Type'] = 'application/json'; options.body = JSON.stringify(body); }
    const response = await fetch('/api/tutor/' + route, options);
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || '课程设置请求失败');
    return result;
  }
  function showCurrent(result) {
    const saved = result.settings || {};
    keySaved = result.key_saved === true;
    forget.hidden = !keySaved;
    if (result.credential_storage) {
      storageHint.textContent = result.credential_storage.hint || '';
      storageHint.hidden = !storageHint.textContent;
    }
    current.textContent = result.configured
      ? '已连接 · ' + saved.provider + ' / ' + saved.model
      : keySaved ? '已暂停 · ' + saved.provider + ' / ' + saved.model : '尚未连接，选择服务后输入密钥即可开始。';
    form.elements.api_key.placeholder = keySaved ? '已保存在本机，可留空保留' : result.configured ? '已在服务会话中，可留空保留' : '输入密钥，本机模型可留空';
  }
  function showProtocol() {
    const preset = kinds[kind.value];
    protocol.textContent = preset ? preset.note : '兼容 Chat Completions 的文本接口。';
  }
  function setModels(items, selected = '') {
    model.replaceChildren();
    model.add(new Option(items.length ? '请选择模型' : '请先获取模型', ''));
    for (const item of items) model.add(new Option(item.name === item.id ? item.id : item.name + ' · ' + item.id, item.id));
    if (selected && !items.some(item => item.id === selected)) model.add(new Option(selected + (items.length ? '（未在本次列表中）' : '（已保存，可刷新列表核对）'), selected));
    model.add(new Option('手动填写模型 ID…', '__manual__'));
    model.value = selected || '';
    syncManual();
  }
  function syncManual() {
    const active = model.value === '__manual__';
    manual.hidden = !active;
    form.elements.model_manual.disabled = !active || !online || busy;
    form.elements.model_manual.required = active;
  }
  function hideKey() {
    form.elements.api_key.type = 'password';
    keyToggle.setAttribute('aria-pressed', 'false');
    keyToggle.setAttribute('aria-label', '显示 API Key');
    keyToggle.title = '显示 API Key';
  }
  model.addEventListener('change', syncManual);
  keyToggle.addEventListener('click', () => {
    const showing = form.elements.api_key.type === 'password';
    form.elements.api_key.type = showing ? 'text' : 'password';
    keyToggle.setAttribute('aria-pressed', String(showing));
    keyToggle.setAttribute('aria-label', showing ? '隐藏 API Key' : '显示 API Key');
    keyToggle.title = showing ? '隐藏 API Key' : '显示 API Key';
  });
  function applyPreset() {
    const preset = kinds[kind.value];
    if (!preset) return;
    if (kind.value !== 'custom') {
      form.elements.base_url.value = preset.base_url;
      form.elements.mode.value = preset.mode;
      form.elements.provider.value = preset.label;
    }
    form.elements.api_key.value = '';
    form.elements.api_key.placeholder = '输入密钥，本机模型可留空';
    form.elements.thinking.value = 'disabled';
    if (kind.value === 'custom') section.querySelector('.settings-advanced').open = true;
    hideKey();
    setModels([]);
    showProtocol();
  }
  kind.addEventListener('change', applyPreset);
  async function act(button, label, fn) {
    if (busy || !online) return;
    const original = button.textContent;
    button.setAttribute('aria-busy', 'true');
    button.textContent = label;
    busy = true; controls();
    try { await fn(); } catch (error) { say(error.message || '请求失败', 'error'); }
    finally {
      button.textContent = original;
      button.removeAttribute('aria-busy');
      busy = false; controls();
      if (button.isConnected && !button.disabled && !button.hidden && document.activeElement === document.body) button.focus({preventScroll: true});
      const box = status.getBoundingClientRect();
      if (box.top < 0 || box.bottom > window.innerHeight) {
        document.dispatchEvent(new CustomEvent('teach:notice', { detail: { text: status.textContent, state: status.dataset.state } }));
      }
    }
  }
  form.addEventListener('invalid', event => {
    const group = event.target.closest('details');
    if (group) group.open = true;
    say(event.target === model ? '请选择模型，或手动填写模型 ID。' : event.target.validationMessage, 'error');
  }, true);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!online || busy) return;
    const data = Object.fromEntries(new FormData(form));
    if (data.model === '__manual__') data.model = data.model_manual.trim();
    delete data.model_manual;
    data.max_tokens = data.max_tokens.trim() ? Number(data.max_tokens) : null;
    data.context_answers = form.elements.context_answers.checked;
    data.context_resources = form.elements.context_resources.checked;
    data.history_turns = data.history_turns === 'all' ? null : Number(data.history_turns);
    data.remember_key = remember.checked;
    act(form.querySelector('button[type="submit"]'), '保存中…', async () => {
      say('正在保存设置…', 'busy');
      try {
        const result = await api('config', data);
        configured = result.configured; showCurrent(result);
        say('设置已启用，可以返回本课提问。', 'success');
      } finally { form.elements.api_key.value = ''; data.api_key = ''; hideKey(); }
    });
  });
  function edited(event) {
    configured = false;
    say('修改尚未应用，保存后启用。');
    controls();
  }
  form.addEventListener('input', edited);
  form.addEventListener('change', edited);
  fetchModels.addEventListener('click', () => act(fetchModels, '获取中…', async () => {
    const data = { kind: kind.value, base_url: form.elements.base_url.value.trim(), mode: form.elements.mode.value,
      api_key: form.elements.api_key.value };
    say('正在获取模型列表…', 'busy');
    const previous = model.value;
    const result = await api('models', data);
    setModels(result.models || [], result.models?.some(item => item.id === previous) ? previous : result.models?.length === 1 ? result.models[0].id : '');
    say(result.models?.length ? '已获取 ' + result.models.length + ' 个模型，选择后保存。' : '列表为空，可手动填写模型 ID。', result.models?.length ? 'success' : 'ready');
    data.api_key = '';
  }));
  test.addEventListener('click', () => act(test, '测试中…', async () => {
    say('正在测试连接…', 'busy');
    const result = await api('test', {}); say(result.message, 'success');
  }));
  disconnect.addEventListener('click', () => act(disconnect, '断开中…', async () => {
    say('正在断开连接…', 'busy');
    const result = await api('disconnect', {}); configured = false; form.elements.api_key.value = ''; hideKey();
    showCurrent(result); say('连接已断开。', 'success');
  }));
  forget.addEventListener('click', () => {
    if (!window.confirm('删除本机保存的密钥并断开连接？')) return;
    act(forget, '删除中…', async () => {
      say('正在删除本机密钥…', 'busy');
      const result = await api('forget', { confirm: true }); configured = false;
      form.elements.api_key.value = ''; remember.checked = true; hideKey();
      showCurrent(result); say('已删除本机密钥。', 'success');
    });
  });
  async function start() {
    controls();
    if (location.protocol !== 'http:' || location.hostname !== '127.0.0.1') {
      form.hidden = true;
      current.textContent = '当前为静态阅读。' + window.teachStartupHint();
      return;
    }
    try {
      const result = await api('bootstrap'); token = result.token; configured = result.configured; online = true;
      kinds = result.kinds || {};
      for (const [key, value] of Object.entries(result.settings || {})) {
        if (['context_answers', 'context_resources'].includes(key)) form.elements[key].checked = value !== false;
        else if (key === 'history_turns') {
          if (value !== null && ![5, 10].includes(value)) form.elements[key].add(new Option('最近 ' + value + ' 轮', String(value)));
          form.elements[key].value = value === null ? 'all' : String(value);
        } else if (form.elements[key] && !['api_key', 'model', 'remember_key'].includes(key)) form.elements[key].value = value;
      }
      setModels([], result.settings?.model || '');
      if (!result.settings || !Object.keys(result.settings).length) applyPreset();
      else { kind.value = result.settings.kind || 'custom'; showProtocol(); }
      showCurrent(result);
      remember.checked = true;
      say(result.restore_error || (configured ? '模型已就绪' : keySaved ? '连接已暂停，保存并启用即可继续。' : '选服务 → 输入密钥 → 获取模型 → 保存'), result.restore_error ? 'error' : configured ? 'success' : 'ready');
    } catch (error) { say('课程设置不可用：' + error.message + '。核心课程仍可阅读。', 'error'); }
    controls();
  }
  start();
})();
