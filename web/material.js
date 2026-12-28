/* Material You scheme for the Android shell.
   Takes a seed color (the phone's wallpaper accent on Android 12+, otherwise
   Glovesky's jade) and derives the Material 3 color roles with OKLCH tonal
   palettes, then sets them as --md-* custom properties on :root.
   The Mac app never sees this: everything is applied only when
   data-platform="android". */
(function (g) {
  'use strict';

  var FALLBACK_SEED = '#0E9F76';
  var hasDoc = typeof document !== 'undefined' && document.documentElement;
  var root = hasDoc ? document.documentElement : null;

  function platformActive() {
    return !!root && root.getAttribute('data-platform') === 'android';
  }

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function hexToRgb(hex) {
    var h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
  }

  function srgbToLinear(c) {
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function linearToSrgb(c) {
    c = clamp(c, 0, 1);
    return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  }

  function rgbToOklch(rgb) {
    var r = srgbToLinear(rgb[0]), gr = srgbToLinear(rgb[1]), b = srgbToLinear(rgb[2]);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * gr + 0.0514459929 * b);
    var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * gr + 0.1073969566 * b);
    var s = Math.cbrt(0.0883024619 * r + 0.2817188376 * gr + 0.6299787005 * b);
    var L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
    var a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
    var bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    var C = Math.sqrt(a * a + bb * bb);
    var h = Math.atan2(bb, a) * 180 / Math.PI;
    if (h < 0) h += 360;
    return { L: L, C: C, h: h };
  }

  function oklchToLinear(L, C, h) {
    var hr = h * Math.PI / 180;
    var a = C * Math.cos(hr), b = C * Math.sin(hr);
    var l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    var m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    var s_ = L - 0.0894841775 * a - 1.2914855480 * b;
    var l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    ];
  }

  function inGamut(rgb) {
    return rgb[0] >= -0.0005 && rgb[0] <= 1.0005 && rgb[1] >= -0.0005 && rgb[1] <= 1.0005 && rgb[2] >= -0.0005 && rgb[2] <= 1.0005;
  }

  // CIELAB-style tone (0..100) to an OKLCH lightness that lands near the
  // same relative luminance Material's HCT tones use.
  function toneLightness(tone) {
    var t = clamp(tone, 0, 100);
    var y = t > 8 ? Math.pow((t + 16) / 116, 3) : t / 903.3;
    return Math.cbrt(y);
  }

  function oklchToHex(L, C, h) {
    var rgb = oklchToLinear(L, C, h);
    if (!inGamut(rgb)) {
      var lo = 0, hi = C;
      for (var i = 0; i < 14; i++) {
        var mid = (lo + hi) / 2;
        if (inGamut(oklchToLinear(L, mid, h))) lo = mid; else hi = mid;
      }
      rgb = oklchToLinear(L, lo, h);
    }
    var out = '#';
    for (var j = 0; j < 3; j++) {
      var v = Math.round(linearToSrgb(rgb[j]) * 255);
      out += (v < 16 ? '0' : '') + v.toString(16);
    }
    return out;
  }

  function kebab(name) {
    return name.replace(/[A-Z]/g, function (c) { return '-' + c.toLowerCase(); });
  }

  function schemeFor(seedHex, dark) {
    var rgb = hexToRgb(seedHex) || hexToRgb(FALLBACK_SEED);
    var seed = rgbToOklch(rgb);
    var palettes = {
      p: { h: seed.h, C: clamp(seed.C * 0.72, 0.045, 0.095) },
      s: { h: seed.h, C: clamp(seed.C * 0.28, 0.02, 0.045) },
      t: { h: (seed.h + 60) % 360, C: clamp(seed.C * 0.75, 0.04, 0.095) },
      n: { h: seed.h, C: Math.min(seed.C * 0.06, 0.008) },
      nv: { h: seed.h, C: Math.min(seed.C * 0.12, 0.016) },
      e: { h: 27, C: 0.15 }
    };
    function c(pal, tone) {
      return oklchToHex(toneLightness(tone), palettes[pal].C, palettes[pal].h);
    }
    var roles;
    if (dark) {
      roles = {
        primary: c('p', 80), onPrimary: c('p', 20), primaryContainer: c('p', 30), onPrimaryContainer: c('p', 90),
        secondary: c('s', 80), onSecondary: c('s', 20), secondaryContainer: c('s', 30), onSecondaryContainer: c('s', 90),
        tertiary: c('t', 80), onTertiary: c('t', 20), tertiaryContainer: c('t', 30), onTertiaryContainer: c('t', 90),
        error: c('e', 80), onError: c('e', 20), errorContainer: c('e', 30), onErrorContainer: c('e', 90),
        background: c('n', 6), onBackground: c('n', 90),
        surface: c('n', 6), onSurface: c('n', 90),
        surfaceVariant: c('nv', 30), onSurfaceVariant: c('nv', 80),
        outline: c('nv', 60), outlineVariant: c('nv', 30),
        surfaceDim: c('n', 6), surfaceBright: c('n', 24),
        surfaceContainerLowest: c('n', 4), surfaceContainerLow: c('n', 10),
        surfaceContainer: c('n', 12), surfaceContainerHigh: c('n', 17), surfaceContainerHighest: c('n', 22),
        inverseSurface: c('n', 90), inverseOnSurface: c('n', 20), inversePrimary: c('p', 40)
      };
    } else {
      roles = {
        primary: c('p', 40), onPrimary: c('p', 100), primaryContainer: c('p', 90), onPrimaryContainer: c('p', 10),
        secondary: c('s', 40), onSecondary: c('s', 100), secondaryContainer: c('s', 90), onSecondaryContainer: c('s', 10),
        tertiary: c('t', 40), onTertiary: c('t', 100), tertiaryContainer: c('t', 90), onTertiaryContainer: c('t', 10),
        error: c('e', 40), onError: c('e', 100), errorContainer: c('e', 90), onErrorContainer: c('e', 10),
        background: c('n', 98), onBackground: c('n', 10),
        surface: c('n', 98), onSurface: c('n', 10),
        surfaceVariant: c('nv', 90), onSurfaceVariant: c('nv', 30),
        outline: c('nv', 50), outlineVariant: c('nv', 80),
        surfaceDim: c('n', 87), surfaceBright: c('n', 98),
        surfaceContainerLowest: c('n', 100), surfaceContainerLow: c('n', 96),
        surfaceContainer: c('n', 94), surfaceContainerHigh: c('n', 92), surfaceContainerHighest: c('n', 90),
        inverseSurface: c('n', 20), inverseOnSurface: c('n', 95), inversePrimary: c('p', 80)
      };
    }
    roles.scrim = '#000000';
    roles.surfaceTint = roles.primary;
    return roles;
  }

  function readSeed() {
    var seed = '';
    try {
      if (g.AndroidBridge && typeof g.AndroidBridge.materialSeed === 'function') seed = g.AndroidBridge.materialSeed() || '';
    } catch (e) { seed = ''; }
    return hexToRgb(seed) ? seed : FALLBACK_SEED;
  }

  function currentDark() {
    return !!root && root.getAttribute('data-appearance') === 'dark';
  }

  var lastIme = -1;
  function keepInputVisible() {
    var el = null;
    try { el = document.activeElement; } catch (e) { el = null; }
    if (!el || !el.tagName) return;
    var tag = el.tagName;
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') return;
    try { el.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch (e2) { /* ignore */ }
  }

  function setInsets(top, bottom, ime) {
    if (!root) return;
    var nextIme = Math.max(0, ime || 0);
    root.style.setProperty('--safe-top', Math.max(0, top || 0) + 'px');
    root.style.setProperty('--safe-bottom', Math.max(0, bottom || 0) + 'px');
    root.style.setProperty('--ime', nextIme + 'px');
    if (platformActive() && nextIme !== lastIme) {
      lastIme = nextIme;
      setTimeout(keepInputVisible, 60);
    }
  }

  function applyInsets() {
    if (!platformActive()) return;
    var top = 0, bottom = 0, ime = 0;
    try {
      if (g.AndroidBridge && typeof g.AndroidBridge.systemInsets === 'function') {
        var parts = String(g.AndroidBridge.systemInsets() || '0,0,0').split(',');
        top = parseInt(parts[0], 10) || 0;
        bottom = parseInt(parts[1], 10) || 0;
        ime = parseInt(parts[2], 10) || 0;
      }
    } catch (e) { /* ignore */ }
    setInsets(top, bottom, ime);
  }

  g.__gloveskyInsets = function (top, bottom, ime) {
    setInsets(parseInt(top, 10) || 0, parseInt(bottom, 10) || 0, parseInt(ime, 10) || 0);
  };

  function apply() {
    if (!platformActive()) return null;
    applyInsets();
    var dark = currentDark();
    var scheme = schemeFor(readSeed(), dark);
    for (var key in scheme) {
      if (Object.prototype.hasOwnProperty.call(scheme, key)) root.style.setProperty('--md-' + kebab(key), scheme[key]);
    }
    var chevron = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'><path d='M1 1.5l5 5 5-5' fill='none' stroke='" + scheme.onSurfaceVariant + "' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/></svg>";
    root.style.setProperty('--md-chevron', 'url("data:image/svg+xml,' + encodeURIComponent(chevron) + '")');
    try {
      var metas = document.querySelectorAll('meta[name="theme-color"]');
      for (var i = 0; i < metas.length; i++) metas[i].setAttribute('content', scheme.surface);
    } catch (e) { /* ignore */ }
    try {
      if (g.AndroidBridge && typeof g.AndroidBridge.setSystemBars === 'function') {
        g.AndroidBridge.setSystemBars(scheme.surface, dark);
      }
    } catch (e) { /* ignore */ }
    return scheme;
  }

  g.GloveskyMaterial = {
    sync: apply,
    fallbackSeed: FALLBACK_SEED,
    schemeFor: schemeFor
  };

  apply();
})(typeof window !== 'undefined' ? window : globalThis);
