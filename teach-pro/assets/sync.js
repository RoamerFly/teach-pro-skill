(() => {
  'use strict';

  const fields = [...document.querySelectorAll('[data-save-key]')];
  const isChoiceGroup = (field) => field.matches?.('[data-quiz]');
  const fieldValue = (field) => isChoiceGroup(field)
    ? (field.querySelector('input[type="radio"]:checked')?.value || '')
    : field.value;
  const setFieldValue = (field, value) => {
    if (isChoiceGroup(field)) {
      field.querySelectorAll('input[type="radio"]').forEach((input) => { input.checked = value !== '' && input.value === value; });
    } else {
      field.value = value;
    }
  };
  if (!fields.length) return;
  const page = location.pathname.split('/').pop()?.replace(/\.html?$/i, '') || '';
  const baseStatus = document.querySelector('[data-save-status]');
  if (!baseStatus || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(page)) return;
  const syncStatus = document.createElement('span');
  syncStatus.className = 'sync-status';
  syncStatus.setAttribute('aria-live', 'polite');
  baseStatus.parentNode.appendChild(syncStatus);
  const say = (message, state) => {
    syncStatus.textContent = message;
    syncStatus.dataset.state = state;
  };

  if (location.protocol !== 'http:' || location.hostname !== '127.0.0.1') {
    say('通过课程启动器打开，即可同步到课程目录', 'offline');
    return;
  }

  const endpoint = `/api/submissions/${encodeURIComponent(page)}`;
  const course = document.body?.dataset.courseKey || 'teach-course';
  const updatedKey = `${course}:${page}:updated-at`;
  const versions = new Map(), conflicts = new Set();
  let patch = false;
  function snapshot() {
    const subset = patch ? fields.filter(f => dirty.has(f.dataset.saveKey)) : fields;
    const collect = value => Object.fromEntries(subset.map(f => [f.dataset.saveKey, value(f)]));
    const data = {fields: collect(fieldValue)};
    if (patch) {
      data.sync_version = 2;
      data.versions = collect(f => versions.get(f.dataset.saveKey) ?? 0);
      data.evidence = collect(f => f.teachEvidence);
    }
    return data;
  }
  const warn = text => {
    say(text, 'conflict');
    document.dispatchEvent(new CustomEvent('teach:notice', {detail: {text, state: 'error'}}));
  };
  const timesKey = `${course}:${page}:field-updated-at`;
  const dirty = new Map();
  let ready = false, restoring = false, writing = false, revision = 0, timer = null, retryTimer = null, retries = 0;
  const mark = (field) => dirty.set(field.dataset.saveKey, ++revision);
  const stopRetry = () => { clearTimeout(retryTimer); retryTimer = null; };
  async function request(options = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(endpoint, { credentials: 'omit', cache: 'no-store', ...options, signal: controller.signal });
      if (!response.ok && !(response.status === 409 && options.method === 'POST')) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } finally { clearTimeout(timeout); }
  }
  function retry() {
    if (retryTimer || retries >= 3) return;
    retryTimer = setTimeout(() => { retryTimer = null; restore(); }, 1000 * 2 ** retries++);
  }
  function schedule(delay = 350) {
    clearTimeout(timer);
    timer = setTimeout(() => { timer = null; if (ready) persist(); else restore(); }, delay);
  }
  async function persist() {
    if (!ready || writing || !dirty.size) return;
    writing = true;
    const changes = new Map(dirty), body = JSON.stringify(snapshot());
    say('正在写入课程目录…', 'pending');
    try {
      const reply = await request({ method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body });
      for (const [key, v] of Object.entries(reply.versions || {})) versions.set(key, v);
      for (const key of reply.conflicts || []) {
        conflicts.add(key);
        // The submitted alternative is archived. Never retry it as a fresh edit.
        try {
          const times = JSON.parse(window.localStorage.getItem(timesKey) || '{}');
          delete times[key];
          window.localStorage.setItem(timesKey, JSON.stringify(times));
          window.localStorage.removeItem(updatedKey);
        } catch {}
      }
      for (const [key, value] of changes) if (dirty.get(key) === value) dirty.delete(key);
      retries = 0; stopRetry();
      if (conflicts.size && !dirty.size) warn('同一道题在其他窗口已修改。本次答案另存到 learner-submissions/history，刷新查看课程目录中的版本。');
      else if (!dirty.size) say('已写入课程目录 · AI 下次对话可直接读取', 'saved');
    } catch {
      ready = false;
      say('课程目录同步失败，可下载备份', 'offline'); retry();
    } finally {
      writing = false;
      if (ready && dirty.size) schedule(0);
    }
  }
  async function restore() {
    if (restoring || writing || ready) return;
    restoring = true;
    try {
      const saved = await request();
      if (!saved || !saved.fields || typeof saved.fields !== 'object' || Array.isArray(saved.fields)) throw new Error('invalid record');
      let localUpdated = null, times = {};
      try {
        localUpdated = window.localStorage.getItem(updatedKey);
        times = JSON.parse(window.localStorage.getItem(timesKey) || '{}');
      } catch {}
      if (!times || typeof times !== 'object' || Array.isArray(times)) times = {};
      const newer = (time) => Boolean(time && (!saved.saved_at || Date.parse(time) > Date.parse(saved.saved_at)));
      patch = saved.sync_version === 2 && fields.every(f => !!f.teachEvidence);
      const changed = [], restored = [];
      let revised = false, unverified = false;
      const legacyNewer = !Object.keys(times).length && newer(localUpdated);
      for (const field of fields) {
        const key = field.dataset.saveKey;
        const meta = saved.evidence?.[key];
        const different = meta && field.teachEvidence && meta.question !== field.teachEvidence.question;
        const current = saved.versions?.[key] ?? 0;
        if (!versions.has(key) || !dirty.has(key)) versions.set(key, current);
        if (!dirty.has(key) && !field.teachRevised && !different &&
            (newer(times[key]) || (legacyNewer && fieldValue(field)))) mark(field);
        if (dirty.has(key)) continue;
        if (different) {
          revised = true;
          changed.push(key);
          setFieldValue(field, '');
          field.teachEvidence.finished = field.teachEvidence.reviewed = false;
          continue;
        }
        if (typeof saved.fields[key] === 'string') {
          if (!meta && saved.fields[key]) unverified = true;
          if (field.teachEvidence) {
            field.teachEvidence.finished = !!meta?.finished;
            field.teachEvidence.reviewed = !!meta?.reviewed;
          }
          restored.push(field);
          if (fieldValue(field) !== saved.fields[key]) changed.push(key);
          setFieldValue(field, saved.fields[key]);
          if (saved.saved_at) times[key] = saved.saved_at;
          try { window.localStorage.setItem(`${course}:${key}`, fieldValue(field)); } catch {}
        }
      }
      try {
        window.localStorage.setItem(timesKey, JSON.stringify(times));
        if (!dirty.size && saved.saved_at) window.localStorage.setItem(updatedKey, saved.saved_at);
      } catch {}
      document.dispatchEvent(new CustomEvent('teach:answers-restored', { detail: { changed, restored } }));
      ready = true; stopRetry();
      if (dirty.size) schedule(0);
      else {
        retries = 0;
        if (revised) say('题目已更新，旧作答保留在课程目录。请按新题作答。', 'revised');
        else if (!patch && fields.every(f => !!f.teachEvidence)) say('课程服务使用旧版整页同步，请在单个窗口作答。', 'legacy');
        else if (unverified) say('已恢复旧版作答，题目和完成状态待核对。', 'saved');
        else say(saved.saved_at ? '已从课程目录恢复 · AI 下次对话可直接读取' : '课程目录已连接；填写后自动同步给 AI', saved.saved_at ? 'saved' : 'ready');
      }
    } catch {
      say('课程目录不可用，可下载备份', 'offline'); retry();
    } finally { restoring = false; }
  }
  function edited(field, delay) {
    mark(field); retries = 0; stopRetry();
    if (ready) say('正在写入课程目录…', 'pending');
    schedule(delay);
  }
  fields.forEach((field) => {
    field.addEventListener('input', () => edited(field, 350));
    field.addEventListener('change', () => edited(field, 0));
  });
  document.addEventListener('teach:answer-state', event => {
    for (const field of event.detail.fields) edited(field, 0);
  });
  // Only course.js emits this event, after the learner confirms clearing.
  document.addEventListener('teach:answers-cleared', () => { fields.forEach(mark); if (ready) say('正在写入课程目录…', 'pending'); retries = 0; stopRetry(); schedule(0); });
  const reconnect = () => { if (!ready && !restoring && !writing) { retries = 0; stopRetry(); restore(); } };
  window.addEventListener('focus', reconnect); window.addEventListener('online', reconnect);
  window.addEventListener('pagehide', () => {
    if (!ready || !dirty.size || typeof navigator.sendBeacon !== 'function') return;
    if (writing && !patch) return;
    clearTimeout(timer);
    navigator.sendBeacon(endpoint, new Blob([JSON.stringify(snapshot())], { type: 'application/json' }));
  });
  restore();
})();
