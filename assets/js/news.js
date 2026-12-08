'use strict';

// Three updates per page, with native touch/trackpad scrolling and keyboard controls.
(() => {
  const section = document.getElementById('news');
  if (!section) return;
  const viewport = section.querySelector('.news-pages');
  const pages = Array.from(section.querySelectorAll('.news-page'));
  const controls = section.querySelector('.news-controls');
  const previous = section.querySelector('[data-news-previous]');
  const next = section.querySelector('[data-news-next]');
  const counter = section.querySelector('.news-count');
  const status = section.querySelector('.news-status');
  let current = 0;
  let frame;
  function render(announce = false) {
    current = Math.max(0, Math.min(pages.length - 1, Math.round(viewport.scrollLeft / viewport.clientWidth)));
    previous.disabled = current === 0;
    next.disabled = current === pages.length - 1;
    counter.textContent = `${current + 1} / ${pages.length}`;
    // Keep offscreen links out of sequential keyboard navigation.
    pages.forEach((page, index) => { page.inert = index !== current; });
    if (announce) status.textContent = document.documentElement.lang === 'zh-CN'
      ? `第 ${current + 1} 页，共 ${pages.length} 页`
      : `Page ${current + 1} of ${pages.length}`;
  }
  function go(index) {
    const target = Math.max(0, Math.min(pages.length - 1, index));
    viewport.scrollTo({ left: target * viewport.clientWidth, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  function localize() {
    section.querySelectorAll('.news-text').forEach(item => { item.title = item.textContent; });
    render();
  }
  controls.hidden = pages.length < 2;
  previous.addEventListener('click', () => go(current - 1));
  next.addEventListener('click', () => go(current + 1));
  // Match the site's sticky-header offset for links to Teaching/Experience/etc.
  viewport.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    const header = document.querySelector('.masthead');
    const top = target.getBoundingClientRect().top + window.scrollY - (header ? header.getBoundingClientRect().height : 0) - 16;
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    window.scrollTo({ top: Math.max(0, top), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }, true);
  viewport.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    go(current + (event.key === 'ArrowRight' ? 1 : -1));
  });
  viewport.addEventListener('scroll', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => render(true));
  }, { passive: true });
  // Keep the selected page aligned after orientation, width or language changes.
  new ResizeObserver(() => {
    viewport.scrollTo({ left: current * viewport.clientWidth, behavior: 'instant' });
    render();
  }).observe(viewport);
  document.addEventListener('site:language-change', localize);
  localize();
})();
