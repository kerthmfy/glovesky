(function () {
  if (window.AndroidBridge) {
    document.documentElement.setAttribute('data-platform', 'android');
    try {
      if (typeof window.AndroidBridge.nativeLiquidBar === 'function' && window.AndroidBridge.nativeLiquidBar() === '1') {
        document.documentElement.classList.add('native-liquid');
      }
    } catch (e) { /* fall back to the CSS glass bar */ }
  }
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  var pref = 'system';
  try { pref = localStorage.getItem('glovesky.appearance') || 'system'; } catch (e) { pref = 'system'; }
  function apply() {
    var mode = (pref === 'light' || pref === 'dark') ? pref : (mq.matches ? 'dark' : 'light');
    var root = document.documentElement;
    if (root.getAttribute('data-appearance') && root.getAttribute('data-appearance') !== mode) {
      root.classList.add('theme-switching');
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { root.classList.remove('theme-switching'); });
      });
    }
    root.setAttribute('data-appearance', mode);
    var color = mode === 'dark' ? '#0D0D0F' : '#F4F4F2';
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i++) metas[i].setAttribute('content', color);
    if (window.GloveskyMaterial) window.GloveskyMaterial.sync();
  }
  window.__gloveskyAppearance = function (next) {
    pref = (next === 'light' || next === 'dark') ? next : 'system';
    try { localStorage.setItem('glovesky.appearance', pref); } catch (e) { /* ignore */ }
    apply();
  };
  apply();
  window.addEventListener('load', function () {
    setTimeout(function () {
      if (typeof window.__gloveskyIntroLeave === 'function') {
        window.__gloveskyIntroLeave();
        return;
      }
      var splash = document.getElementById('introSplash');
      if (splash && !splash.classList.contains('leaving')) splash.classList.add('leaving');
    }, 2800);
  });
  if (/[?&]glass=1\b/.test(window.location.search)) document.documentElement.classList.add('native-glass');
  if (mq.addEventListener) mq.addEventListener('change', apply);
  else if (mq.addListener) mq.addListener(apply);
})();
