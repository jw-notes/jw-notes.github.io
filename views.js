/* Made by jw-notes — https://github.com/jw-notes */
'use strict';
(() => {
  const api = 'https://abacus.jasoncameron.dev';
  const namespace = 'jw-notes';
  const live = location.hostname === 'jw-notes.github.io';

  const seen = key => {
    try { return sessionStorage.getItem(`viewed:${key}`) === '1'; } catch { return false; }
  };
  const remember = key => {
    try { sessionStorage.setItem(`viewed:${key}`, '1'); } catch {}
  };
  const eye = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const format = count => `${count.toLocaleString('en-GB')} view${count === 1 ? '' : 's'}`;

  const show = async (element, firstLoad) => {
    const key = element.dataset.views;
    const count = firstLoad && live && element.hasAttribute('data-views-count') && !seen(key);
    try {
      const response = await fetch(`${api}/${count ? 'hit' : 'get'}/${namespace}/${key}`);
      if (!response.ok) return;
      const { value } = await response.json();
      if (count) remember(key);
      if (!Number.isFinite(value) || value < 0) return;
      element.innerHTML = eye;
      element.append(format(value));
      element.title = 'Times this note has been viewed';
    } catch {}
  };

  const refresh = firstLoad => document.querySelectorAll('[data-views]').forEach(element => show(element, firstLoad));
  refresh(true);
  setInterval(() => { if (!document.hidden) refresh(false); }, 2 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(false); });
})();
