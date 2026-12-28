// Полный экран: кнопка в меню и на паузе, клавиша F, на телефоне включается с первым касанием
(() => {
  const root = document.documentElement, req = root.requestFullscreen || root.webkitRequestFullscreen, b = document.getElementById('fs');
  if (!req || !(document.fullscreenEnabled || document.webkitFullscreenEnabled)) return;
  const on = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const full = v => { try { const r = v ? req.call(root, { navigationUI: 'hide' }) : (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (r && r.catch) r.catch(() => { }); } catch (e) { } };
  let asked = false;
  for (const t of ['pointerdown', 'pointerup', 'touchstart']) b.addEventListener(t, e => e.stopPropagation());
  b.addEventListener('click', e => { e.stopPropagation(); asked = true; full(!on()); b.blur(); });
  addEventListener('click', () => { if (!asked && matchMedia('(pointer: coarse)').matches) { asked = true; full(true); } });
  addEventListener('keydown', e => { if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey && !e.metaKey) full(!on()); });
  for (const t of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(t, () => { b.textContent = on() ? __t('Свернуть') : __t('Весь экран'); dispatchEvent(new Event('resize')); });
  setInterval(() => { const G = window.GAME && window.GAME.G; b.hidden = !!G && G.scene === 'play' && !G.paused; }, 200);
})();
