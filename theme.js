// Theme switch. Loaded in <head> so a saved theme applies before the first paint (no flash).
// No saved choice: the site follows the system (prefers-color-scheme) through CSS.
(function () {
  var KEY = 'vk-theme', root = document.documentElement;
  try { var s = localStorage.getItem(KEY); if (s === 'dark' || s === 'light') root.setAttribute('data-theme', s); } catch (e) {}
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function current() { return root.getAttribute('data-theme') || (mq && mq.matches ? 'dark' : 'light'); }
  function paint() {
    var dark = current() === 'dark'; var english = true; try { english = localStorage.getItem('portfolio-language') !== 'ru'; } catch(e) {}
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.setAttribute('aria-pressed', dark ? 'true' : 'false');
      b.setAttribute('aria-label', english ? (dark ? 'Switch to light theme' : 'Switch to dark theme') : (dark ? 'Включить светлую тему' : 'Включить тёмную тему'));
      var l = b.querySelector('.vk-theme-label'); if (l) l.textContent = english ? (dark ? 'light' : 'dark') : (dark ? 'светлая' : 'тёмная');
    });
  }
  function announce() { window.dispatchEvent(new CustomEvent('vk-theme', { detail: current() })); }
  function set(t) {
    root.setAttribute('data-theme', t);
    try { localStorage.setItem(KEY, t); } catch (e) {}
    paint(); announce();
  }
  document.addEventListener('DOMContentLoaded', function () {
    paint();
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.addEventListener('click', function () { set(current() === 'dark' ? 'light' : 'dark'); });
    });
  });
  if (mq && mq.addEventListener) mq.addEventListener('change', function () { paint(); announce(); });
})();
