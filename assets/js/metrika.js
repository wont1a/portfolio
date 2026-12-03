(() => {
  const id = Number(document.currentScript.dataset.counterId);
  if (!Number.isSafeInteger(id) || id <= 0) return;

  window.ym = window.ym || function () {
    (window.ym.a = window.ym.a || []).push(arguments);
  };
  window.ym.l = Date.now();

  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://mc.yandex.ru/metrika/tag.js';
  document.head.append(tag);
  window.ym(id, 'init', { clickmap: false, trackLinks: false, webvisor: false });

  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-goal]');
    if (link) window.ym(id, 'reachGoal', link.dataset.goal);
  });
})();
