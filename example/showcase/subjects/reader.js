// Public lessons keep the teaching interactions and browser notes, with no account settings.
(() => {
  document.querySelector('.course-settings-nav')?.remove();
  const summary = document.querySelector('.lesson-toolbar .lead');
  if (summary) summary.style.fontSize = '.875rem';
  const frame = window.frameElement;
  if (!frame?.hasAttribute('data-live-lesson')) return;

  // Show the very same experiment in the gallery. A normal visit always opens the whole lesson.
  const activity = document.querySelector('article [data-interactive^="local-"], article [data-interactive="scene"]');
  if (!activity) return;
  const sheet = document.createElement('div');
  sheet.className = 'lesson-body';
  sheet.append(activity);
  document.body.replaceChildren(sheet);
  document.documentElement.dataset.theme = 'light';
  document.documentElement.style.fontSize = '16px';
  document.body.style.cssText = 'margin:0; padding:0; background:var(--surface); min-height:0';
  activity.style.cssText += ';margin:0; border:0; box-shadow:none; padding:1rem';
  // Keep the graph and time controls together in the smaller preview.
  if (activity.matches('[data-interactive="scene"]')) {
    const style = document.createElement('style');
    style.textContent = `
      .lesson-body .learning-view .scene-panel {padding:0}
      .lesson-body .learning-view .scene-panel svg {max-inline-size:31rem}
      .lesson-body .learning-view .scene-reading {max-width:none;margin-block:8px}
      .lesson-body .learning-view .scene-controls {margin-block:8px;padding-block:8px}
      .lesson-body .learning-view .scene-takeaway {max-width:none;margin:0}
      .lesson-body .learning-view h4 {margin-block:0}
      .lesson-body .learning-view > section {margin-block:8px}
    `;
    document.head.append(style);
  }
  const resize = () => { frame.height = Math.ceil(sheet.getBoundingClientRect().height) + 2; };
  new ResizeObserver(resize).observe(sheet);
  resize();
  frame.dataset.ready = 'true';
})();
