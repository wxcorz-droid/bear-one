/* 熊仔 Studio 全站主题强调色：只管外观，不碰业务数据。
   选择存在 localStorage.bearAccent，并同步旧的 bear-stage:shared-colors 索引，
   让 night/songs 原有的共用配色脚本跟随同一主题。 */
(function () {
  var ACCENTS = [
    ['red', 'Music 红', '#fa2d48'],
    ['blue', '雾蓝', '#8fa8bc'],
    ['green', '雾绿', '#8fb09a'],
    ['terra', '陶土', '#c08a6e'],
    ['violet', '灰紫', '#a79bbd']
  ];
  var KEY = 'bearAccent', LEGACY = 'bear-stage:shared-colors';
  function current() {
    try {
      var v = localStorage.getItem(KEY);
      if (ACCENTS.some(function (a) { return a[0] === v; })) return v;
      var i = parseInt(localStorage.getItem(LEGACY), 10);
      if (i >= 0 && i < ACCENTS.length) return ACCENTS[i][0];
    } catch (e) {}
    return 'red';
  }
  function apply() {
    var name = current();
    document.documentElement.dataset.accent = name;
    document.querySelectorAll('[data-accent-picker] button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.accent === name));
    });
    return name;
  }
  function set(name) {
    if (!ACCENTS.some(function (a) { return a[0] === name; })) return;
    try {
      localStorage.setItem(KEY, name);
      localStorage.setItem(LEGACY, String(ACCENTS.findIndex(function (a) { return a[0] === name; })));
      localStorage.removeItem(LEGACY + ':native');
    } catch (e) {}
    apply();
    document.querySelectorAll('iframe').forEach(function (f) {
      try { f.contentWindow.postMessage({ type: 'bear-accent', accent: name }, location.origin); } catch (e) {}
    });
    window.dispatchEvent(new Event('storage'));
  }
  function renderPickers() {
    document.querySelectorAll('[data-accent-picker]').forEach(function (box) {
      if (box.dataset.ready) return;
      box.dataset.ready = '1';
      box.setAttribute('role', 'group');
      box.setAttribute('aria-label', '主题颜色');
      ACCENTS.forEach(function (a) {
        var b = document.createElement('button');
        b.type = 'button';
        b.dataset.accent = a[0];
        b.title = a[1];
        b.setAttribute('aria-label', '主题：' + a[1]);
        b.style.setProperty('--dot', a[2]);
        b.onclick = function () { set(a[0]); };
        box.appendChild(b);
      });
    });
    apply();
  }
  window.BearTheme = { set: set, current: current, accents: ACCENTS };
  apply();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderPickers);
  else renderPickers();
  window.addEventListener('storage', function (e) {
    if (!e.key || e.key === KEY || e.key === LEGACY) apply();
  });
  window.addEventListener('message', function (e) {
    if (e.origin === location.origin && e.data && e.data.type === 'bear-accent') apply();
  });
  window.addEventListener('pageshow', apply);
})();
