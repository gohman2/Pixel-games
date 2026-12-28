// Язык интерфейса: ru (оригинал в коде), uk, en.
// __t('русский текст') возвращает перевод из словаря i18n/<игра>.js, а без перевода сам текст.
// Язык: выбор на полке (localStorage), иначе язык телефона, иначе английский.
var __t = (function () {
  var KEY = 'shelf_lang', ALL = ['uk', 'en', 'ru'], lang, dict = {};
  try { lang = localStorage.getItem(KEY); } catch (e) { }
  if (ALL.indexOf(lang) < 0) {
    lang = 'en';
    var pref = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < pref.length; i++) { var l = pref[i].slice(0, 2).toLowerCase(); if (ALL.indexOf(l) >= 0) { lang = l; break; } }
  }
  document.documentElement.lang = lang;
  var t = function (s) { var v = dict[s]; return v === undefined || lang === 'ru' ? s : v[lang === 'uk' ? 0 : 1]; };
  t.lang = lang;
  t.add = function (d) { for (var k in d) dict[k] = d[k]; };
  t.set = function (l) { try { localStorage.setItem(KEY, l); } catch (e) { } };
  // Размер шрифта, с которым строка влезает в кнопку шириной w (шрифт моноширинный)
  t.z = function (z, s, w) { return Math.max(4, Math.min(z, w / Math.max(1, String(s).length))); };
  // Держит строку шириной w в пределах экрана: сдвигает, а слишком длинную ещё и сжимает. Возвращает новый x
  t.x = function (c, w, x, al, W, size) {
    if (lang === 'ru') return x;
    var a = al === 'center' ? w / 2 : al === 'right' ? w : 0, max = W - 4;
    if (w > max) { c.font = size * max / w + 'px "Press Start 2P",monospace'; a *= max / w; w = max; }
    return Math.max(a + 2, Math.min(x, W - 2 - w + a));
  };
  // Переводит готовую разметку страницы
  t.dom = function () {
    if (lang === 'ru') return;
    var tr = function (s) { var k = s.trim().replace(/\s+/g, ' '), v = k && t(k); return v && v !== k ? s.replace(s.trim(), function () { return v; }) : s; };
    document.title = tr(document.title);
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) if (!/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) { var r = tr(n.nodeValue); if (r !== n.nodeValue) n.nodeValue = r; }
    document.querySelectorAll('[aria-label],[title],[alt]').forEach(function (e) {
      ['aria-label', 'title', 'alt'].forEach(function (a) { if (e.hasAttribute(a)) e.setAttribute(a, tr(e.getAttribute(a))); });
    });
  };
  return t;
})();
