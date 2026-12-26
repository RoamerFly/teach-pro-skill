(() => {
  'use strict';

  const root = document.documentElement;
  window.teachStartupHint = () => {
    const platform = navigator.platform || '';
    const entry = document.body.dataset.courseLauncher;
    const action = entry ? (entry === 'start-course.sh' ? '在终端运行 sh ' : '打开 ') + entry
      : /Win/i.test(platform) ? '双击 start-course.cmd'
      : /Mac/i.test(platform) ? '打开 start-course.command' : '在终端运行 sh start-course.sh';
    return '在本地课程目录中' + action + '，再到课程设置中连接模型。';
  };
  root.classList?.add('has-course-js');
  // Older courses retain their learning content and fields while retiring page chrome.
  const readingMain = document.querySelector('main.content');
  if (readingMain && !document.body.classList.contains('settings-page')) {
    for (const header of readingMain.querySelectorAll(':scope > .course-hero, :scope > .lesson-hero')) {
      for (const note of header.querySelectorAll('.eyebrow, .hero-facts, .progress-panel, .lesson-meta')) note.remove();
    }
    for (const note of readingMain.querySelectorAll(':scope > .lesson-details, :scope > .lesson-meta, :scope > .lesson-kind-label')) note.remove();
  }
  const sidebar = document.getElementById('course-sidebar');
  let storage;
  try { storage = window.localStorage; } catch { storage = null; }
  let savedTheme = null;
  if (storage) { try { savedTheme = storage.getItem('course-theme'); } catch {} }
  const themes = [['auto', '跟随系统'], ['light', '浅色'], ['dark', '深色']];
  const validTheme = (value) => themes.some(([theme]) => theme === value);
  root.dataset.theme = validTheme(savedTheme) ? savedTheme : validTheme(root.dataset.theme) ? root.dataset.theme : 'auto';

  const shell = document.querySelector('.page-shell');
  if (sidebar && shell) {
    const collapseKey = `course-sidebar-collapsed:${document.body.dataset.courseKey || 'default'}`;
    const collapseButton = sidebar.querySelector('.sidebar-collapse') || document.createElement('button');
    collapseButton.type = 'button';
    collapseButton.className = 'sidebar-collapse';
    collapseButton.setAttribute('aria-controls', 'course-sidebar');
    collapseButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>';
    const updateCollapse = (collapsed) => {
      shell.classList.toggle('is-sidebar-collapsed', collapsed);
      collapseButton.setAttribute('aria-expanded', String(!collapsed));
      collapseButton.setAttribute('aria-label', collapsed ? '展开左侧导航' : '收起左侧导航');
      collapseButton.title = collapsed ? '展开左侧导航' : '收起左侧导航';
    };
    if (collapseButton.parentElement !== sidebar) sidebar.prepend(collapseButton);
    const compact = window.matchMedia?.('(max-width: 900px)');
    let preference = null;
    const readPreference = () => {
      try { if (storage) preference = storage.getItem(collapseKey); } catch {}
      updateCollapse(preference === null ? Boolean(compact?.matches) : preference === '1');
    };
    readPreference();
    compact?.addEventListener?.('change', () => {
      if (preference === null) updateCollapse(compact.matches);
    });
    window.addEventListener?.('pageshow', event => { if (event.persisted) readPreference(); });
    collapseButton.addEventListener('click', () => {
      const collapsed = !shell.classList.contains('is-sidebar-collapsed');
      preference = collapsed ? '1' : '0';
      updateCollapse(collapsed);
      try { storage?.setItem(collapseKey, preference); } catch {}
    });
  }

  if (sidebar && !sidebar.querySelector('.theme-control')) {
    // Only navigation scrolls; the theme card remains in the sidebar footer.
    const scroll = document.createElement('div');
    scroll.className = 'sidebar-scroll';
    scroll.setAttribute('tabindex', '0');
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', '课程导航滚动区域');
    [...sidebar.children].forEach((child) => {
      if (!child.classList.contains('sidebar-collapse') && !child.classList.contains('sidebar-settings-return') && !child.classList.contains('sidebar-actions')) scroll.appendChild(child);
    });
    sidebar.appendChild(scroll);
    sidebar.classList.add('has-theme-control');

    const control = document.createElement('details');
    control.className = 'theme-control';
    const current = document.createElement('summary');
    current.className = 'theme-current';
    const caption = document.createElement('span');
    caption.className = 'theme-caption';
    caption.textContent = '页面外观';
    const label = document.createElement('span');
    label.className = 'theme-current-label';
    current.appendChild(caption);
    current.appendChild(label);
    const options = document.createElement('div');
    options.className = 'theme-options';
    options.setAttribute('role', 'group');
    options.setAttribute('aria-label', '页面主题');
    const buttons = themes.map(([value, name]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'theme-option';
      button.dataset.themeValue = value;
      button.textContent = name;
      button.addEventListener('click', () => {
        root.dataset.theme = value;
        if (storage) { try { storage.setItem('course-theme', value); } catch {} }
        updateTheme();
        control.open = false;
        current.focus();
      });
      options.appendChild(button);
      return button;
    });
    const updateTheme = () => {
      label.textContent = themes.find(([value]) => value === root.dataset.theme)[1];
      current.setAttribute('aria-label', '页面外观：' + label.textContent + '，选择主题');
      buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.themeValue === root.dataset.theme)));
    };
    control.appendChild(current);
    control.appendChild(options);
    control.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && control.open) {
        event.preventDefault();
        event.stopPropagation();
        control.open = false;
        current.focus();
      }
    });
    document.addEventListener('click', (event) => {
      if (control.open && !control.contains(event.target)) control.open = false;
    });
    sidebar.appendChild(control);
    updateTheme();
  }

  // Entry assessment belongs to the course sequence, before its formal lessons.
  if (sidebar?.querySelectorAll) {
    const entries = [...sidebar.querySelectorAll('a[href]')].filter(link => /(?:^|\/)practice\/entry-assessment\.html(?:[?#].*)?$/.test(link.getAttribute('href') || '') || link.dataset.courseEntry !== undefined);
    let list = sidebar.querySelector('.course-list');
    if (entries.length) {
      if (!list) {
        const nav = document.createElement('nav'); nav.className = 'sidebar-section'; nav.setAttribute('aria-label', '全部课程');
        const heading = document.createElement('h2'); heading.textContent = '课程目录';
        list = document.createElement('ol'); list.className = 'course-list'; nav.append(heading, list);
        (sidebar.querySelector('.sidebar-scroll') || sidebar).append(nav);
      }
      const link = entries.find(item => list.contains(item)) || entries[0];
      const previous = link.parentElement, owner = link.closest('nav');
      const item = previous.tagName === 'LI' ? previous : document.createElement('li');
      item.classList.add('course-entry-item');
      if (link.parentElement !== item) item.append(link);
      list.prepend(item); link.dataset.courseEntry = '';
      if (!link.querySelector('.course-entry-caption')) {
        const caption = document.createElement('small'); caption.className = 'course-entry-caption'; caption.textContent = '学习起点'; link.prepend(caption);
      }
      try { if (new URL(link.href).pathname === location.pathname) link.setAttribute('aria-current', 'page'); } catch {}
      for (const duplicate of entries) if (duplicate !== link) {
        const parent = duplicate.parentElement, nav = duplicate.closest('nav'); duplicate.remove();
        if (parent?.matches('li') && !parent.textContent.trim()) parent.remove();
        if (nav && nav !== list.closest('nav') && !nav.querySelector('a, button')) nav.remove();
      }
      if (owner && owner !== list.closest('nav') && !owner.querySelector('a, button')) owner.remove();
      if (previous !== item && previous.matches('li') && !previous.textContent.trim()) previous.remove();
    }
    for (const link of sidebar.querySelectorAll('.course-list a[href]')) {
      let url; try { url = new URL(link.href, location.href); } catch { continue; }
      if (url.origin !== location.origin) continue;
      const lesson = url.pathname.match(/\/lessons\/(\d+)(?:-s(\d+))?-[^/]+\.html$/);
      const entry = link.dataset.courseEntry !== undefined;
      if (!entry && !lesson) continue;
      if (url.pathname === location.pathname) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
      if (link.dataset.courseNumbered) continue;
      const label = entry ? '00' : lesson[2] ? `${Number(lesson[1])}.${Number(lesson[2])}` : String(Number(lesson[1])).padStart(2, '0');
      const original = link.textContent.trim();
      const number = document.createElement('span'); number.className = 'toc-number'; number.textContent = label; number.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span'); text.className = 'toc-text'; text.append(...link.childNodes);
      if (!entry) {
        for (const node of text.childNodes) if (node.nodeType === 3 && node.textContent.trim()) {
          node.textContent = node.textContent.replace(/^\s*第\s*\d+\s*课(?:\s*补充)?\s*[·:：—-]?\s*/, '').replace(/^\s*补充(?:课)?\s*[·:：—-]\s*/, ''); break;
        }
        if (!link.hasAttribute('aria-label')) link.setAttribute('aria-label', /^第\s*\d+\s*课/.test(original) ? original : `第 ${Number(lesson[1])} 课${lesson[2] ? '补充' : ''} · ${text.textContent.trim()}`);
        if (lesson[2]) link.closest('li')?.classList.add('course-subitem');
      }
      link.append(number, text); link.dataset.courseNumbered = 'true';
    }
  }
  // Course-local navigation state. Settings must not replace the reader's scroll.
  if (sidebar && typeof URL === 'function' && location.href) {
    const settingsLink = sidebar.querySelector('.course-settings-nav a');
    const courseRoot = settingsLink ? new URL('.', settingsLink.href) : new URL(/\/(?:lessons|practice|reference)\//.test(location.pathname) ? '../' : '.', location.href);
    const courseScope = `${document.body.dataset.courseKey || 'default'}:${courseRoot.pathname}`;
    const isSettings = document.body.classList.contains('settings-page');
    let navigationStorage;
    try { navigationStorage = window.sessionStorage; } catch {}
    const readNavigation = (key) => {
      try { return JSON.parse(navigationStorage?.getItem(key) || 'null'); } catch { return null; }
    };
    const writeNavigation = (key, value) => {
      try { navigationStorage?.setItem(key, JSON.stringify(value)); } catch {}
    };
    const returnKey = `course-return:${courseScope}`;
    const withinCourse = (value, includeSettings = false) => {
      try {
        const url = new URL(value, courseRoot);
        let relative = url.pathname.slice(courseRoot.pathname.length);
        if (!relative) { url.pathname += 'index.html'; relative = 'index.html'; }
        const settings = includeSettings && relative === 'settings.html';
        if (url.origin !== courseRoot.origin || !url.pathname.startsWith(courseRoot.pathname)
          || !(settings || /^(?:index|(?:lessons|practice|reference)\/[a-z0-9][a-z0-9-]*)\.html$/.test(relative))) return null;
        if (url.search && (!settings || [...url.searchParams.keys()].some(key => key !== 'lesson')
          || url.searchParams.getAll('lesson').length !== 1 || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(url.searchParams.get('lesson')))) return null;
        return url;
      } catch { return null; }
    };
    const actions = sidebar.querySelector('.sidebar-actions') || document.createElement('div');
    actions.className = 'sidebar-actions';
    if (!actions.isConnected) sidebar.prepend(actions);
    const pageBack = sidebar.querySelector('.sidebar-back') || document.createElement('button'); pageBack.type = 'button'; pageBack.className = 'sidebar-back';
    pageBack.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg>';
    actions.appendChild(pageBack);

    // A tab-local page stack skips anchor changes and consumes entries on Back.
    // History entry IDs also reconcile native browser back/forward and bfcache.
    const stackKey = `course-page-stack:${courseScope}`;
    const pageKey = value => { const url = withinCourse(value, true); return url ? url.origin + url.pathname + url.search : ''; };
    const freshId = () => window.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
    const loadStack = () => {
      const saved = readNavigation(stackKey) || {}, seen = new Set();
      const entries = (Array.isArray(saved.entries) ? saved.entries : []).filter(item => {
        if (!item || typeof item.id !== 'string' || !/^[\w-]{1,120}$/.test(item.id) || seen.has(item.id) || !pageKey(item.href)) return false;
        seen.add(item.id); return true;
      }).map(item => ({ id: item.id, href: withinCourse(item.href, true).href,
        title: typeof item.title === 'string' ? item.title.slice(0, 180) : '上一页',
        x: Number.isFinite(item.x) && item.x >= 0 ? item.x : 0, y: Number.isFinite(item.y) && item.y >= 0 ? item.y : 0 }));
      return { entries, cursor: Number.isInteger(saved.cursor) ? Math.min(Math.max(saved.cursor, 0), entries.length - 1) : entries.length - 1,
        pending: typeof saved.pending === 'string' ? saved.pending : '' };
    };
    let navigation = loadStack(), currentEntry = '', restoreEntry = null;
    const home = new URL('index.html', courseRoot);
    const remembered = isSettings ? readNavigation(returnKey) : null;
    const requestedLesson = isSettings ? new URLSearchParams(location.search).get('lesson') : null;
    const settingsLesson = /^[a-z0-9][a-z0-9-]{0,79}$/.test(requestedLesson || '') ? requestedLesson : null;
    const rememberedPage = withinCourse(remembered?.href);
    const settingsReturn = isSettings ? (settingsLesson
      ? new URL(`lessons/${settingsLesson}.html#lesson-tutor`, courseRoot) : rememberedPage || home) : null;
    const settingsReturnTitle = settingsLesson ? '本课答疑' : rememberedPage && typeof remembered?.title === 'string' ? remembered.title.slice(0, 180) : '课程首页';
    const backTarget = () => {
      const previous = navigation.cursor > 0 ? navigation.entries[navigation.cursor - 1] : null;
      const matches = previous && pageKey(previous.href) === pageKey(settingsReturn?.href);
      if (settingsReturn && (settingsLesson || !previous || matches)) {
        return { ...(matches ? previous : null), href: settingsReturn.href, title: (matches && previous.title) || settingsReturnTitle };
      }
      return previous || (pageKey(location.href) !== pageKey(home.href) ? { href: home.href, title: '课程首页' } : null);
    };
    const renderBack = () => {
      const target = backTarget(); pageBack.disabled = !target;
      pageBack.title = target ? '返回：' + target.title : '暂无上一页';
      pageBack.setAttribute('aria-label', target ? '返回上一页：' + target.title : '暂无上一页');
    };
    const rememberPage = () => {
      const entry = navigation.entries.find(item => item.id === currentEntry);
      if (entry) { entry.href = location.href; entry.x = Math.max(0, window.scrollX || 0); entry.y = Math.max(0, window.scrollY || 0); }
      writeNavigation(stackKey, navigation);
    };
    const visitPage = () => {
      navigation = loadStack(); const key = pageKey(location.href);
      if (!key) { pageBack.disabled = true; return; }
      const marker = window.history?.state?.teachCourseNavigation;
      let index = marker?.scope === courseScope ? navigation.entries.findIndex(item => item.id === marker.id && pageKey(item.href) === key) : -1;
      if (index < 0 && navigation.pending) index = navigation.entries.findIndex(item => item.id === navigation.pending && pageKey(item.href) === key);
      const restoring = index >= 0 && navigation.pending === navigation.entries[index].id;
      if (index < 0 && pageKey(navigation.entries[navigation.cursor]?.href) === key) index = navigation.cursor;
      if (index < 0) {
        navigation.entries = navigation.entries.slice(0, navigation.cursor + 1);
        navigation.entries.push({ id: freshId(), href: location.href, title: '', x: 0, y: 0 }); index = navigation.entries.length - 1;
      }
      navigation.cursor = index; navigation.pending = ''; const entry = navigation.entries[index]; currentEntry = entry.id;
      entry.href = location.href; entry.title = (document.querySelector('main h1')?.textContent.trim() || document.title).slice(0, 180);
      restoreEntry = restoring ? { x: entry.x, y: entry.y } : null;
      try { window.history.replaceState({ ...window.history.state, teachCourseNavigation: { scope: courseScope, id: entry.id } }, ''); } catch {}
      writeNavigation(stackKey, navigation); renderBack();
    };
    visitPage();
    const returnTo = (target, index, href = target.href) => {
      rememberPage();
      if (target.id) { navigation.cursor = index; navigation.pending = target.id; navigation.entries[index].href = href; }
      else {
        const entry = { id: freshId(), href, title: target.title || '上一页', x: 0, y: 0 };
        navigation = { entries: [entry], cursor: 0, pending: entry.id };
      }
      writeNavigation(stackKey, navigation); location.assign(href);
    };
    pageBack.addEventListener('click', () => {
      const target = backTarget(); if (target) returnTo(target, navigation.cursor - 1);
    });
    window.addEventListener('pagehide', rememberPage);
    window.addEventListener('hashchange', rememberPage);
    window.addEventListener('popstate', () => { visitPage(); });
    window.addEventListener('pageshow', event => {
      if (event.persisted) visitPage();
      if (restoreEntry) { const position = restoreEntry; restoreEntry = null; window.requestAnimationFrame(() => window.scrollTo({ left: position.x, top: position.y, behavior: 'instant' })); }
    });
    const saveReader = () => {
      if (!isSettings && withinCourse(location.href)) {
        writeNavigation(returnKey, { href: location.href, title: document.querySelector('main h1')?.textContent.trim() || document.title });
      }
    };
    saveReader();
    if (isSettings) {
      for (const nav of sidebar.querySelectorAll('.sidebar-section')) {
        if (nav.querySelector('[data-settings-return]') || nav.querySelector('h2')?.textContent.trim() === '继续学习') nav.remove();
      }
      for (const link of document.querySelectorAll('.sidebar-settings-return, [data-settings-return]')) {
        const parent = link.parentElement; link.remove();
        if (parent?.tagName === 'P' && !parent.textContent.trim() && !parent.children.length) parent.remove();
      }
    }
    const pageHome = sidebar.querySelector('.sidebar-home') || document.createElement('a');
    pageHome.className = 'sidebar-home'; pageHome.href = home.href;
    pageHome.title = '课程主页'; pageHome.setAttribute('aria-label', '课程主页');
    pageHome.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10.5 9-7.5 9 7.5M5 9v12h14V9M9 21v-7h6v7"/></svg>';
    if (pageKey(location.href) === pageKey(home.href)) pageHome.setAttribute('aria-current', 'page');
    else pageHome.removeAttribute('aria-current');
    actions.appendChild(pageHome);
    const settingsNav = settingsLink?.closest('.course-settings-nav') || document.createElement('nav');
    settingsNav.className = 'course-settings-nav'; settingsNav.setAttribute('aria-label', '课程设置');
    const pageSettings = settingsLink || document.createElement('a'); pageSettings.classList.add('sidebar-settings');
    pageSettings.href = new URL('settings.html', courseRoot).href; pageSettings.title = '课程设置'; pageSettings.setAttribute('aria-label', '课程设置');
    pageSettings.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 3-.6 2.3-2 .9L4.8 5.6 2.3 9.9 4 11.6v.8l-1.7 1.7 2.5 4.3 2.1-.6 2 .9.6 2.3h5l.6-2.3 2-.9 2.1.6 2.5-4.3-1.7-1.7v-.8l1.7-1.7-2.5-4.3-2.1.6-2-.9L14.5 3Z"/><circle cx="12" cy="12" r="3"/></svg>';
    if (isSettings) pageSettings.setAttribute('aria-current', 'page'); else pageSettings.removeAttribute('aria-current');
    settingsNav.appendChild(pageSettings); actions.appendChild(settingsNav);
    const scroll = sidebar.querySelector('.sidebar-scroll') || sidebar;
    const scrollKey = `course-nav-scroll:${courseScope}:${isSettings ? 'settings' : 'reader'}`;
    const saveScroll = () => {
      // Hidden/collapsed navigation has no meaningful geometry to persist.
      if (shell?.classList.contains('is-sidebar-collapsed') || !scroll.clientHeight) return;
      const bounds = scroll.getBoundingClientRect();
      const anchor = [...scroll.querySelectorAll('.course-list a')].find((link) => {
        const rect = link.getBoundingClientRect();
        return rect.bottom > bounds.top && rect.top < bounds.bottom;
      });
      writeNavigation(scrollKey, { top: scroll.scrollTop, anchor: anchor?.href || '',
        offset: anchor ? anchor.getBoundingClientRect().top - bounds.top : 0 });
    };
    const restoreScroll = () => {
      const saved = readNavigation(scrollKey);
      if (!saved || !Number.isFinite(saved.top) || saved.top < 0) return;
      scroll.scrollTop = saved.top;
      const anchor = [...scroll.querySelectorAll('.course-list a')].find((link) => link.href === saved.anchor);
      if (anchor && Number.isFinite(saved.offset)) {
        scroll.scrollTop += anchor.getBoundingClientRect().top - scroll.getBoundingClientRect().top - saved.offset;
      }
    };
    restoreScroll();
    scroll.addEventListener('scroll', saveScroll, { passive: true });
    sidebar.addEventListener('click', (event) => { if (event.target.closest('a')) saveScroll(); });
    window.addEventListener('pagehide', () => { saveScroll(); saveReader(); });
    window.addEventListener('pageshow', (event) => { if (!event.persisted) restoreScroll(); });
  }

  document.querySelectorAll('pre').forEach((pre) => {
    if (pre.querySelector('.copy-code')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-code';
    button.textContent = '复制';
    button.setAttribute('aria-live', 'polite');
    let timer;
    button.addEventListener('click', async () => {
      if (button.hasAttribute('aria-busy')) return;
      clearTimeout(timer);
      const code = pre.querySelector('code')?.innerText ??
        [...pre.childNodes].filter(node => node !== button).map(node => node.textContent).join('');
      button.setAttribute('aria-busy', 'true');
      try {
        await navigator.clipboard.writeText(code);
        button.textContent = '✓ 已复制';
      } catch {
        button.textContent = '请手动复制';
      } finally {
        button.removeAttribute('aria-busy');
      }
      timer = setTimeout(() => { button.textContent = '复制'; }, 2000);
    });
    pre.appendChild(button);
  });

  const tocLinks = [...document.querySelectorAll('[data-toc] a[href^="#"]')];
  for (const list of document.querySelectorAll('[data-toc]')) {
    const numberOutline = () => {
    let chapter = 0, subsection = 0, detail = 0;
    for (const link of list.querySelectorAll('a[href^="#"]')) {
      const item = link.closest('li');
      let target;
      try { target = document.getElementById(decodeURIComponent(link.hash.slice(1))); } catch {}
      const level = target?.tagName === 'H4' || item?.classList.contains('level-4') ? 4 :
        target?.tagName === 'H3' || item?.classList.contains('level-3') || item?.parentElement.closest('li') ? 3 : 2;
      let label;
      if (link.hash === '#lesson-tutor') { label = 'AI'; }
      else if (link.hash === '#orientation' && !target?.querySelector('h2,h3,h4')) { label = '导'; }
      else if (level === 2) { chapter++; subsection = 0; detail = 0; label = String(chapter).padStart(2, '0'); }
      else if (level === 3) { subsection++; detail = 0; label = `${chapter || 1}.${subsection}`; }
      else { detail++; label = `${chapter || 1}.${subsection || 1}.${detail}`; }
      const heading = target?.matches('h2, h3, h4') ? target : target?.querySelector('h2, h3, h4');
      if (label !== 'AI' && heading?.closest('main') && !heading.closest('nav, dialog, [role="dialog"]')) {
        let badge = heading.querySelector(':scope > .content-heading-number');
        if (!badge) {
          badge = document.createElement('span'); badge.className = 'content-heading-number'; badge.setAttribute('aria-hidden', 'true');
          const text = document.createElement('span'); text.className = 'content-heading-text'; text.append(...heading.childNodes);
          heading.append(badge, text); heading.dataset.tocHeadingNumbered = 'true';
        }
        if (badge.textContent !== label) badge.textContent = label;
      }
      if (link.dataset.tocNumbered) {
        const existing = link.querySelector('.toc-number');
        if (existing && existing.textContent !== label) existing.textContent = label;
        continue;
      }
      const number = document.createElement('span'); number.className = 'toc-number'; number.textContent = label; number.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span'); text.className = 'toc-text'; text.append(...link.childNodes);
      link.append(number, text); link.dataset.tocNumbered = 'true'; link.dataset.tocLevel = String(level);
      if (level > 2) item?.classList.add('toc-subitem');
    }
    };
    numberOutline();
    // Tutor and older generators may append navigation after the shared script.
    if ('MutationObserver' in window) new window.MutationObserver(numberOutline).observe(list, { childList: true, subtree: true });
  }
  const tocTargets = tocLinks
    .map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1))))
    .filter(Boolean);

  // Resume only a link already in this course. Reading position is independent of answers.
  const readingKey = (document.body?.dataset.courseKey || 'teach-course') + ':last-reading';
  function rememberReading(link) {
    if (!readingMain?.classList?.contains('lesson-page') || link?.hash === '#lesson-tutor') return;
    try {
      localStorage.setItem(readingKey, JSON.stringify({
        page: location.pathname.split('/').pop(), hash: link?.hash || '',
        section: link?.querySelector('.toc-text')?.textContent || ''
      }));
    } catch {}
  }
  function resumeReading() {
    const links = [...document.querySelectorAll('a[data-reading-link]')];
    if (!links.length) return;
    try {
      const saved = JSON.parse(localStorage.getItem(readingKey));
      const last = links.some(link => link.pathname.split('/').pop() === saved?.page) ? saved : null;
      for (const link of links) {
        const match = link.pathname.split('/').pop() === last?.page;
        link.hash = match && /^#[\w.:-]+$/.test(last.hash) ? last.hash : '';
        const action = link.querySelector('.reading-action');
        action.textContent = match ? '继续学习' : !last && link === links[0] ? '开始学习' : '进入课程';
        link.toggleAttribute('data-resume', match);
        if (match && link.hash && last.section) action.textContent += ' · ' + last.section;
      }
    } catch {}
  }
  resumeReading();
  window.addEventListener?.('pageshow', event => { if (event.persisted) resumeReading(); });
  if ('IntersectionObserver' in window && tocTargets.length) {
    const linkById = new Map(tocLinks.map((link) => [decodeURIComponent(link.hash.slice(1)), link]));
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (!visible) return;
      tocLinks.forEach((link) => { link.classList.remove('is-active'); link.removeAttribute('aria-current'); });
      const active = linkById.get(visible.target.id);
      if (active) { active.classList.add('is-active'); active.setAttribute('aria-current', 'location'); rememberReading(active); }
    }, { rootMargin: '-12% 0px -72% 0px', threshold: [0, 1] });
    tocTargets.forEach((target) => observer.observe(target));
  }

  const figures = [...document.querySelectorAll('.visual-figure')];
  if (figures.length) {
    const updateFigure = (figure) => {
      const overflow = window.getComputedStyle(figure).overflowX;
      const scrollable = ['auto', 'scroll'].includes(overflow) && figure.scrollWidth > figure.clientWidth + 1;
      figure.classList.toggle('is-scrollable', scrollable);
      if (scrollable && !figure.hasAttribute('tabindex')) {
        figure.tabIndex = 0;
        figure.dataset.scrollFocus = '';
      } else if (!scrollable && figure.hasAttribute('data-scroll-focus')) {
        figure.removeAttribute('tabindex');
        delete figure.dataset.scrollFocus;
      }
    };
    const updateFigures = () => figures.forEach(updateFigure);
    const observer = typeof ResizeObserver === 'function'
      ? new ResizeObserver(updateFigures) : null;
    figures.forEach((figure) => {
      // Keep diagram labels legible at split-screen widths. Scale the whole
      // drawing together so text stays anchored to the geometry it describes.
      const svg = figure.querySelector(':scope > svg[viewBox]:not([height])');
      if (svg && !figure.closest('[data-interactive]') && svg.viewBox.baseVal.width > 0) {
        const width = svg.getBoundingClientRect().width;
        let smallest = Infinity;
        svg.querySelectorAll('text').forEach((label) => {
          const matrix = label.getScreenCTM();
          if (matrix && label.textContent.trim() && label.getClientRects().length) {
            const size = parseFloat(getComputedStyle(label).fontSize) * Math.hypot(matrix.c, matrix.d);
            if (size > 0) smallest = Math.min(smallest, size);
          }
        });
        if (width && Number.isFinite(smallest)) {
          svg.style.setProperty('--label-width', Math.ceil(Math.min(width * 14 / smallest, 2400)) + 'px');
        }
      }
      observer?.observe(figure);
      figure.querySelectorAll('img, svg').forEach((media) => observer?.observe(media));
      figure.addEventListener('load', updateFigures, true);
    });
    window.addEventListener('resize', updateFigures);
    updateFigures();
  }

  document.querySelectorAll('[data-quiz]').forEach((quiz) => {
    const submit = quiz.querySelector('[data-quiz-submit]');
    const feedback = quiz.querySelector('[data-quiz-feedback]');
    if (!submit || !feedback) return;
    feedback.setAttribute?.('role', 'status');
    quiz.addEventListener('change', () => {
      feedback.className = 'quiz-feedback';
      feedback.textContent = '';
    });

    submit.addEventListener('click', () => {
      const selected = quiz.querySelector('input[type="radio"]:checked');
      if (!selected) {
        feedback.className = 'quiz-feedback is-visible is-wrong';
        feedback.textContent = '请先选择一个答案。';
        feedback.scrollIntoView?.({ block: 'nearest' });
        return;
      }

      const isCorrect = selected.dataset.correct === 'true';
      const radios = [...quiz.querySelectorAll('input[type="radio"]')];
      const correct = radios.find((radio) => radio.dataset.correct === 'true');
      const authoredAnswer = quiz.dataset.correctAnswer?.trim();
      const label = [...(correct?.labels || [])].find((item) => quiz.contains(item));
      const answer = (authoredAnswer && !radios.some((radio) => radio.value === authoredAnswer)
        ? authoredAnswer : label?.textContent.trim()) || '请查看解析中的正确答案';
      const explanation = selected.dataset.feedback?.trim() || selected.dataset.explanation?.trim()
        || quiz.dataset.explanation?.trim();
      feedback.className = `quiz-feedback is-visible ${isCorrect ? 'is-correct' : 'is-wrong'}`;
      const status = document.createElement('strong');
      status.textContent = isCorrect ? '回答正确' : '还需要调整';
      const summary = document.createElement('p');
      summary.textContent = `正确答案：${answer}`;
      feedback.replaceChildren(status, summary);
      if (explanation) {
        const reason = document.createElement('p');
        reason.textContent = explanation;
        feedback.append(reason);
      }
      feedback.scrollIntoView?.({ block: 'nearest' });
    });
  });

  const storagePrefix = document.body?.dataset.courseKey || 'teach-course';
  const pageId = location.pathname.split('/').pop()?.replace(/\.html?$/i, '') || 'page';
  const saveFields = [...document.querySelectorAll('[data-save-key]')];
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
  // Capture the prompt before the homework dialog moves its fields. Authors can
  // version non-textual conditions (e.g. an illustration replaced at the same URL).
  function questionInfo(field) {
    const task = field.closest?.('[data-homework], [data-exercise], [data-quiz], fieldset') || field;
    const parts = [field.dataset.questionVersion || task.dataset.questionVersion || ''];
    const described = [task, field].flatMap(n => (n.getAttribute?.('aria-describedby') || '').split(/\s+/))
      .filter(Boolean).map(id => document.getElementById(id)).filter(Boolean);
    const prompts = [...task.querySelectorAll('[data-homework-question]')];
    const nodes = [...described, ...(prompts.length ? prompts : [task]), ...(field.labels || [])];
    if (task === field && !isChoiceGroup(field)) {
      const before = (field.labels?.[0] || field).previousElementSibling;
      if (before?.matches('p,legend')) nodes.push(before);
    }
    for (const node of nodes) {
      const copy = node.cloneNode?.(true);
      if (!copy) continue;
      copy.querySelectorAll('script,style,textarea,button,details,[data-content-panel],.answer,[data-homework-feedback],[data-quiz-feedback]').forEach(n => n.remove());
      parts.push(copy.textContent.trim().replace(/\s+/g, ' '));
      for (const img of copy.querySelectorAll('img')) parts.push(img.getAttribute('src'), img.alt);
    }
    if (isChoiceGroup(field)) for (const option of field.querySelectorAll('input[type="radio"]'))
      parts.push(option.value, option.labels?.[0]?.textContent.trim() || '');
    // Non-security fingerprint for accidental reuse of a save key.
    let hash = 2166136261;
    for (const c of JSON.stringify(parts)) hash = Math.imul(hash ^ c.codePointAt(0), 16777619);
    return {question: 'q1-' + (hash >>> 0).toString(36),
      prompt: Array.from(parts.slice(1).filter(Boolean).join(' ')).slice(0, 180).join('')};
  }
  const metaKey = field => `${storagePrefix}:${pageId}:evidence:${field.dataset.saveKey}`;
  for (const field of saveFields) {
    field.teachEvidence = {...questionInfo(field), finished: false, reviewed: false};
  }
  function remember(field) {
    const key = `${storagePrefix}:${field.dataset.saveKey}`;
    const value = fieldValue(field);
    if (value) storage.setItem(key, value); else storage.removeItem(key);
    storage.setItem(metaKey(field), JSON.stringify(field.teachEvidence));
  }
  const saveStatus = document.querySelector('[data-save-status]');
  const status = (message, state = '') => {
    if (!saveStatus) return;
    saveStatus.textContent = message;
    if (saveStatus.dataset) saveStatus.dataset.state = state;
  };
  // Menus close on selection. Keep the outcome visible without moving focus.
  let notice, noticeTimer;
  const announce = (text, state = 'success') => {
    if (!notice) {
      notice = document.createElement('div');
      notice.className = 'course-notice';
      notice.setAttribute('role', 'status');
    }
    clearTimeout(noticeTimer);
    const target = document.querySelector('dialog[open]') || document.body;
    if (notice.parentNode !== target) target.append(notice);
    const repeated = notice.textContent === text;
    notice.dataset.state = state;
    notice.textContent = text;
    if (repeated && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      notice.animate?.([{ opacity: .5 }, { opacity: 1 }], 180);
    }
    noticeTimer = setTimeout(() => { notice.textContent = ''; }, state === 'error' ? 4800 : 2400);
  };
  document.addEventListener('teach:notice', event => {
    if (event.detail?.text) announce(event.detail.text, event.detail.state);
  });
  const updatedKey = `${storagePrefix}:${pageId}:updated-at`;
  const fieldTimesKey = `${storagePrefix}:${pageId}:field-updated-at`;
  const markUpdated = (keys, now) => {
    let times = {};
    try { times = JSON.parse(storage.getItem(fieldTimesKey) || '{}'); } catch {}
    if (!times || typeof times !== 'object' || Array.isArray(times)) times = {};
    keys.forEach((key) => { times[key] = now; });
    storage.setItem(fieldTimesKey, JSON.stringify(times));
    storage.setItem(updatedKey, now);
  };
  if (!storage && saveFields.length) status('当前浏览器无法本地保存，请检查目录同步或下载备份', 'error');
  if (storage) {
    try {
      saveFields.forEach((field) => {
        const key = `${storagePrefix}:${field.dataset.saveKey}`;
        const value = storage.getItem(key);
        const info = JSON.parse(storage.getItem(metaKey(field)) || 'null');
        if (info && info.question !== field.teachEvidence.question) {
          field.teachRevised = true;
          if (value) storage.setItem(metaKey(field) + ':previous:' + info.question, JSON.stringify({value, info}));
          return;
        }
        if (info) Object.assign(field.teachEvidence, {finished: !!info.finished, reviewed: !!info.reviewed});
        if (value !== null) setFieldValue(field, value);
      });
      const updated = storage.getItem(updatedKey);
      if (updated && saveFields.some((field) => fieldValue(field))) status(`浏览器副本已恢复 · ${new Date(updated).toLocaleString()}`, 'saved');
    } catch { status('本地记录读取失败；仍可导出当前答案'); }
  }
  function saveLocal(field) {
    if (!storage) return;
    try {
      remember(field);
      const now = new Date();
      markUpdated([field.dataset.saveKey], now.toISOString());
      status(`浏览器副本已保存 · ${now.toLocaleString()}`, 'saved');
    } catch { status('浏览器副本保存失败，请检查目录同步或下载备份', 'error'); }
  }
  for (const field of saveFields) {
    const edit = () => {
      field.teachEvidence.finished = false;
      saveLocal(field);
    };
    field.addEventListener('input', edit);
    if (isChoiceGroup(field)) field.addEventListener('change', edit);
  }
  document.addEventListener('teach:answer-state', e => e.detail.fields.forEach(saveLocal));
  document.addEventListener('teach:answers-restored', e => {
    for (const field of e.detail?.restored || []) {
      try { if (storage) remember(field); } catch {}
    }
  });
  document.querySelectorAll('[data-save-clear]').forEach((button) => button.addEventListener('click', () => {
    if (!window.confirm('确定清空本页答案与疑难记录吗？')) return;
    let failed = !storage;
    saveFields.forEach((field) => {
      setFieldValue(field, '');
      field.teachEvidence.finished = field.teachEvidence.reviewed = false;
      if (storage) { try { remember(field); } catch { failed = true; } }
    });
    document.querySelectorAll('[data-quiz-feedback]').forEach((feedback) => {
      feedback.className = 'quiz-feedback';
      feedback.textContent = '';
    });
    if (storage) { try { markUpdated(saveFields.map((field) => field.dataset.saveKey), new Date().toISOString()); } catch { failed = true; } }
    const text = failed ? '页面已清空，浏览器副本可能仍有记录' : '已清空本页学习记录';
    status(text, failed ? 'error' : '');
    announce(text, failed ? 'error' : 'success');
    document.dispatchEvent(new CustomEvent('teach:answers-cleared'));
  }));
  document.querySelectorAll('[data-save-export]').forEach((button) => button.addEventListener('click', () => {
    let savedAt = null;
    if (storage) { try { savedAt = storage.getItem(updatedKey); } catch {} }
    const payload = { course: storagePrefix, page: pageId, exported_at: new Date().toISOString(), saved_at: savedAt, fields: {} };
    payload.evidence = Object.fromEntries(saveFields.map(f => [f.dataset.saveKey, f.teachEvidence]));
    saveFields.forEach((field) => { payload.fields[field.dataset.saveKey] = fieldValue(field); });
    let url;
    try {
      url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = storagePrefix + '-' + pageId + '-answers.json';
      link.click();
      announce('已发起学习记录下载');
    } catch {
      announce('下载未启动，请重试或手动复制答案', 'error');
    } finally {
      if (url) setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }));
  // Compact at rest, grow with the actual answer, including restored and cleared values.
  const answerAreas = [...document.querySelectorAll('textarea[data-save-key]')];
  const fitAnswer = (area) => {
    if (!area.getClientRects().length) return;
    area.classList.add('answer-autogrow');
    area.rows = Number(area.dataset.answerRows) || 2;
    area.style.height = 'auto';
    const height = Math.max(64, Math.min(360, area.scrollHeight + 2));
    area.style.height = `${height}px`;
    area.style.overflowY = area.scrollHeight + 2 > 360 ? 'auto' : 'hidden';
  };
  const fitAnswers = () => answerAreas.forEach(fitAnswer);
  answerAreas.forEach(area => area.addEventListener('input', () => fitAnswer(area)));
  document.addEventListener('teach:answers-restored', fitAnswers);
  document.addEventListener('teach:answers-cleared', fitAnswers);
  document.addEventListener('toggle', fitAnswers, true);
  if (answerAreas.length) window.addEventListener('resize', fitAnswers);
  fitAnswers();
  // Preserve DOM order and live controls: only reading paragraphs get a fluid text flow.
  function enhanceLessonContent() {
    const main = document.querySelector('main');
    if (!main?.querySelectorAll || document.body.classList.contains('settings-page')) return;
    for (const section of main.querySelectorAll('.lesson-body > section, .lesson-page > .content-section, .reference-body > section')) {
      if (section.matches('[data-interactive], [data-content-panel], .reading-linear') || section.closest('dialog, [data-interactive], .prose-grid, .code-explainer')) continue;
      let run = [];
      const flush = () => {
        if (run.reduce((n, p) => n + p.textContent.length, 0) >= 160) {
          const flow = document.createElement('div'); flow.className = 'prose-flow';
          run[0].before(flow);
          run.forEach(paragraph => {
            // Prose stays prose; only an explicit takeaway earns a quiet callout.
            if (paragraph.dataset.readingKind !== 'takeaway' && !paragraph.hasAttribute('data-reading-card')) {
              flow.append(paragraph); return;
            }
            const card = document.createElement('div'); card.className = 'reading-card';
            card.dataset.readingKind = paragraph.dataset.readingKind || 'concept';
            if (paragraph.dataset.readingLabel) {
              const title = document.createElement('h3'); title.className = 'reading-card-label';
              title.textContent = paragraph.dataset.readingLabel; card.append(title);
            }
            card.append(paragraph); flow.append(card);
          });
        }
        run = [];
      };
      for (const child of [...section.children]) {
        if (child.matches('p:not([data-homework-question])') && !child.querySelector('[data-save-key], button, input, select')) run.push(child);
        else flush();
      }
      flush();
    }
    if (!window.HTMLDialogElement?.prototype.showModal) return;
    let sequence = 0;
    // Deepest first keeps nested resources and their IDs intact. Menus are separate controls.
    const sources = [...main.querySelectorAll('[data-content-panel]:not([data-panel-ready]), details')].reverse();
    for (const source of sources) {
      if (source.closest('nav, .tutor-dialog, [data-tutor], .record-tools') || source.dataset.panelReady) continue;
      const legacy = source.tagName === 'DETAILS';
      const heading = legacy ? source.querySelector(':scope > summary') : source.querySelector(':scope > h2, :scope > h3');
      const title = source.dataset.panelTitle || heading?.textContent.trim() || '补充讲解';
      const entry = legacy ? document.createElement('div') : source;
      if (legacy) {
        for (const attr of source.attributes) if (attr.name !== 'open') entry.setAttribute(attr.name, attr.value);
        source.replaceWith(entry);
      }
      entry.classList.add('content-panel-entry'); entry.dataset.panelReady = 'true';
      const dialog = document.createElement('dialog'); dialog.className = 'content-dialog';
      do { dialog.id = 'lesson-content-' + ++sequence; } while (document.getElementById(dialog.id));
      const header = document.createElement('header'); header.className = 'content-dialog-header';
      const h2 = document.createElement('h2'); h2.id = heading?.id || dialog.id + '-title'; h2.textContent = title;
      dialog.setAttribute('aria-labelledby', h2.id);
      const close = document.createElement('button'); close.type = 'button'; close.className = 'content-dialog-close'; close.setAttribute('aria-label', '关闭' + title);
      close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
      header.append(h2, close);
      const body = document.createElement('div'); body.className = 'content-dialog-body';
      for (const node of [...source.childNodes]) if (node !== heading) body.append(node);
      if (!legacy) heading?.remove();
      const footer = document.createElement('footer'); footer.className = 'content-dialog-footer';
      const back = document.createElement('button'); back.type = 'button'; back.textContent = entry.closest('.homework-dialog') ? '返回作业' : '返回课堂'; footer.append(back);
      dialog.append(header, body, footer);
      const button = document.createElement('button'); button.type = 'button'; button.className = 'content-panel-open'; button.dataset.contentOpen = dialog.id;
      button.setAttribute('aria-haspopup', 'dialog'); button.setAttribute('aria-controls', dialog.id); button.textContent = title;
      const mark = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); mark.setAttribute('viewBox', '0 0 24 24'); mark.setAttribute('aria-hidden', 'true');
      mark.innerHTML = '<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>'; button.append(mark);
      entry.append(button, dialog);
      button.addEventListener('click', () => {
        if (dialog.open) return;
        dialog.showModal(); close.focus({ preventScroll: true });
        const panel = button.closest('.homework-panel');
        if (panel) {
          const fields = saveFields.filter(f => panel.contains(f) && !f.teachEvidence.reviewed);
          fields.forEach(f => { f.teachEvidence.reviewed = true; });
          if (fields.length) document.dispatchEvent(new CustomEvent('teach:answer-state', {detail: {fields}}));
        }
        document.dispatchEvent(new CustomEvent('teach:answers-restored'));
      });
      close.addEventListener('click', () => dialog.close()); back.addEventListener('click', () => dialog.close());
      dialog.addEventListener('close', () => button.focus({ preventScroll: true }));
    }
    main.dataset.contentPanelsReady = 'true';
  }
  // Classic local script works in both file and loopback modes; old pages need no HTML rewrite.
  if (document.currentScript?.src && document.querySelector('main')) {
    const homework = document.createElement('script');
    homework.src = new URL('homework.js', document.currentScript.src).href;
    homework.addEventListener('load', enhanceLessonContent);
    homework.addEventListener('error', enhanceLessonContent);
    document.head.appendChild(homework);
  }
})();
