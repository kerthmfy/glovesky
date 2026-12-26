(function () {
  if (window.AndroidBridge) document.documentElement.setAttribute('data-platform', 'android');
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  var pref = 'system';
  try { pref = localStorage.getItem('glovesky.appearance') || 'system'; } catch (e) { pref = 'system'; }
  function apply() {
    var mode = (pref === 'light' || pref === 'dark') ? pref : (mq.matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-appearance', mode);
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
  if (/[?&]glass=1\b/.test(window.location.search)) document.documentElement.classList.add('native-glass');
  if (mq.addEventListener) mq.addEventListener('change', apply);
  else if (mq.addListener) mq.addListener(apply);
})();
