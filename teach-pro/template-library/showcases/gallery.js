const filters = document.querySelector('[data-gallery-filter]');
filters.hidden = false;
filters.addEventListener('click', event => {
  const button = event.target.closest('[data-kind]');
  if (!button) return;
  filters.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  document.querySelectorAll('[data-family]').forEach(section => {
    section.hidden = button.dataset.kind !== 'all' && button.dataset.kind !== section.dataset.family;
  });
});
