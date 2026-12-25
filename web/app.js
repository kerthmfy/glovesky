/* Glovesky — app shell, views and forms.
   Data model, calculations and sync-merge live in core.js (GloveskyCore).
   Runs in three modes:
     server  — page served by the Mac app; records live in its data.json via /api/v1/ui-*
     android — inside the Android WebView; records + sync via window.AndroidBridge
     local   — plain browser fallback; localStorage */
(function () {
  'use strict';

  var C = window.GloveskyCore;
  if (!C) { document.body.textContent = 'Missing core.js'; return; }

  var STORE_KEY = 'drivvo.personal.doc.v1';
  var DEVICE_KEY = 'drivvo.personal.deviceId';

  // ---------- icons (24px line set) ----------

  var ICONS = {
    dash: '<path d="M4.5 16.5a8 8 0 1 1 15 0"/><path d="M12 14l3.2-4.4"/><circle cx="12" cy="14.4" r="1.2" fill="currentColor" stroke="none"/><path d="M4 20h16"/>',
    wrench: '<path d="M14.6 6.4a4.4 4.4 0 0 0-5.9 5.6L3.9 16.8a1.55 1.55 0 0 0 2.2 2.2l4.8-4.8a4.4 4.4 0 0 0 5.6-5.9l-2.7 2.7-1.9-1.9 2.7-2.7z"/>',
    receipt: '<path d="M6 3.5h12v17l-2.4-1.6-2.4 1.6-2.4-1.6-2.4 1.6-2.4-1.6V3.5z"/><path d="M9 8.5h6M9 12.5h6"/>',
    bell: '<path d="M6.2 16V11a5.8 5.8 0 1 1 11.6 0v5l1.6 2.1H4.6L6.2 16z"/><path d="M10 20.2a2.1 2.1 0 0 0 4 0"/>',
    chart: '<path d="M4 4v16h16"/><path d="M8 15.5v-4M12.4 15.5V8M16.8 15.5v-6.5"/>',
    car: '<path d="M5.2 15.8l1.5-4.6a2 2 0 0 1 1.9-1.4h6.8a2 2 0 0 1 1.9 1.4l1.5 4.6"/><rect x="3.5" y="15.4" width="17" height="3.6" rx="1.6"/><circle cx="7.6" cy="19" r="1.1" fill="currentColor" stroke="none"/><circle cx="16.4" cy="19" r="1.1" fill="currentColor" stroke="none"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    pencil: '<path d="M4.5 19.5l.9-3.6L16.2 5.1a1.4 1.4 0 0 1 2 0l.7.7a1.4 1.4 0 0 1 0 2L8.1 18.6l-3.6.9z"/><path d="M14.8 6.5l2.7 2.7"/>',
    trash: '<path d="M4.5 7h15"/><path d="M9.5 7V4.5h5V7"/><path d="M6.5 7l1 12.5h9l1-12.5"/><path d="M10 11v5.5M14 11v5.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    chevronRight: '<path d="M9 5l7 7-7 7"/>',
    sync: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5"/><path d="M20 4.2v4.3h-4.3"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5"/><path d="M4 19.8v-4.3h4.3"/>',
    download: '<path d="M12 4v11"/><path d="M7.5 11.5L12 16l4.5-4.5"/><path d="M4.5 20h15"/>',
    upload: '<path d="M12 16V5"/><path d="M7.5 9.5L12 5l4.5 4.5"/><path d="M4.5 20h15"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2.6"/><path d="M3.5 10h17M8 3.5V6.5M16 3.5V6.5"/>',
    pin: '<path d="M12 21s6.5-5.3 6.5-10.5a6.5 6.5 0 1 0-13 0C5.5 15.7 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.1"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    coins: '<circle cx="12" cy="12" r="8.5"/><path d="M14.6 9.3c-.5-.8-1.5-1.3-2.6-1.3-1.5 0-2.6.8-2.6 2s1.1 1.7 2.6 2 2.7.8 2.7 2.1-1.2 2.1-2.7 2.1c-1.1 0-2.1-.5-2.7-1.4"/><path d="M12 6v1.9M12 16.1V18"/>',
    shield: '<path d="M12 3.5l7 2.6v5.6c0 4.2-2.8 7.2-7 8.8-4.2-1.6-7-4.6-7-8.8V6.1l7-2.6z"/>',
    doc: '<path d="M7 3.5h7l4 4V20.5H7z"/><path d="M14 3.5v4h4"/><path d="M9.5 12h5M9.5 15.5h5"/>'
  };

  function icon(name, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  // ---------- state ----------

  var state = {
    mode: 'local',
    doc: C.normalizeDoc(null),
    prefs: { currency: C.DEFAULT_CURRENCY, selectedVehicleId: '' },
    meta: null,
    deviceId: 'web',
    view: 'dash',
    period: 'month',
    costsTab: 'costs',
    syncStatus: null,
    saveChain: Promise.resolve(),
    modal: null
  };

  var syncInFlight = false;
  var importMode = 'backup';

  // ---------- small helpers ----------

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function currencySymbol() { return C.currencySymbol(state.prefs.currency); }
  function money(n) { return C.money(n, currencySymbol()); }
  function today() { return C.todayISO(); }
  function vehicleList() { return C.vehicles(state.doc.records); }
  function unitOf(v) { return C.distanceUnit(v); }
  function findLive(id) {
    var rs = C.live(state.doc.records);
    for (var i = 0; i < rs.length; i++) if (rs[i].id === id) return rs[i];
    return null;
  }
  function currentVehicle() {
    var vs = vehicleList();
    if (!vs.length) return null;
    for (var i = 0; i < vs.length; i++) if (vs[i].id === state.prefs.selectedVehicleId) return vs[i];
    return vs[0];
  }
  function newestFirst(a, b) {
    return String(b.date || '').localeCompare(String(a.date || '')) || ((Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0));
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
  function timeAgo(ts) {
    if (!ts) return 'never';
    var diff = Date.now() - ts;
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return Math.floor(diff / 60000) + ' min ago';
    if (diff < 86400000) return Math.floor(diff / 3600000) + ' h ago';
    if (diff < 2 * 86400000) return 'yesterday';
    return C.fmtDate(C.todayISO(new Date(ts)));
  }
  function vehicleLine(v) {
    var parts = [];
    if (v.year) parts.push(String(v.year));
    if (v.make || v.model) parts.push([v.make, v.model].filter(Boolean).join(' '));
    if (v.plate) parts.push(v.plate);
    return parts.length ? parts.join(' · ') : (v.vehicleType || 'Vehicle');
  }
  function shortenPath(p) { return String(p || '').replace(/^\/Users\/[^/]+/, '~'); }

  var KIND_LOOK = {
    'Service': { cls: 'petrol', icon: 'wrench' },
    'Tires': { cls: 'petrol', icon: 'wrench' },
    'Inspection': { cls: 'petrol', icon: 'wrench' },
    'Insurance': { cls: 'copper', icon: 'shield' },
    'Registration': { cls: 'copper', icon: 'doc' },
    'Tax': { cls: 'copper', icon: 'receipt' },
    'Other': { cls: 'slate', icon: 'bell' }
  };
  function kindLook(kind) { return KIND_LOOK[kind] || KIND_LOOK['Other']; }

  function entryLook(r) {
    if (r.type === 'service') return { cls: 'petrol', icon: 'wrench' };
    if (r.type === 'income') return { cls: 'good', icon: 'coins' };
    var cat = r.category || 'Other';
    if (cat === 'Insurance') return { cls: 'copper', icon: 'shield' };
    if (cat === 'Registration' || cat === 'Tax') return { cls: 'copper', icon: 'doc' };
    if (cat === 'Fine') return { cls: 'brake', icon: 'receipt' };
    return { cls: 'copper', icon: 'receipt' };
  }
  function entryTitle(r) {
    if (r.type === 'service') return r.title ? r.title : C.serviceSummary(r);
    if (r.type === 'income') return r.source || 'Income';
    return r.category || 'Cost';
  }

  // ---------- persistence ----------

  function saveDocLocal() {
    state.doc.settings.currency = state.prefs.currency;
    state.doc.settings.selectedVehicleId = state.prefs.selectedVehicleId;
    if (state.mode === 'android' && window.AndroidBridge) {
      try { window.AndroidBridge.saveState(JSON.stringify(state.doc)); } catch (e) { /* ignore */ }
    } else if (state.mode === 'local') {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(state.doc)); } catch (e) { /* ignore */ }
    }
  }

  function persist() {
    if (state.mode === 'server') {
      var payload = { records: state.doc.records };
      state.saveChain = state.saveChain.then(function () {
        return fetch('/api/v1/ui-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }).then(function (r) { return r.json(); }).then(function (res) {
          if (res && res.ok && Array.isArray(res.records)) {
            var merged = C.mergeRecords(state.doc.records, res.records);
            if (JSON.stringify(merged) !== JSON.stringify(state.doc.records)) {
              state.doc.records = merged;
              render();
            }
          }
        }).catch(function () {
          toast('Could not save — is the Mac app still running?');
        });
      });
    } else {
      saveDocLocal();
    }
  }

  function savePrefs() {
    state.doc.settings.currency = state.prefs.currency;
    state.doc.settings.selectedVehicleId = state.prefs.selectedVehicleId;
    if (state.mode === 'server') {
      fetch('/api/v1/ui-prefs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prefs: { currency: state.prefs.currency, selectedVehicleId: state.prefs.selectedVehicleId } })
      }).catch(function () { /* non-fatal */ });
    } else {
      saveDocLocal();
    }
  }

  function putRecord(rec) {
    rec.updatedAt = C.nextTimestamp(state.doc.records);
    rec.origin = state.deviceId;
    state.doc.records = C.mergeRecords(state.doc.records, [rec]);
    persist();
  }

  function deleteRecord(rec) {
    var tomb = {
      id: rec.id, type: rec.type, vehicleId: rec.vehicleId,
      updatedAt: C.nextTimestamp(state.doc.records), origin: state.deviceId, deleted: true
    };
    state.doc.records = C.mergeRecords(state.doc.records, [tomb]);
    persist();
  }

  function deleteVehicleCascade(v) {
    var targets = [];
    state.doc.records.forEach(function (r) {
      if (r && !r.deleted && r.vehicleId === v.id) targets.push(r);
    });
    targets.push(v);
    var ts = C.nextTimestamp(state.doc.records);
    var tombs = targets.map(function (r, i) {
      return { id: r.id, type: r.type, vehicleId: r.vehicleId, updatedAt: ts + i, origin: state.deviceId, deleted: true };
    });
    state.doc.records = C.mergeRecords(state.doc.records, tombs);
    if (state.prefs.selectedVehicleId === v.id) {
      var rest = vehicleList();
      state.prefs.selectedVehicleId = rest.length ? rest[0].id : '';
      savePrefs();
    }
    persist();
  }

  // ---------- boot ----------

  function load() {
    if (window.AndroidBridge) {
      state.mode = 'android';
      var raw = '';
      try { raw = window.AndroidBridge.loadState(); } catch (e) { raw = ''; }
      state.doc = C.normalizeDoc(raw);
      var dev = 'android-device';
      try { dev = window.AndroidBridge.deviceId() || dev; } catch (e2) { /* ignore */ }
      state.deviceId = dev;
      state.prefs.currency = C.normalizeCurrency(state.doc.settings.currency);
      state.prefs.selectedVehicleId = state.doc.settings.selectedVehicleId || '';
      finishBoot();
      return;
    }
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      fetch('/api/v1/ui-state', { cache: 'no-store' }).then(function (r) {
        if (!r.ok) throw new Error('no server');
        return r.json();
      }).then(function (data) {
        if (!data || !data.ok || !data.meta) throw new Error('no server');
        state.mode = 'server';
        state.meta = data.meta;
        state.deviceId = data.meta.deviceId || 'mac-ui';
        state.doc = C.normalizeDoc({ records: data.records || [], settings: {} });
        var prefs = data.prefs || {};
        state.prefs.currency = C.normalizeCurrency(prefs.currency);
        state.prefs.selectedVehicleId = typeof prefs.selectedVehicleId === 'string' ? prefs.selectedVehicleId : '';
        finishBoot();
      }).catch(function () {
        bootLocal();
      });
      return;
    }
    bootLocal();
  }

  function bootLocal() {
    state.mode = 'local';
    var raw = null;
    try { raw = localStorage.getItem(STORE_KEY); } catch (e) { raw = null; }
    state.doc = C.normalizeDoc(raw);
    var dev = null;
    try { dev = localStorage.getItem(DEVICE_KEY); } catch (e2) { dev = null; }
    if (!dev) {
      dev = 'web-' + C.uid();
      try { localStorage.setItem(DEVICE_KEY, dev); } catch (e3) { /* ignore */ }
    }
    state.deviceId = dev;
    state.prefs.currency = C.normalizeCurrency(state.doc.settings.currency);
    state.prefs.selectedVehicleId = state.doc.settings.selectedVehicleId || '';
    finishBoot();
  }

  function fillDatalists() {
    var dl = $('serviceTypeList');
    if (!dl) return;
    dl.innerHTML = C.SERVICE_TYPES.map(function (t) { return '<option value="' + esc(t) + '"></option>'; }).join('');
  }

  function finishBoot() {
    fillDatalists();
    render();
    if (state.mode === 'android') androidAutoSync();
  }

  // ---------- shell rendering ----------

  function navList(v) {
    var recs = state.doc.records;
    var attention = 0;
    if (v) {
      var curOdo = C.latestOdometer(recs, v);
      C.activeReminders(recs, v.id).forEach(function (r) {
        var st = C.reminderStatus(r, v, curOdo, today());
        if (st.state === 'overdue' || st.state === 'soon') attention++;
      });
    }
    return [
      { id: 'dash', label: 'Dashboard', icon: 'dash' },
      { id: 'services', label: 'Services', icon: 'wrench' },
      { id: 'costs', label: 'Costs', icon: 'receipt' },
      { id: 'reminders', label: 'Reminders', icon: 'bell', badge: attention },
      { id: 'reports', label: 'Reports', icon: 'chart' },
      { id: 'garage', label: 'Garage', icon: 'car' }
    ];
  }

  function vehicleSelectHtml(v, idAttr, withLabel) {
    var vs = vehicleList();
    var opts = vs.map(function (x) {
      var odo = C.latestOdometer(state.doc.records, x);
      return '<option value="' + esc(x.id) + '"' + (x.id === v.id ? ' selected' : '') + '>' +
        esc(x.name) + ' · ' + C.group(odo, 0) + ' ' + C.distanceUnit(x) + '</option>';
    }).join('');
    return (withLabel ? '<label for="' + idAttr + '">Vehicle</label>' : '') +
      '<div class="vehicle-select-wrap">' + icon('car') +
      '<select id="' + idAttr + '" class="vehicle-select" data-change="vehicle" aria-label="Vehicle">' + opts + '</select></div>';
  }

  function renderSidebar(v) {
    var el = $('sidebar');
    if (!el) return;
    var foot = state.mode === 'server'
      ? '<b>On this Mac</b> · your data stays here; phones sync over the local network.'
      : state.mode === 'android'
        ? '<b>On this phone</b> · syncs with your Mac over Wi-Fi. Nothing in the cloud.'
        : '<b>In this browser</b> · no account, no subscription.';
    el.innerHTML =
      '<div class="brand"><div class="brand-mark">' + icon('dash') + '</div><div><div class="brand-name">Glovesky</div><div class="brand-sub">service book &amp; costs</div></div></div>' +
      (v ? '<div class="vehicle-switch">' + vehicleSelectHtml(v, 'vehicleSelectDesktop', true) + '</div>' : '') +
      '<div class="sidebar-foot">' + foot + '</div>';
  }

  function renderMobileTop(v) {
    var el = $('mobileTop');
    if (!el) return;
    var brand = '<div class="brand"><div class="brand-mark">' + icon('dash') + '</div><div><div class="brand-name">Glovesky</div></div></div>';
    if (!v) { el.innerHTML = brand; return; }
    el.innerHTML = brand +
      '<div class="vehicle-switch">' + vehicleSelectHtml(v, 'vehicleSelectMobile', false) + '</div>' +
      '<button class="icon-btn' + (state.view === 'garage' ? ' active' : '') + '" data-act="nav" data-view="garage" aria-label="Garage"' + (state.view === 'garage' ? ' aria-current="page"' : '') + '>' + icon('car') + '</button>';
  }

  function renderTabbar(v) {
    var el = $('tabbar');
    if (!el) return;
    if (!v) { el.innerHTML = ''; el.style.display = 'none'; return; }
    el.style.display = '';
    var items = navList(v).filter(function (it) { return it.id !== 'garage'; });
    el.innerHTML = items.map(function (it) {
      var label = it.id === 'dash' ? 'Home' : it.id === 'reports' ? 'Reports' : it.label;
      return '<button class="tab-item' + (state.view === it.id ? ' active' : '') + '" data-act="nav" data-view="' + it.id + '"' + (state.view === it.id ? ' aria-current="page"' : '') + '>' +
        (it.badge ? '<span class="nav-count">' + it.badge + '</span>' : '') +
        icon(it.icon) + '<span>' + label + '</span></button>';
    }).join('');
  }

  function viewSegHtml(v) {
    if (!v) return '';
    return '<div class="view-seg" role="group" aria-label="Sections">' + navList(v).map(function (it) {
      return '<button class="view-seg-item' + (state.view === it.id ? ' active' : '') + '" data-act="nav" data-view="' + it.id + '"' + (state.view === it.id ? ' aria-current="page"' : '') + '>' + it.label + (it.badge ? '<span class="view-seg-count">' + it.badge + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }

  function render() {
    var v = currentVehicle();
    renderSidebar(v);
    renderMobileTop(v);
    renderTabbar(v);
    var main = $('main');
    if (!main) return;
    if (!v) {
      main.innerHTML = renderOnboarding();
      return;
    }
    var view = state.view;
    var html;
    if (view === 'services') html = renderServices(v);
    else if (view === 'costs') html = renderCosts(v);
    else if (view === 'reminders') html = renderReminders(v);
    else if (view === 'reports') html = renderReports(v);
    else if (view === 'garage') html = renderGarage(v);
    else html = renderDashboard(v);
    main.innerHTML = html;
    var head = main.querySelector('.page-head');
    if (head) head.insertAdjacentHTML('afterend', viewSegHtml(v));
    updateSyncStatusDom();
  }

  function addButton(type, label) {
    return '<button class="btn btn-primary" data-act="add" data-type="' + type + '">' + icon('plus') + '<span>' + esc(label) + '</span></button>';
  }

  function emptyCard(iconName, title, text, btnLabel, btnType) {
    return '<div class="card"><div class="empty">' +
      '<div class="empty-ic">' + icon(iconName) + '</div>' +
      '<h3>' + esc(title) + '</h3>' +
      '<p>' + esc(text) + '</p>' +
      (btnLabel ? '<button class="btn btn-primary" data-act="add" data-type="' + btnType + '">' + icon('plus') + '<span>' + esc(btnLabel) + '</span></button>' : '') +
    '</div></div>';
  }

  // ---------- onboarding ----------

  function renderOnboarding() {
    return '<div class="onboard">' +
      '<div class="onboard-rule"></div>' +
      '<h1>The service book your car deserves.</h1>' +
      '<p class="onboard-lead">Log what gets done, get reminded before insurance, registration and service fall due, and see what the vehicle really costs — per day and per kilometre. No account, no ads, no subscription.</p>' +
      '<div class="onboard-actions">' +
        '<button class="btn btn-primary" data-act="add" data-type="vehicle">' + icon('plus') + 'Add your vehicle</button>' +
        '<button class="btn btn-ghost" data-act="import">' + icon('upload') + 'Import a backup</button>' +
      '</div>' +
      '<ul class="onboard-points">' +
        '<li><span class="row-ic petrol">' + icon('wrench') + '</span><div><b>Service history</b><span>Oil changes, tires, brakes — each with date, odometer, shop and cost, kept for as long as you own the vehicle.</span></div></li>' +
        '<li><span class="row-ic copper">' + icon('bell') + '</span><div><b>Reminders that know your mileage</b><span>Tax, insurance, registration and service, by date or odometer, with a heads-up before they are due.</span></div></li>' +
        '<li><span class="row-ic slate">' + icon('chart') + '</span><div><b>Reports without spreadsheets</b><span>Cost, income and balance for any period — per day and per km, with a month-by-month chart.</span></div></li>' +
      '</ul>' +
    '</div>';
  }

  // ---------- dashboard ----------

  function odoSourceText(v, curOdo) {
    var best = null;
    C.entriesOfVehicle(state.doc.records, v.id).forEach(function (r) {
      if (Number(r.odometer) === curOdo && (!best || String(r.date) > String(best.date))) best = r;
    });
    if (best) return 'Last reading on ' + C.fmtDate(best.date);
    return 'From the initial reading';
  }

  function linePos(x, start, span) {
    return 2 + Math.max(0, Math.min(1, (Number(x) - start) / span)) * 96;
  }

  // The Service Line: the odometer as a route — past services are stops already
  // passed, odometer reminders are the next stops ahead of "now".
  function serviceLineHtml(v, recs, curOdo, tracked, extraHtml) {
    var u = unitOf(v);
    var start = C.startingOdometer(recs, v);
    var dues = C.activeReminders(recs, v.id).filter(function (r) { return Number(r.dueOdometer) > 0; }).slice().sort(function (a, b) {
      return Number(a.dueOdometer) - Number(b.dueOdometer);
    });
    var end = curOdo;
    dues.forEach(function (r) { if (Number(r.dueOdometer) > end) end = Number(r.dueOdometer); });
    var span = Math.max(1, end - start);
    function pos(x) { return linePos(x, start, span); }

    var services = C.entriesOfType(recs, v.id, 'service').filter(function (r) { return Number(r.odometer) > 0; }).sort(function (a, b) {
      return Number(a.odometer) - Number(b.odometer);
    });
    if (services.length > 24) services = services.slice(services.length - 24);

    var stops = services.map(function (r) {
      var label = entryTitle(r) + ' · ' + C.group(Number(r.odometer), 0) + ' ' + u;
      return '<button class="stop stop-past" style="left:' + pos(r.odometer).toFixed(1) + '%" data-act="edit" data-type="service" data-id="' + esc(r.id) + '" aria-label="' + esc(label) + '" title="' + esc(label) + '"></button>';
    }).join('');

    var firstDue = dues.length ? dues[0] : null;
    var dueStops = dues.slice(0, 6).map(function (r) {
      var st = C.reminderStatus(r, v, curOdo, today());
      var label = (r.title || r.kind || 'Reminder') + ' · ' + C.group(Number(r.dueOdometer), 0) + ' ' + u;
      return '<button class="stop stop-due' + (st.state === 'overdue' ? ' is-overdue' : '') + '" style="left:' + pos(r.dueOdometer).toFixed(1) + '%" data-act="edit" data-type="reminder" data-id="' + esc(r.id) + '" aria-label="' + esc(label + ' — ' + st.reasons.join(' · ')) + '" title="' + esc(label) + '"></button>';
    }).join('');

    var nextLabel = '';
    if (firstDue) {
      var labelPos = Math.min(88, Math.max(12, pos(firstDue.dueOdometer)));
      nextLabel = '<span class="stop-label" style="left:' + labelPos.toFixed(1) + '%">' + esc(firstDue.title || firstDue.kind || 'Reminder') + ' · ' + C.group(Number(firstDue.dueOdometer), 0) + ' ' + u + '</span>';
    }

    var nowPos = pos(curOdo).toFixed(1);
    var lastSvc = services.length ? services[services.length - 1] : null;
    var lineSummary = 'Odometer route from ' + C.group(start, 0) + ' to ' + C.group(end, 0) + ' ' + u + '. Now ' + C.group(curOdo, 0) + ' ' + u + '.' +
      (lastSvc ? ' Last service ' + entryTitle(lastSvc) + ' at ' + C.group(Number(lastSvc.odometer), 0) + ' ' + u + '.' : '') +
      (firstDue ? ' Next due ' + (firstDue.title || firstDue.kind || 'Reminder') + ' at ' + C.group(Number(firstDue.dueOdometer), 0) + ' ' + u + '.' : '');

    var nextDueHtml = '';
    if (firstDue) {
      var nst = C.reminderStatus(firstDue, v, curOdo, today());
      nextDueHtml = '<span>Next <b>' + esc(firstDue.title || firstDue.kind || 'Reminder') + '</b> at ' + C.group(Number(firstDue.dueOdometer), 0) + ' ' + u + ' · ' + esc(nst.reasons.join(' · ')) + '</span>';
    }

    return '<section class="line-panel" aria-label="Current odometer ' + C.group(curOdo, 0) + ' ' + u + '">' +
      '<div class="line-top">' +
        '<div><div class="line-label">Current odometer</div>' +
        '<div class="line-value"><span class="num">' + C.group(curOdo, 0) + '</span><span class="line-unit">' + u + '</span></div></div>' +
        '<div class="line-vehicle">' + esc(vehicleLine(v)) + '</div>' +
      '</div>' +
      '<div class="line-track" role="group" aria-label="' + esc(lineSummary) + '">' +
        '<span class="line-base"></span>' +
        '<span class="line-past" style="width:' + nowPos + '%"></span>' +
        '<span class="line-future" style="left:' + nowPos + '%"></span>' +
        stops + dueStops + nextLabel +
        '<span class="stop stop-now" style="left:' + nowPos + '%" aria-hidden="true"></span>' +
      '</div>' +
      '<div class="line-foot"><span>Tracked <b>' + C.group(tracked, 0) + ' ' + u + '</b></span><span>' + esc(odoSourceText(v, curOdo)) + '</span>' + nextDueHtml + '</div>' +
      (extraHtml || '') +
    '</section>';
  }

  function statCellHtml(label, value, foot, cls) {
    return '<div class="stat"><div class="stat-label">' + esc(label) + '</div><div class="stat-value' + (cls ? ' ' + cls : '') + '">' + value + '</div><div class="stat-foot">' + esc(foot) + '</div></div>';
  }

  function checkItemHtml(rem, status, v) {
    var due = [];
    if (rem.dueDate) due.push(C.fmtDate(rem.dueDate));
    if (rem.dueOdometer) due.push(C.group(Number(rem.dueOdometer), 0) + ' ' + C.distanceUnit(v));
    var meta = (due.length ? due.join(' · ') + ' · ' : '') + status.reasons.join(' · ');
    var cls = status.state === 'overdue' ? ' overdue' : status.state === 'soon' ? ' soon' : '';
    return '<div class="check-item s-' + status.state + '">' +
      '<span class="check-dot"></span>' +
      '<button class="check-main" data-act="edit" data-type="reminder" data-id="' + esc(rem.id) + '">' +
        '<span class="check-title">' + esc(rem.title || rem.kind || 'Reminder') + '</span>' +
        '<span class="check-meta' + cls + '">' + esc(meta) + '</span>' +
      '</button>' +
      (rem.active !== false ? '<button class="check-btn" data-act="done" data-id="' + esc(rem.id) + '" aria-label="Mark done" title="Mark done">' + icon('check') + '</button>' : '') +
    '</div>';
  }

  function chartPeekHtml(v, recs, t) {
    var months = C.monthTotals(recs, v.id, 6, t);
    var max = 1, total = 0;
    months.forEach(function (m) { if (m.cost > max) max = m.cost; total += m.cost; });
    var cols = months.map(function (m) {
      var h = m.cost > 0 ? Math.max(6, Math.round(m.cost / max * 100)) : 0;
      var segs = '';
      if (m.cost > 0) {
        if (m.services > 0) segs += '<i class="peek-s" style="flex-grow:' + m.services + '"></i>';
        if (m.expenses > 0) segs += '<i class="peek-e" style="flex-grow:' + m.expenses + '"></i>';
        if (!segs) segs = '<i class="peek-s" style="flex-grow:1"></i>';
      }
      return '<div class="peek-col" title="' + esc(m.label + ' ' + m.year + ' — ' + money(m.cost)) + '">' +
        '<span class="peek-plot">' + (h ? '<span class="peek-bar" style="height:' + h + '%">' + segs + '</span>' : '<span class="peek-bar zero"></span>') + '</span>' +
        '<span class="peek-label">' + esc(m.label) + '</span></div>';
    }).join('');
    return '<div class="card bento-card bento-peek">' +
      '<div class="card-head"><h2>Cost, 6 months</h2><span class="spacer"></span><button class="link-btn" data-act="nav" data-view="reports">Reports</button></div>' +
      '<div class="peek-body"><div class="peek-cols" role="img" aria-label="Monthly cost for the last six months">' + cols + '</div>' +
      '<p class="peek-foot">Six-month total <b>' + money(total) + '</b></p></div>' +
    '</div>';
  }

  function entryRowHtml(r, v, chevron) {
    var look = entryLook(r);
    var u = unitOf(v);
    var parts = [];
    var title;
    if (r.type === 'service') {
      title = entryTitle(r);
      var sum = C.serviceSummary(r);
      if (sum && sum !== title) parts.push(sum);
      if (r.date) parts.push(C.fmtDate(r.date));
      if (Number(r.odometer) > 0) parts.push(C.group(Number(r.odometer), 0) + ' ' + u);
      if (r.place) parts.push(r.place);
    } else {
      title = entryTitle(r);
      if (r.date) parts.push(C.fmtDate(r.date));
      if (Number(r.odometer) > 0) parts.push(C.group(Number(r.odometer), 0) + ' ' + u);
      if (r.notes) parts.push(r.notes);
    }
    var isIncome = r.type === 'income';
    var amt = C.recordAmount(r);
    return '<button class="row" data-act="edit" data-type="' + r.type + '" data-id="' + esc(r.id) + '">' +
      '<span class="row-ic ' + look.cls + '">' + icon(look.icon) + '</span>' +
      '<span class="row-main"><span class="row-title">' + esc(title) + '</span><span class="row-meta">' + esc(parts.join(' · ')) + '</span></span>' +
      '<span class="row-right"><span class="row-amount' + (isIncome ? ' good' : '') + '">' + (isIncome ? '+' : '') + money(amt) + '</span>' +
      (chevron ? '<span class="row-chevron">' + icon('chevronRight', 'ic-sm') + '</span>' : '') + '</span>' +
    '</button>';
  }

  function reminderCardHtml(rem, status, v, withDone) {
    var look = kindLook(rem.kind);
    var dueParts = [];
    if (rem.dueDate) dueParts.push(C.fmtDate(rem.dueDate));
    if (rem.dueOdometer) dueParts.push(C.group(Number(rem.dueOdometer), 0) + ' ' + C.distanceUnit(v));
    var leftCls = status.state === 'overdue' ? 'overdue' : status.state === 'soon' ? 'soon' : 'ok';
    var leftText = status.reasons.join(' · ');
    if (rem.active === false) {
      leftText = rem.lastDoneAt ? 'Completed ' + C.fmtDate(rem.lastDoneAt) : 'Archived';
    }
    var pillCls = status.state === 'done' ? 'ok' : status.state;
    return '<div class="rem s-' + status.state + '">' +
      '<button class="rem-open" data-act="edit" data-type="reminder" data-id="' + esc(rem.id) + '">' +
        '<span class="row-ic ' + look.cls + '">' + icon(look.icon) + '</span>' +
        '<span class="rem-main">' +
          '<span class="rem-title">' + esc(rem.title || rem.kind || 'Reminder') + '</span>' +
          '<span class="rem-due">' + (dueParts.length ? esc(dueParts.join(' · ')) : 'No date or odometer set') + '</span>' +
          '<span class="rem-left ' + leftCls + '">' + icon('clock', 'ic-sm') + '<span>' + esc(leftText) + '</span></span>' +
        '</span>' +
      '</button>' +
      '<div class="rem-actions">' +
        (withDone && rem.active !== false ? '<button class="btn-done" data-act="done" data-id="' + esc(rem.id) + '" aria-label="Mark done" title="Mark done">' + icon('check') + '<span>Done</span></button>' : '') +
        '<span class="pill ' + pillCls + '">' + (rem.active === false ? 'Done' : status.label) + '</span>' +
      '</div>' +
    '</div>';
  }

  function renderDashboard(v) {
    var recs = state.doc.records;
    var u = unitOf(v);
    var t = today();
    var curOdo = C.latestOdometer(recs, v);
    var startOdo = C.startingOdometer(recs, v);
    var tracked = Math.max(0, curOdo - startOdo);
    var monthB = C.periodBounds('month', t);
    var mTot = C.totals(recs, v.id, monthB.from, monthB.to);
    var allTot = C.totals(recs, v.id);
    var costPer = tracked > 0 ? allTot.cost / tracked : null;

    var stats = '<div class="line-stats">' +
      statCellHtml('Spent this month', money(mTot.cost), 'Services ' + money(mTot.services) + ' · Other ' + money(mTot.expenses), 'cost') +
      statCellHtml('Income this month', money(mTot.income), 'Balance ' + money(mTot.balance), 'income') +
      statCellHtml('Cost per ' + u, costPer == null ? '—' : money(costPer), 'All time · ' + C.group(tracked, 0) + ' ' + u + ' tracked', '') +
      statCellHtml('Distance tracked', C.group(tracked, 0) + ' ' + u, 'Since ' + C.group(startOdo, 0) + ' ' + u, '') +
    '</div>';

    var sorted = C.sortReminders(recs, v, t);
    var due = sorted.filter(function (x) { return x.status.state === 'overdue' || x.status.state === 'soon'; }).slice(0, 4);
    var dueList = due.length ? due : sorted.slice(0, 1);
    var dueHtml;
    if (dueList.length) {
      dueHtml = '<div class="check-list">' + dueList.map(function (x) { return checkItemHtml(x.reminder, x.status, v); }).join('') + '</div>';
    } else {
      dueHtml = '<div class="card-pad"><p class="footnote">No reminders yet. Set one for your next oil change or insurance renewal — by date, by odometer, or both. <button class="link-btn" data-act="add" data-type="reminder">Add a reminder</button></p></div>';
    }

    var recent = C.timeline(recs, v.id).slice(0, 5);
    var recentHtml = recent.length
      ? '<div class="rows">' + recent.map(function (r) { return entryRowHtml(r, v, true); }).join('') + '</div>'
      : '<div class="empty"><div class="empty-ic">' + icon('wrench') + '</div><h3>Nothing logged yet</h3><p>Start with the last service you had done — date, odometer, shop and what it cost.</p><button class="btn btn-primary" data-act="add" data-type="service">' + icon('plus') + '<span>Log a service</span></button></div>';

    return '<div class="page-head"><div><h1>Dashboard</h1><p class="page-sub">The month at a glance, and what needs attention.</p></div>' +
      '<div class="page-actions"><button class="btn btn-primary" data-act="add-menu">' + icon('plus') + '<span>Add</span></button></div></div>' +
      '<div class="bento">' +
        serviceLineHtml(v, recs, curOdo, tracked, stats) +
        '<div class="card bento-card bento-due"><div class="card-head"><h2>Needs attention</h2><span class="spacer"></span><button class="link-btn" data-act="nav" data-view="reminders">All reminders</button></div>' + dueHtml + '</div>' +
        '<div class="card bento-card bento-recent"><div class="card-head"><h2>Recent</h2><span class="spacer"></span><button class="link-btn" data-act="nav" data-view="services">All services</button></div>' + recentHtml + '</div>' +
        chartPeekHtml(v, recs, t) +
      '</div>';
  }

  // ---------- services ----------

  function renderServices(v) {
    var recs = state.doc.records;
    var list = C.entriesOfType(recs, v.id, 'service').sort(newestFirst);
    var total = 0;
    list.forEach(function (r) { total += C.serviceTotal(r); });
    var head = '<div class="page-head"><div><h1>Services</h1><p class="page-sub">Oil changes, tires, brakes and every visit — date, odometer, place and cost, kept as your service history.</p></div>' +
      '<div class="page-actions">' + addButton('service', 'Add service') + '</div></div>';
    if (!list.length) {
      return head + emptyCard('wrench', 'No services logged yet', 'Start with the last service you had done — the date, odometer and shop. It becomes your service history for as long as you own the vehicle.', 'Log a service', 'service');
    }
    return head +
      '<p class="summary-line"><b>' + plural(list.length, 'service') + '</b> · <b>' + money(total) + '</b> total</p>' +
      '<div class="card"><div class="rows">' + list.map(function (r) { return entryRowHtml(r, v, true); }).join('') + '</div></div>';
  }

  // ---------- costs & income ----------

  function renderCosts(v) {
    var recs = state.doc.records;
    var tab = state.costsTab === 'income' ? 'income' : 'costs';
    var type = tab === 'income' ? 'income' : 'expense';
    var list = C.entriesOfType(recs, v.id, type).sort(newestFirst);
    var t = today();
    var monthB = C.periodBounds('month', t);
    var yearB = C.periodBounds('year', t);
    var mTot = C.totals(recs, v.id, monthB.from, monthB.to);
    var yTot = C.totals(recs, v.id, yearB.from, yearB.to);
    var monthVal = tab === 'income' ? mTot.income : mTot.expenses;
    var yearVal = tab === 'income' ? yTot.income : yTot.expenses;
    var costCount = C.entriesOfType(recs, v.id, 'expense').length;
    var incomeCount = C.entriesOfType(recs, v.id, 'income').length;

    var seg = '<div class="seg" role="group" aria-label="Costs or income">' +
      '<button class="' + (tab === 'costs' ? 'active' : '') + '" data-act="costs-tab" data-tab="costs" aria-pressed="' + (tab === 'costs') + '">Costs <span class="count">' + costCount + '</span></button>' +
      '<button class="' + (tab === 'income' ? 'active' : '') + '" data-act="costs-tab" data-tab="income" aria-pressed="' + (tab === 'income') + '">Income <span class="count">' + incomeCount + '</span></button>' +
    '</div>';

    var head = '<div class="page-head"><div><h1>Costs</h1><p class="page-sub">What was not a service visit — insurance, registration, fuel, tolls — plus any income you want to set against the vehicle.</p></div>' +
      '<div class="page-actions">' + addButton(type, tab === 'income' ? 'Add income' : 'Add cost') + '</div></div>';

    var summary = '<p class="summary-line">This month <b>' + money(monthVal) + '</b> · This year <b>' + money(yearVal) + '</b></p>';

    var emptyText = tab === 'income'
      ? 'Track rideshare or delivery earnings, reimbursements, anything that offsets the car. They feed the balance and income charts in Reports.'
      : 'Insurance, registration, tax, fuel, tolls, parking, fines — log them here so Reports shows the true cost.';
    var emptyBtn = tab === 'income' ? 'Add income' : 'Add cost';
    var body = list.length
      ? '<div class="card"><div class="rows">' + list.map(function (r) { return entryRowHtml(r, v, true); }).join('') + '</div></div>'
      : emptyCard('receipt', tab === 'income' ? 'No income logged yet' : 'No costs logged yet', emptyText, emptyBtn, type);

    return head + seg + '<div class="mt-12">' + summary + body + '</div>';
  }

  // ---------- reminders view ----------

  function renderReminders(v) {
    var recs = state.doc.records;
    var t = today();
    var sorted = C.sortReminders(recs, v, t);
    var archived = C.ofType(recs, 'reminder', v.id).filter(function (r) { return r.active === false; });
    archived.sort(function (a, b) {
      return String(b.lastDoneAt || b.date || '').localeCompare(String(a.lastDoneAt || a.date || ''));
    });

    var head = '<div class="page-head"><div><h1>Reminders</h1><p class="page-sub">Tax, insurance, registration and service — by date, by odometer, or both. Mark one done and a repeating reminder rolls on to the next.</p></div>' +
      '<div class="page-actions">' + addButton('reminder', 'Add reminder') + '</div></div>';

    var activeHtml = sorted.length
      ? '<div class="rem-list">' + sorted.map(function (x) { return reminderCardHtml(x.reminder, x.status, v, true); }).join('') + '</div>'
      : emptyCard('bell', 'No reminders yet', 'Set one for the next oil change or your insurance renewal. Trigger it by date, by odometer reading, or both.', 'Add reminder', 'reminder');

    var archivedHtml = '';
    if (archived.length) {
      archivedHtml = '<details class="archived"><summary>Completed &amp; archived (' + archived.length + ')</summary><div class="rem-list">' +
        archived.map(function (r) {
          return reminderCardHtml(r, C.reminderStatus(r, v, C.latestOdometer(recs, v), t), v, false);
        }).join('') + '</div></details>';
    }

    var note = state.mode === 'server'
      ? '<p class="footnote mt-12">Date reminders raise a notification 7 days before and on the due day. Odometer reminders appear here as you log readings.</p>'
      : '';

    return head + activeHtml + archivedHtml + note;
  }

  // ---------- reports view ----------

  function renderReports(v) {
    var recs = state.doc.records;
    var t = today();
    var u = unitOf(v);
    var preset = state.period;
    var presets = [['month', 'This month'], ['quarter', '3 months'], ['year', 'This year'], ['all', 'All time']];
    var earliest = C.earliestEntryDate(recs, v.id);
    var b = C.periodBounds(preset, t, earliest);
    var inPeriod = C.entriesOfVehicle(recs, v.id).filter(function (r) { return r.date >= b.from && r.date <= b.to; });
    var T = C.totals(recs, v.id, b.from, b.to);
    var dist = C.distanceInPeriod(recs, v, b.from, b.to);

    function perDay(n) { return n / b.days; }
    function perDist(n) { return dist > 0 ? n / dist : null; }
    function perDistText(n) { var x = perDist(n); return x == null ? '—' : money(x); }

    var chips = '<div class="chips" role="group" aria-label="Report period">' + presets.map(function (p) {
      return '<button class="chip' + (preset === p[0] ? ' active' : '') + '" data-act="period" data-preset="' + p[0] + '" aria-pressed="' + (preset === p[0]) + '">' + p[1] + '</button>';
    }).join('') + '</div>';
    var note = '<span class="report-period-note">' + plural(inPeriod.length, 'entry', 'entries') + ' · ' + C.fmtDate(b.from) + ' – ' + C.fmtDate(b.to) + '</span>';

    function rcCard(cls, iconName, name, totalText, totalCls, feet) {
      return '<div class="rc">' +
        '<div class="rc-head"><span class="rc-dot ' + cls + '">' + icon(iconName) + '</span><span class="rc-name">' + name + '</span></div>' +
        '<div class="rc-total-label">Total</div>' +
        '<div class="rc-total ' + (totalCls || '') + '">' + totalText + '</div>' +
        '<div class="rc-foot">' + feet.map(function (f) {
          return '<div><div class="k">' + f[0] + '</div><div class="v">' + f[1] + '</div></div>';
        }).join('') + '</div>' +
      '</div>';
    }

    var cards = '<div class="report-cards">' +
      rcCard('petrol', 'dash', 'Balance', money(T.balance), T.balance < 0 ? 'brake' : '', [
        ['By day', money(perDay(T.balance))], ['By ' + u, perDistText(T.balance)]
      ]) +
      rcCard('slate', 'car', 'Distance', C.group(dist, 0) + ' ' + u, '', [
        ['Daily average', C.group(dist / b.days, 0) + ' ' + u]
      ]) +
      rcCard('brake', 'receipt', 'Cost', money(T.cost), 'brake', [
        ['By day', money(perDay(T.cost))], ['By ' + u, perDistText(T.cost)]
      ]) +
      rcCard('good', 'coins', 'Income', money(T.income), 'good', [
        ['By day', money(perDay(T.income))], ['By ' + u, perDistText(T.income)]
      ]) +
    '</div>';

    // month-by-month chart for the last 12 months
    var months = C.monthTotals(recs, v.id, 12, t);
    var maxVal = 1;
    months.forEach(function (m) {
      if (m.cost > maxVal) maxVal = m.cost;
      if (m.income > maxVal) maxVal = m.income;
    });
    function compact(n) {
      if (n >= 1000000) return (n / 1000000).toFixed(n >= 10000000 ? 0 : 1) + 'M';
      if (n >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k';
      return String(Math.round(n));
    }
    var grid = '';
    [1, 0.75, 0.5, 0.25, 0].forEach(function (f) {
      grid += '<div class="gl" style="top:' + ((1 - f) * 100).toFixed(1) + '%"><span>' + compact(maxVal * f) + '</span></div>';
    });
    var cols = months.map(function (m, i) {
      var costPct = m.cost > 0 ? Math.max(2.5, m.cost / maxVal * 100) : 0;
      var incPct = m.income > 0 ? Math.max(2.5, m.income / maxVal * 100) : 0;
      var costBar;
      if (m.cost > 0) {
        var segs = '';
        if (m.services > 0) segs += '<i class="seg-s" style="flex-grow:' + m.services + '"></i>';
        if (m.expenses > 0) segs += '<i class="seg-e" style="flex-grow:' + m.expenses + '"></i>';
        if (!segs) segs = '<i class="seg-s" style="flex-grow:1"></i>';
        costBar = '<div class="bar cost" style="height:' + costPct.toFixed(1) + '%">' + segs + '</div>';
      } else {
        costBar = '<div class="bar zero"></div>';
      }
      var incBar = m.income > 0 ? '<div class="bar income" style="height:' + incPct.toFixed(1) + '%"></div>' : '';
      var title = C.monthKeyLabel(m.key) + ' — cost ' + money(m.cost) + ', income ' + money(m.income);
      var showLabel = (i % 2 === 0) || i === months.length - 1;
      var label = m.key.slice(5) === '01' ? m.label + ' ' + String(m.year).slice(2) : m.label;
      return '<div class="col" title="' + esc(title) + '"><div class="col-bars">' + costBar + incBar + '</div>' +
        '<div class="col-label">' + (showLabel ? esc(label) : '') + '</div></div>';
    }).join('');

    var chart = '<div class="card chart-card">' +
      '<div class="chart-title-row"><span class="chart-title">Cost and income, month by month</span>' +
        '<span class="chart-legend">' +
          '<span><i class="lg-dot services"></i>Services</span>' +
          '<span><i class="lg-dot expenses"></i>Other costs</span>' +
          '<span><i class="lg-dot income"></i>Income</span>' +
        '</span></div>' +
      '<div class="chart"><div class="chart-grid">' + grid + '</div><div class="chart-cols">' + cols + '</div></div>' +
    '</div>';

    var bd = C.categoryBreakdown(recs, v.id, b.from, b.to);
    var bdMax = 0;
    bd.forEach(function (x) { if (x.amount > bdMax) bdMax = x.amount; });
    var bdHtml;
    if (bd.length) {
      bdHtml = '<div class="card breakdown">' +
        '<div class="chart-title-row"><span class="chart-title">Where the cost went</span>' +
          '<span class="report-period-note">' + C.fmtDate(b.from) + ' – ' + C.fmtDate(b.to) + '</span></div>' +
        bd.map(function (x, i) {
          var pct = bdMax > 0 ? Math.max(4, x.amount / bdMax * 100) : 0;
          return '<div class="bd-row"><span class="bd-name">' + esc(x.name) + '</span>' +
            '<span class="bd-track"><span class="bd-fill' + (i === 0 ? '' : ' alt') + '" style="display:block;width:' + pct.toFixed(1) + '%"></span></span>' +
            '<span class="bd-amt">' + money(x.amount) + '</span></div>';
        }).join('') + '</div>';
    } else {
      bdHtml = '<div class="card"><div class="card-pad"><p class="footnote">No costs in this period yet. Add a service or a cost and it shows up here.</p></div></div>';
    }

    return '<div class="page-head"><div><h1>Reports</h1><p class="page-sub">Cost, income and balance for the period — per day and per kilometre, with the month-by-month picture.</p></div></div>' +
      '<div class="report-top">' + chips + note + '</div>' +
      cards + chart + bdHtml;
  }

  // ---------- garage view ----------

  function vehicleRowHtml(x, v, recs) {
    var cur = x.id === v.id;
    var odo = C.latestOdometer(recs, x);
    var sub = [vehicleLine(x), C.group(odo, 0) + ' ' + C.distanceUnit(x)].filter(Boolean).join(' · ');
    return '<div class="veh' + (cur ? ' current' : '') + '">' +
      '<div class="veh-mark">' + icon('car') + '</div>' +
      '<div class="veh-main">' +
        '<div class="veh-name"><span>' + esc(x.name) + '</span>' + (cur ? '<span class="pill good">In use</span>' : '') + '</div>' +
        '<div class="veh-sub">' + esc(sub) + '</div>' +
      '</div>' +
      '<div class="veh-actions">' +
        (!cur ? '<button class="btn btn-sm btn-ghost" data-act="select-vehicle" data-id="' + esc(x.id) + '">Use</button>' : '') +
        '<button class="icon-btn" data-act="edit" data-type="vehicle" data-id="' + esc(x.id) + '" aria-label="Edit vehicle">' + icon('pencil') + '</button>' +
        '<button class="icon-btn danger" data-act="delete-vehicle" data-id="' + esc(x.id) + '" aria-label="Delete vehicle">' + icon('trash') + '</button>' +
      '</div>' +
    '</div>';
  }

  function prefsCardHtml() {
    var cur = state.prefs.currency;
    var known = C.CURRENCIES.some(function (c) { return c.code === cur; });
    var opts = C.CURRENCIES.map(function (c) {
      return '<option value="' + esc(c.code) + '"' + (c.code === cur ? ' selected' : '') + '>' +
        esc(c.code + ' — ' + c.symbol + ' · ' + c.name) + '</option>';
    }).join('');
    if (!known && cur) {
      opts = '<option value="' + esc(cur) + '" selected>' + esc(cur) + '</option>' + opts;
    }
    return '<div class="card"><div class="card-pad">' +
      '<div class="panel-title">Display</div>' +
      '<div class="field mt-12"><label for="currencyInput">Currency</label>' +
      '<select id="currencyInput" data-change="currency">' + opts + '</select>' +
      '<span class="hint">Used for every amount, on this device.</span></div>' +
    '</div></div>';
  }

  function backupCardHtml() {
    return '<div class="card"><div class="card-pad">' +
      '<div class="panel-title">Backup &amp; import</div>' +
      '<p class="panel-desc">A backup is one JSON file with every vehicle, service, cost, income and reminder. Importing merges it with what is already here.</p>' +
      '<p class="panel-desc">Coming from Drivvo? In its import sheet choose File → Download → CSV, then bring it in here: fill-ups become Fuel costs and services, costs and income keep their dates, odometers and amounts.</p>' +
      '<div class="btn-row mt-12">' +
        '<button class="btn btn-ghost" data-act="export">' + icon('download') + '<span>Export backup</span></button>' +
        '<button class="btn btn-ghost" data-act="import">' + icon('upload') + '<span>Import backup</span></button>' +
        '<button class="btn btn-ghost" data-act="import-drivvo">' + icon('upload') + '<span>Import Drivvo CSV</span></button>' +
      '</div>' +
    '</div></div>';
  }

  function syncCardHtml() {
    if (state.mode === 'server') {
      var m = state.meta || {};
      var port = m.port || 47800;
      var addrs = (m.addresses && m.addresses.length) ? m.addresses : [];
      var addrHtml = addrs.length
        ? addrs.map(function (ip) { return '<div class="addr">' + esc(ip + ':' + port) + '</div>'; }).join('')
        : '<div class="sync-note">Join this Mac to Wi-Fi to see its address.</div>';
      return '<div class="card"><div class="card-pad">' +
        '<div class="panel-title">Sync with Android</div>' +
        '<p class="panel-desc">On your phone, open Glovesky, go to Garage, and enter this address with the pairing code. Both devices need to be on the same Wi-Fi.</p>' +
        '<div class="sync-block">' +
          '<div class="kv"><span class="k">Address and port</span><div class="addr-list">' + addrHtml + '</div></div>' +
          '<div class="kv"><span class="k">Pairing code</span><div class="pair-code"><span class="code">' + esc(m.pairCode || '------') + '</span></div></div>' +
          '<div class="sync-note">This Mac keeps the main copy' + (m.dataPath ? ' in ' + esc(shortenPath(m.dataPath)) : '') + '. Services, costs, income and reminders merge both ways each time the phone syncs.</div>' +
        '</div>' +
      '</div></div>';
    }
    if (state.mode === 'android') {
      var s = state.doc.settings || {};
      var st = state.syncStatus || { kind: 'idle', text: s.lastSyncAt ? ('Last synced ' + timeAgo(s.lastSyncAt)) : 'Never synced yet' };
      var stCls = st.kind === 'ok' ? 'ok' : st.kind === 'err' ? 'err' : '';
      return '<div class="card"><div class="card-pad">' +
        '<div class="panel-title">Sync with your Mac</div>' +
        '<p class="panel-desc">Open the Mac app, go to Garage, and copy its address and pairing code here.</p>' +
        '<form id="syncForm" class="sync-block" autocomplete="off" novalidate>' +
          '<div class="form-grid">' +
            '<div class="field"><label for="syncHost">Mac address</label><input id="syncHost" name="syncHost" inputmode="decimal" autocomplete="off" placeholder="192.168.1.20" value="' + esc(s.syncHost || '') + '"></div>' +
            '<div class="field"><label for="syncPort">Port</label><input id="syncPort" name="syncPort" inputmode="numeric" autocomplete="off" placeholder="47800" value="' + esc(String(s.syncPort || 47800)) + '"></div>' +
            '<div class="field span-2"><label for="syncCode">Pairing code</label><input id="syncCode" name="syncCode" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="6 digits from the Mac app" value="' + esc(s.syncCode || '') + '"></div>' +
          '</div>' +
          '<div><button type="submit" class="btn btn-primary">' + icon('sync') + '<span>Sync now</span></button></div>' +
          '<div class="sync-status ' + stCls + '" id="syncStatus">' + esc(st.text) + '</div>' +
          '<div class="sync-note">Syncing exchanges everything with your Mac over the local network. Nothing goes to the internet.</div>' +
        '</form>' +
      '</div></div>';
    }
    return '<div class="card"><div class="card-pad">' +
      '<div class="panel-title">Sync</div>' +
      '<p class="panel-desc">Syncing with Android works inside the Mac and Android apps. In a plain browser, data stays in this browser\u2019s storage.</p>' +
    '</div></div>';
  }

  function renderGarage(v) {
    var recs = state.doc.records;
    var vehRows = vehicleList().map(function (x) { return vehicleRowHtml(x, v, recs); }).join('');
    var vehiclesCard = '<div class="card"><div class="card-head"><h2>Vehicles</h2></div><div class="mt-8">' + vehRows + '</div></div>';
    return '<div class="page-head"><div><h1>Garage</h1><p class="page-sub">Your vehicles, the sync link to your phone, and backups.</p></div>' +
      '<div class="page-actions">' + addButton('vehicle', 'Add vehicle') + '</div></div>' +
      '<div class="garage-grid">' +
        '<div class="garage-col">' + vehiclesCard + prefsCardHtml() + '</div>' +
        '<div class="garage-col">' + syncCardHtml() + backupCardHtml() + '</div>' +
      '</div>';
  }

  // ---------- modal helpers ----------

  var modalHandlers = { onSubmit: null, onDelete: null };
  var modalOpener = null;
  var lastClickTarget = null;

  function rememberFocus() {
    var a = document.activeElement;
    if (!a || a === document.body || !a.isConnected) a = lastClickTarget;
    if (a && a !== document.body && a.isConnected && typeof a.focus === 'function') modalOpener = a;
  }

  function restoreFocus() {
    var el = modalOpener;
    modalOpener = null;
    if (el && el.isConnected) { try { el.focus(); } catch (e) { /* ignore */ } }
  }

  // Keep keyboard focus inside the open dialog while Tab is pressed.
  function trapFocus(e) {
    var modal = document.querySelector('#modalRoot .modal');
    if (!modal) return;
    var nodes = Array.prototype.filter.call(
      modal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      function (el) { return el.getClientRects().length > 0; }
    );
    if (!nodes.length) return;
    var first = nodes[0], last = nodes[nodes.length - 1];
    var active = document.activeElement;
    if (e.shiftKey) {
      if (active === first || !modal.contains(active)) { e.preventDefault(); last.focus(); }
    } else if (active === last || !modal.contains(active)) {
      e.preventDefault(); first.focus();
    }
  }

  function openModal(opts) {
    closeModal();
    rememberFocus();
    var root = $('modalRoot');
    var foot = opts.hideFoot ? '' : '<div class="modal-foot">' +
      (opts.deleteLabel ? '<button type="button" class="btn btn-danger btn-sm" data-act="modal-delete">' + esc(opts.deleteLabel) + '</button>' : '') +
      '<span class="spacer"></span>' +
      '<button type="button" class="btn btn-ghost" data-act="close-modal">Cancel</button>' +
      '<button type="submit" class="btn btn-primary">' + esc(opts.submitLabel || 'Save') + '</button>' +
    '</div>';
    root.innerHTML = '<div class="modal-backdrop" data-act="backdrop">' +
      '<form class="modal' + (opts.narrow ? ' narrow' : '') + '" id="modalForm" novalidate role="dialog" aria-modal="true" aria-label="' + esc(opts.title) + '">' +
        '<div class="modal-head"><h2>' + esc(opts.title) + '</h2><button type="button" class="icon-btn" data-act="close-modal" aria-label="Close">' + icon('x') + '</button></div>' +
        '<div class="modal-body">' + opts.body + '</div>' + foot +
      '</form>' +
    '</div>';
    modalHandlers = { onSubmit: opts.onSubmit || null, onDelete: opts.onDelete || null };
    var form = $('modalForm');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (modalHandlers.onSubmit) modalHandlers.onSubmit(form);
    });
    if (opts.onMount) opts.onMount(form);
    var target = null;
    if (opts.focusSelector) target = form.querySelector(opts.focusSelector);
    if (!target) target = form.querySelector('input:not([type=hidden]):not([disabled]), select, textarea');
    if (target) {
      try {
        target.focus();
        if (target.tagName === 'INPUT' && target.type !== 'date' && target.value) target.select();
      } catch (e) { /* ignore */ }
    }
  }

  function closeModal() {
    var root = $('modalRoot');
    if (root) root.innerHTML = '';
    modalHandlers = { onSubmit: null, onDelete: null };
    restoreFocus();
  }

  function openConfirm(title, message, confirmLabel, onConfirm) {
    rememberFocus();
    var root = $('modalRoot');
    var wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.innerHTML = '<div class="modal narrow" role="alertdialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="modal-head"><h2>' + esc(title) + '</h2></div>' +
      '<div class="modal-body"><p class="modal-msg">' + esc(message) + '</p></div>' +
      '<div class="modal-foot"><span class="spacer"></span>' +
        '<button type="button" class="btn btn-ghost" data-confirm="cancel">Cancel</button>' +
        '<button type="button" class="btn btn-danger btn-solid" data-confirm="ok">' + esc(confirmLabel) + '</button>' +
      '</div>' +
    '</div>';
    root.appendChild(wrap);
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap) { wrap.remove(); restoreFocus(); return; }
      var btn = e.target.closest('[data-confirm]');
      if (!btn) return;
      if (btn.getAttribute('data-confirm') === 'ok') { wrap.remove(); restoreFocus(); onConfirm(); }
      else { wrap.remove(); restoreFocus(); }
    });
    var ok = wrap.querySelector('[data-confirm="ok"]');
    if (ok) { try { ok.focus(); } catch (e2) { /* ignore */ } }
  }

  function fieldWrap(label, name, control, opts) {
    opts = opts || {};
    return '<div class="field' + (opts.span ? ' span-2' : '') + '" data-field="' + name + '">' +
      '<label for="f_' + name + '">' + esc(label) + '</label>' + control +
      (opts.warn ? '<span class="warnmsg"></span>' : '') +
      (opts.hint ? '<span class="hint">' + esc(opts.hint) + '</span>' : '') +
      '<span class="msg"></span>' +
    '</div>';
  }
  function textField(label, name, value, attrs, opts) {
    return fieldWrap(label, name, '<input id="f_' + name + '" name="' + name + '" autocomplete="off" ' + (attrs || '') + ' value="' + esc(value == null ? '' : value) + '">', opts);
  }
  function dateField(label, name, value, opts) {
    return fieldWrap(label, name, '<input id="f_' + name + '" name="' + name + '" type="date" value="' + esc(value || '') + '">', opts);
  }
  function selectField(label, name, options, value, opts) {
    var html = '<select id="f_' + name + '" name="' + name + '">' + options.map(function (o) {
      var v = typeof o === 'string' ? o : o.value;
      var t = typeof o === 'string' ? o : o.label;
      return '<option value="' + esc(v) + '"' + (String(value) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>';
    }).join('') + '</select>';
    return fieldWrap(label, name, html, opts);
  }
  function textareaField(label, name, value, placeholder) {
    return fieldWrap(label, name, '<textarea id="f_' + name + '" name="' + name + '" placeholder="' + esc(placeholder || '') + '">' + esc(value || '') + '</textarea>', { span: true });
  }

  function valOf(form, name) {
    var el = form.querySelector('[name="' + name + '"]');
    return el ? String(el.value == null ? '' : el.value).trim() : '';
  }
  function setFieldErr(form, name, message) {
    var f = form.querySelector('[data-field="' + name + '"]');
    if (!f) return;
    f.classList.add('err');
    var m = f.querySelector('.msg');
    if (m) m.textContent = message;
  }
  function clearFieldErrs(form) {
    Array.prototype.forEach.call(form.querySelectorAll('.field.err'), function (f) { f.classList.remove('err'); });
    Array.prototype.forEach.call(form.querySelectorAll('.field.warn'), function (f) { f.classList.remove('warn'); });
  }
  function focusFirstError(form) {
    var el = form.querySelector('.field.err input, .field.err select, .field.err textarea');
    if (el) { try { el.focus(); } catch (e) { /* ignore */ } }
  }

  // ---------- add menu ----------

  function openAddMenu() {
    var items = [
      ['service', 'wrench', 'petrol', 'Service', 'Oil change, tires, brakes — with odometer and shop'],
      ['expense', 'receipt', 'copper', 'Cost', 'Insurance, registration, fuel, tolls'],
      ['income', 'coins', 'good', 'Income', 'Earnings or reimbursements for this vehicle'],
      ['reminder', 'bell', 'slate', 'Reminder', 'Tax, insurance, registration or service'],
      ['vehicle', 'car', 'slate', 'Vehicle', 'Add a car, motorcycle or other vehicle']
    ];
    var body = '<div class="menu-list">' + items.map(function (it) {
      return '<button type="button" class="menu-item" data-act="add-pick" data-type="' + it[0] + '">' +
        '<span class="row-ic ' + it[2] + '">' + icon(it[1]) + '</span>' +
        '<span><span class="menu-t">' + it[3] + '</span><span class="menu-d">' + esc(it[4]) + '</span></span>' +
      '</button>';
    }).join('') + '</div>';
    openModal({ title: 'Add', body: body, narrow: true, hideFoot: true });
  }

  // ---------- vehicle form ----------

  function openVehicleModal(existing) {
    var v = existing || { name: '', make: '', model: '', year: '', plate: '', vehicleType: 'Car', distanceUnit: 'km', initialOdometer: '' };
    var body = '<div class="form-grid">' +
      textField('Name', 'name', v.name, 'type="text" placeholder="e.g. My car"', { span: true }) +
      textField('Make', 'make', v.make, 'type="text" placeholder="Toyota"') +
      textField('Model', 'model', v.model, 'type="text" placeholder="Corolla"') +
      textField('Year', 'year', v.year || '', 'type="text" inputmode="numeric" maxlength="4" placeholder="2019"') +
      textField('Plate', 'plate', v.plate, 'type="text" placeholder="ABC 1234"') +
      selectField('Vehicle type', 'vehicleType', C.VEHICLE_TYPES, v.vehicleType || 'Car') +
      selectField('Distance unit', 'distanceUnit', [{ value: 'km', label: 'Kilometres (km)' }, { value: 'mi', label: 'Miles (mi)' }], v.distanceUnit || 'km') +
      textField('Current odometer', 'initialOdometer', v.initialOdometer === '' || v.initialOdometer == null ? '' : v.initialOdometer, 'type="text" inputmode="decimal" placeholder="e.g. 52051"') +
    '</div>' +
    '<p class="footnote">Odometer reminders and the per-km reports start counting from this reading.</p>';

    openModal({
      title: existing ? 'Edit vehicle' : 'Add vehicle',
      body: body,
      submitLabel: existing ? 'Save changes' : 'Add vehicle',
      deleteLabel: existing ? 'Delete vehicle' : null,
      focusSelector: '#f_name',
      onSubmit: function (form) {
        clearFieldErrs(form);
        var ok = true;
        var name = valOf(form, 'name');
        if (!name) { setFieldErr(form, 'name', 'Give this vehicle a name.'); ok = false; }
        var odoRaw = valOf(form, 'initialOdometer');
        var odo = odoRaw === '' ? 0 : C.parseNum(odoRaw);
        if (isNaN(odo) || odo < 0) { setFieldErr(form, 'initialOdometer', 'Enter the odometer as a number (0 or more).'); ok = false; }
        var yearRaw = valOf(form, 'year');
        if (yearRaw && !/^\d{4}$/.test(yearRaw)) { setFieldErr(form, 'year', 'Use a four-digit year.'); ok = false; }
        if (!ok) { focusFirstError(form); return; }
        var wasEmpty = vehicleList().length === 0;
        var rec = {
          id: existing ? existing.id : C.uid(),
          type: 'vehicle',
          name: name,
          make: valOf(form, 'make'),
          model: valOf(form, 'model'),
          year: yearRaw ? parseInt(yearRaw, 10) : null,
          plate: valOf(form, 'plate'),
          vehicleType: valOf(form, 'vehicleType') || 'Car',
          distanceUnit: valOf(form, 'distanceUnit') === 'mi' ? 'mi' : 'km',
          initialOdometer: odo
        };
        putRecord(rec);
        if (wasEmpty || !currentVehicle()) {
          state.prefs.selectedVehicleId = rec.id;
          savePrefs();
        }
        if (wasEmpty) state.view = 'dash';
        closeModal();
        render();
        toast(existing ? 'Vehicle updated' : (wasEmpty ? 'Vehicle added' : 'Vehicle added'));
      },
      onDelete: existing ? function () {
        closeModal();
        openConfirm('Delete ' + (existing.name || 'this vehicle') + '?',
          'Its services, costs, income and reminders are deleted with it, and the deletion syncs to your other devices.',
          'Delete vehicle', function () {
            deleteVehicleCascade(existing);
            render();
            toast('Vehicle deleted');
          });
      } : null
    });
  }

  // ---------- service form ----------

  function itemRowHtml(it) {
    return '<div class="item-row">' +
      '<input class="item-name" list="serviceTypeList" autocomplete="off" placeholder="Oil change" aria-label="Service type" value="' + esc(it && it.name ? it.name : '') + '">' +
      '<input class="item-cost" inputmode="decimal" autocomplete="off" placeholder="Cost" aria-label="Cost" value="' + esc(it && it.cost != null && it.cost !== '' ? String(it.cost) : '') + '">' +
      '<button type="button" class="icon-btn rm" data-act="remove-item" aria-label="Remove item">' + icon('x') + '</button>' +
    '</div>';
  }

  function openServiceModal(existing) {
    var v = currentVehicle();
    if (!v) return;
    var u = unitOf(v);
    var latest = C.latestOdometer(state.doc.records, v);
    var s = existing || { date: today(), odometer: '', place: '', title: '', notes: '', discount: '' };
    var items = existing && Array.isArray(existing.items) && existing.items.length
      ? existing.items
      : (existing ? [{ name: existing.serviceType || '', cost: existing.cost != null ? existing.cost : '' }] : [{ name: '', cost: '' }]);

    var body = '<div class="form-grid">' +
        dateField('Date', 'date', s.date || today()) +
        fieldWrap('Odometer (' + u + ')', 'odometer', '<input id="f_odometer" name="odometer" inputmode="decimal" autocomplete="off" placeholder="e.g. ' + esc(C.group(latest || 52000, 0)) + '" value="' + esc(s.odometer === '' || s.odometer == null ? '' : s.odometer) + '">', { warn: true }) +
        textField('Place', 'place', s.place, 'type="text" placeholder="Auto repair shop"', { span: true }) +
        textField('Title (optional)', 'title', s.title, 'type="text" placeholder="e.g. 60k km service"', { span: true }) +
      '</div>' +
      '<div class="field" data-field="items"><span class="label">What was done</span>' +
        '<div class="item-rows" id="itemRows">' + items.map(itemRowHtml).join('') + '</div>' +
        '<button type="button" class="btn btn-ghost btn-sm add-item" data-act="add-item">' + icon('plus') + '<span>Add another item</span></button>' +
        '<span class="msg"></span>' +
      '</div>' +
      '<div class="field" data-field="discount">' +
        '<label for="f_discount">Discount (optional)</label>' +
        '<input id="f_discount" name="discount" class="input-medium" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="' + esc(s.discount ? String(s.discount) : '') + '">' +
        '<span class="msg"></span>' +
      '</div>' +
      textareaField('Notes (optional)', 'notes', s.notes, 'Receipt number, what they found, what comes next…') +
      '<div class="total-line"><span>Total cost</span><b id="serviceTotal">' + money(0) + '</b></div>';

    openModal({
      title: existing ? 'Edit service' : 'Add service',
      body: body,
      submitLabel: existing ? 'Save changes' : 'Add service',
      deleteLabel: existing ? 'Delete service' : null,
      focusSelector: '#f_place',
      onMount: function (form) {
        var recalc = function () {
          var sum = 0;
          Array.prototype.forEach.call(form.querySelectorAll('.item-cost'), function (inp) {
            var n = C.parseNum(inp.value);
            if (!isNaN(n) && n > 0) sum += n;
          });
          var d = C.parseNum(valOf(form, 'discount'));
          if (isNaN(d) || d < 0) d = 0;
          var el = form.querySelector('#serviceTotal');
          if (el) el.textContent = money(Math.max(0, sum - d));
        };
        form.addEventListener('input', recalc);
        recalc();
        if (!existing && latest > 0) {
          var odo = form.querySelector('#f_odometer');
          if (odo) {
            odo.addEventListener('input', function () {
              var fld = odo.closest('.field');
              var warn = fld ? fld.querySelector('.warnmsg') : null;
              var n = C.parseNum(odo.value);
              if (fld && !isNaN(n) && n > 0 && n < latest) {
                fld.classList.add('warn');
                if (warn) warn.textContent = 'Lower than your last reading (' + C.group(latest, 0) + ' ' + u + ').';
              } else if (fld) {
                fld.classList.remove('warn');
              }
            });
          }
        }
      },
      onSubmit: function (form) {
        clearFieldErrs(form);
        var ok = true;
        var date = valOf(form, 'date');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { setFieldErr(form, 'date', 'Pick a date.'); ok = false; }
        var odo = C.parseNum(valOf(form, 'odometer'));
        if (isNaN(odo) || odo < 0) { setFieldErr(form, 'odometer', 'Enter the odometer as a number.'); ok = false; }
        var itemsField = form.querySelector('[data-field="items"]');
        var items = [];
        var itemsOk = true;
        Array.prototype.forEach.call(form.querySelectorAll('.item-row'), function (row) {
          var nm = String(row.querySelector('.item-name').value || '').trim();
          var costRaw = String(row.querySelector('.item-cost').value || '').trim();
          var cost = costRaw === '' ? 0 : C.parseNum(costRaw);
          if (!nm || isNaN(cost) || cost < 0) { itemsOk = false; return; }
          items.push({ name: nm, cost: cost });
        });
        if (itemsField) {
          itemsField.classList.remove('err');
          var msg = itemsField.querySelector('.msg');
          if (msg) msg.textContent = '';
          if (!items.length || !itemsOk) {
            itemsField.classList.add('err');
            if (msg) msg.textContent = 'Each item needs a type and a cost (0 is fine).';
            ok = false;
          }
        }
        var discRaw = valOf(form, 'discount');
        var disc = discRaw === '' ? 0 : C.parseNum(discRaw);
        if (isNaN(disc) || disc < 0) { setFieldErr(form, 'discount', 'Enter the discount as a number, or leave it empty.'); ok = false; }
        if (!ok) { focusFirstError(form); return; }
        var rec = {
          id: existing ? existing.id : C.uid(),
          type: 'service',
          vehicleId: v.id,
          date: date,
          odometer: odo,
          place: valOf(form, 'place'),
          title: valOf(form, 'title'),
          items: items,
          discount: disc > 0 ? disc : 0,
          notes: valOf(form, 'notes')
        };
        putRecord(rec);
        closeModal();
        render();
        toast(existing ? 'Service updated' : 'Service logged');
      },
      onDelete: existing ? function () {
        closeModal();
        openConfirm('Delete this service?', 'Removing it updates totals and reports on every synced device.', 'Delete service', function () {
          deleteRecord(existing);
          render();
          toast('Service deleted');
        });
      } : null
    });
  }

  // ---------- cost form ----------

  function openExpenseModal(existing) {
    var v = currentVehicle();
    if (!v) return;
    var u = unitOf(v);
    var latest = C.latestOdometer(state.doc.records, v);
    var e = existing || { date: today(), category: 'Insurance', amount: '', odometer: '', notes: '' };
    var body = '<div class="form-grid">' +
      dateField('Date', 'date', e.date || today()) +
      selectField('Category', 'category', C.EXPENSE_CATEGORIES, e.category || 'Other') +
      textField('Amount (' + currencySymbol() + ')', 'amount', e.amount === '' || e.amount == null ? '' : e.amount, 'type="text" inputmode="decimal" placeholder="0.00"') +
      textField('Odometer (optional)', 'odometer', e.odometer === '' || e.odometer == null ? '' : e.odometer, 'type="text" inputmode="decimal" placeholder="e.g. ' + esc(C.group(latest || 52000, 0)) + '"', { hint: u + ' — helps reports track distance.' }) +
    '</div>' +
    textareaField('Notes (optional)', 'notes', e.notes, 'Policy number, receipt, reason…');

    openModal({
      title: existing ? 'Edit cost' : 'Add cost',
      body: body,
      submitLabel: existing ? 'Save changes' : 'Add cost',
      deleteLabel: existing ? 'Delete cost' : null,
      onSubmit: function (form) {
        clearFieldErrs(form);
        var ok = true;
        var date = valOf(form, 'date');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { setFieldErr(form, 'date', 'Pick a date.'); ok = false; }
        var amount = C.parseNum(valOf(form, 'amount'));
        if (isNaN(amount) || amount <= 0) { setFieldErr(form, 'amount', 'Enter an amount greater than 0.'); ok = false; }
        var odoRaw = valOf(form, 'odometer');
        var odo = odoRaw === '' ? null : C.parseNum(odoRaw);
        if (odoRaw !== '' && (isNaN(odo) || odo < 0)) { setFieldErr(form, 'odometer', 'Enter the odometer as a number, or leave it empty.'); ok = false; }
        if (!ok) { focusFirstError(form); return; }
        var rec = {
          id: existing ? existing.id : C.uid(),
          type: 'expense',
          vehicleId: v.id,
          date: date,
          category: valOf(form, 'category') || 'Other',
          amount: amount,
          notes: valOf(form, 'notes')
        };
        if (odo != null) rec.odometer = odo;
        putRecord(rec);
        closeModal();
        render();
        toast(existing ? 'Cost updated' : 'Cost added');
      },
      onDelete: existing ? function () {
        closeModal();
        openConfirm('Delete this cost?', 'Removing it updates totals and reports on every synced device.', 'Delete cost', function () {
          deleteRecord(existing);
          render();
          toast('Cost deleted');
        });
      } : null
    });
  }

  // ---------- income form ----------

  function openIncomeModal(existing) {
    var v = currentVehicle();
    if (!v) return;
    var u = unitOf(v);
    var latest = C.latestOdometer(state.doc.records, v);
    var e = existing || { date: today(), source: 'Rideshare', amount: '', odometer: '', notes: '' };
    var body = '<div class="form-grid">' +
      dateField('Date', 'date', e.date || today()) +
      selectField('Source', 'source', C.INCOME_SOURCES, e.source || 'Other') +
      textField('Amount (' + currencySymbol() + ')', 'amount', e.amount === '' || e.amount == null ? '' : e.amount, 'type="text" inputmode="decimal" placeholder="0.00"') +
      textField('Odometer (optional)', 'odometer', e.odometer === '' || e.odometer == null ? '' : e.odometer, 'type="text" inputmode="decimal" placeholder="e.g. ' + esc(C.group(latest || 52000, 0)) + '"', { hint: u + ' — helps reports track distance.' }) +
    '</div>' +
    textareaField('Notes (optional)', 'notes', e.notes, 'Platform, trip or reference…');

    openModal({
      title: existing ? 'Edit income' : 'Add income',
      body: body,
      submitLabel: existing ? 'Save changes' : 'Add income',
      deleteLabel: existing ? 'Delete income' : null,
      onSubmit: function (form) {
        clearFieldErrs(form);
        var ok = true;
        var date = valOf(form, 'date');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { setFieldErr(form, 'date', 'Pick a date.'); ok = false; }
        var amount = C.parseNum(valOf(form, 'amount'));
        if (isNaN(amount) || amount <= 0) { setFieldErr(form, 'amount', 'Enter an amount greater than 0.'); ok = false; }
        var odoRaw = valOf(form, 'odometer');
        var odo = odoRaw === '' ? null : C.parseNum(odoRaw);
        if (odoRaw !== '' && (isNaN(odo) || odo < 0)) { setFieldErr(form, 'odometer', 'Enter the odometer as a number, or leave it empty.'); ok = false; }
        if (!ok) { focusFirstError(form); return; }
        var rec = {
          id: existing ? existing.id : C.uid(),
          type: 'income',
          vehicleId: v.id,
          date: date,
          source: valOf(form, 'source') || 'Other',
          amount: amount,
          notes: valOf(form, 'notes')
        };
        if (odo != null) rec.odometer = odo;
        putRecord(rec);
        closeModal();
        render();
        toast(existing ? 'Income updated' : 'Income added');
      },
      onDelete: existing ? function () {
        closeModal();
        openConfirm('Delete this income entry?', 'Removing it updates totals and reports on every synced device.', 'Delete income', function () {
          deleteRecord(existing);
          render();
          toast('Income deleted');
        });
      } : null
    });
  }

  // ---------- reminder form ----------

  function openReminderModal(existing) {
    var v = currentVehicle();
    if (!v) return;
    var u = unitOf(v);
    var r = existing || { title: '', kind: 'Service', dueDate: '', dueOdometer: '', repeatMonths: '', repeatKm: '', notes: '', active: true };
    var restoring = !!(existing && existing.active === false);
    var body = '<div class="form-grid">' +
      textField('Title', 'title', r.title, 'type="text" placeholder="e.g. Oil change or Insurance renewal"', { span: true }) +
      selectField('Kind', 'kind', C.REMINDER_KINDS, r.kind || 'Service') +
      dateField('Due date', 'dueDate', r.dueDate || '') +
      textField('Due odometer (' + u + ')', 'dueOdometer', r.dueOdometer === '' || r.dueOdometer == null ? '' : r.dueOdometer, 'type="text" inputmode="decimal" placeholder="e.g. 60000"') +
      textField('Repeat every N months', 'repeatMonths', r.repeatMonths === '' || r.repeatMonths == null ? '' : r.repeatMonths, 'type="text" inputmode="numeric" placeholder="e.g. 6"') +
      textField('Repeat every N ' + u, 'repeatKm', r.repeatKm === '' || r.repeatKm == null ? '' : r.repeatKm, 'type="text" inputmode="decimal" placeholder="e.g. 5000"') +
      (restoring ? '<label class="checkbox span-2"><input type="checkbox" name="active"> Restore this reminder as active</label>' : '') +
    '</div>' +
    textareaField('Notes (optional)', 'notes', r.notes, 'Part number, shop, who to call…') +
    '<p class="footnote">Set a due date, an odometer reading, or both. With a repeat set, marking it done rolls it on to the next one.</p>';

    openModal({
      title: existing ? 'Edit reminder' : 'Add reminder',
      body: body,
      submitLabel: existing ? 'Save changes' : 'Add reminder',
      deleteLabel: existing ? 'Delete reminder' : null,
      focusSelector: '#f_title',
      onMount: function (form) {
        if (!existing || !r.title) {
          var kind = form.querySelector('#f_kind');
          var title = form.querySelector('#f_title');
          if (kind && title) {
            kind.addEventListener('change', function () {
              if (!title.value.trim() || C.REMINDER_KINDS.indexOf(title.value.trim()) >= 0) title.value = kind.value;
            });
          }
        }
      },
      onSubmit: function (form) {
        clearFieldErrs(form);
        var ok = true;
        var title = valOf(form, 'title');
        if (!title) { setFieldErr(form, 'title', 'Give the reminder a title.'); ok = false; }
        var dueDate = valOf(form, 'dueDate');
        if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) { setFieldErr(form, 'dueDate', 'Pick a valid date.'); ok = false; }
        var dueOdoRaw = valOf(form, 'dueOdometer');
        var dueOdo = dueOdoRaw === '' ? null : C.parseNum(dueOdoRaw);
        if (dueOdoRaw !== '' && (isNaN(dueOdo) || dueOdo < 0)) { setFieldErr(form, 'dueOdometer', 'Enter the odometer as a number, or leave it empty.'); ok = false; }
        if (!dueDate && dueOdo == null) { setFieldErr(form, 'dueDate', 'Set a due date or a due odometer (or both).'); ok = false; }
        var rmRaw = valOf(form, 'repeatMonths');
        var rm = rmRaw === '' ? 0 : C.parseNum(rmRaw);
        if (rmRaw !== '' && (isNaN(rm) || rm < 0 || Math.floor(rm) !== rm)) { setFieldErr(form, 'repeatMonths', 'Enter a whole number of months, or leave it empty.'); ok = false; }
        var rkRaw = valOf(form, 'repeatKm');
        var rk = rkRaw === '' ? 0 : C.parseNum(rkRaw);
        if (rkRaw !== '' && (isNaN(rk) || rk < 0)) { setFieldErr(form, 'repeatKm', 'Enter a distance, or leave it empty.'); ok = false; }
        if (!ok) { focusFirstError(form); return; }
        var active = true;
        if (restoring) {
          var cb = form.querySelector('[name="active"]');
          active = !!(cb && cb.checked);
        }
        var rec = {
          id: existing ? existing.id : C.uid(),
          type: 'reminder',
          vehicleId: v.id,
          title: title,
          kind: valOf(form, 'kind') || 'Other',
          dueDate: dueDate || null,
          dueOdometer: dueOdo == null ? null : dueOdo,
          repeatMonths: rm > 0 ? rm : 0,
          repeatKm: rk > 0 ? rk : 0,
          notes: valOf(form, 'notes'),
          active: active
        };
        if (existing && existing.lastDoneAt) rec.lastDoneAt = existing.lastDoneAt;
        putRecord(rec);
        closeModal();
        render();
        toast(existing ? 'Reminder updated' : 'Reminder added');
      },
      onDelete: existing ? function () {
        closeModal();
        openConfirm('Delete this reminder?', 'It is removed on every synced device.', 'Delete reminder', function () {
          deleteRecord(existing);
          render();
          toast('Reminder deleted');
        });
      } : null
    });
  }

  // ---------- dispatchers ----------

  function openAdd(type) {
    if (type === 'vehicle') openVehicleModal(null);
    else if (type === 'service') openServiceModal(null);
    else if (type === 'expense') openExpenseModal(null);
    else if (type === 'income') openIncomeModal(null);
    else if (type === 'reminder') openReminderModal(null);
  }
  function openEdit(rec) {
    if (!rec) return;
    if (rec.type === 'vehicle') openVehicleModal(rec);
    else if (rec.type === 'service') openServiceModal(rec);
    else if (rec.type === 'expense') openExpenseModal(rec);
    else if (rec.type === 'income') openIncomeModal(rec);
    else if (rec.type === 'reminder') openReminderModal(rec);
  }
  function requestDeleteVehicle(rec) {
    openConfirm('Delete ' + (rec.name || 'this vehicle') + '?',
      'Its services, costs, income and reminders are deleted with it, and the deletion syncs to your other devices.',
      'Delete vehicle', function () {
        deleteVehicleCascade(rec);
        render();
        toast('Vehicle deleted');
      });
  }

  function markReminderDone(id) {
    var rec = findLive(id);
    if (!rec || rec.type !== 'reminder') return;
    var v = currentVehicle();
    if (!v) return;
    var cur = C.latestOdometer(state.doc.records, v);
    var upd = C.completedFields(rec, today(), cur);
    var next = {};
    Object.keys(rec).forEach(function (k) { next[k] = rec[k]; });
    Object.keys(upd).forEach(function (k) { next[k] = upd[k]; });
    putRecord(next);
    render();
    if (upd.active === false) { toast('Reminder archived'); return; }
    var parts = [];
    if (upd.dueDate) parts.push(C.fmtDate(upd.dueDate));
    if (upd.dueOdometer) parts.push('at ' + C.group(upd.dueOdometer, 0) + ' ' + C.distanceUnit(v));
    toast(parts.length ? 'Done — next due ' + parts.join(' ') : 'Reminder updated');
  }

  // ---------- backup ----------

  function exportBackup() {
    var doc = { app: 'Glovesky', schema: 1, exportedAt: new Date().toISOString(), records: state.doc.records };
    var json = JSON.stringify(doc, null, 2);
    var filename = 'glovesky-backup-' + today() + '.json';
    if (state.mode === 'android' && window.AndroidBridge && window.AndroidBridge.saveBackup) {
      try {
        var p = window.AndroidBridge.saveBackup(filename, json);
        toast('Backup saved to ' + p);
      } catch (e) { toast('Could not save the backup.'); }
      return;
    }
    if (window.ipc && typeof window.ipc.postMessage === 'function') {
      window.ipc.postMessage(JSON.stringify({ action: 'export', filename: filename, json: json }));
      toast('Choose where to save the backup');
      return;
    }
    if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.native) {
      window.webkit.messageHandlers.native.postMessage({ action: 'export', filename: filename, json: json });
      toast('Choose where to save the backup');
      return;
    }
    try {
      var blob = new Blob([json], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 500);
    } catch (e2) { toast('Could not export the backup.'); }
  }

  // ---------- drivvo csv import ----------

  function drivvoSummary(counts) {
    counts = counts || {};
    var parts = [];
    if (counts.vehicles) parts.push(plural(counts.vehicles, 'vehicle'));
    if (counts.refuelling) parts.push(plural(counts.refuelling, 'fill-up'));
    if (counts.services) parts.push(plural(counts.services, 'service'));
    if (counts.expenses) parts.push(plural(counts.expenses, 'cost'));
    if (counts.income) parts.push(plural(counts.income, 'income entry', 'income entries'));
    if (counts.skipped) parts.push(counts.skipped + ' skipped');
    return parts.length ? 'Imported ' + parts.join(' · ') : 'Nothing new to import';
  }

  function applyDrivvoCsv(text) {
    var res = C.importDrivvoCsv(text, state.doc.records, state.deviceId);
    if (!res || !res.ok) { toast('That file is not a Drivvo import CSV.'); return; }
    if (!res.records.length) {
      toast(res.counts && res.counts.skipped ? 'No Drivvo rows could be imported — check dates and amounts.' : 'No Drivvo rows found in that file.');
      return;
    }
    state.doc.records = C.mergeRecords(state.doc.records, res.records);
    if (!state.prefs.selectedVehicleId) {
      var vs = vehicleList();
      if (vs.length) { state.prefs.selectedVehicleId = vs[0].id; savePrefs(); }
    }
    persist();
    render();
    toast(drivvoSummary(res.counts));
  }

  function applyBackupText(text) {
    var parsed = null;
    try { parsed = JSON.parse(String(text)); } catch (err) { parsed = null; }
    var incoming = null;
    if (Array.isArray(parsed)) incoming = parsed;
    else if (parsed && Array.isArray(parsed.records)) incoming = parsed.records;
    if (!incoming) { toast('That file is not a Glovesky backup.'); return; }
    var clean = incoming.filter(function (r) { return r && typeof r === 'object' && typeof r.id === 'string' && r.id; });
    if (!clean.length) { toast('No records found in that backup.'); return; }
    state.doc.records = C.mergeRecords(state.doc.records, clean);
    persist();
    render();
    toast('Imported ' + plural(clean.length, 'record'));
  }

  function applyImportText(text, mode) {
    text = String(text == null ? '' : text);
    var trimmed = text.replace(/^\uFEFF/, '').trim();
    var looksJson = trimmed.charAt(0) === '{' || trimmed.charAt(0) === '[';
    if (mode === 'drivvo' || !looksJson) { applyDrivvoCsv(text); return; }
    applyBackupText(text);
  }

  // The Mac shell hands files back after its native open panel.
  window.__gloveskyImport = applyImportText;

  function pickImport(mode) {
    importMode = mode;
    if (window.ipc && typeof window.ipc.postMessage === 'function') {
      window.ipc.postMessage(JSON.stringify({ action: 'import', mode: mode }));
      return;
    }
    var fi = $('importFile');
    if (fi) fi.click();
  }

  // ---------- android sync ----------

  function syncErrorText(code) {
    switch (String(code || '')) {
      case 'wrong_pair_code': return 'Pairing code does not match. Check the code in the Mac app (Garage).';
      case 'timeout': return 'The Mac did not answer. Is it awake and on the same Wi-Fi?';
      case 'connect': case 'no_route': return 'Could not reach the Mac. Check the address and Wi-Fi.';
      case 'bad_response': return 'Unexpected reply from the Mac. Is the Mac app running?';
      default: return 'Sync failed. Check the address, port and Wi-Fi.';
    }
  }

  function setSyncStatus(text, kind) {
    state.syncStatus = { kind: kind || 'idle', text: text };
    updateSyncStatusDom();
  }

  function updateSyncStatusDom() {
    var el = document.getElementById('syncStatus');
    if (!el || !state.syncStatus) return;
    el.textContent = state.syncStatus.text;
    el.className = 'sync-status ' + (state.syncStatus.kind === 'ok' ? 'ok' : state.syncStatus.kind === 'err' ? 'err' : '');
  }

  function androidAutoSync() {
    var s = state.doc.settings || {};
    if (state.mode === 'android' && s.syncHost) androidSync(true);
  }

  function androidSync(silent) {
    if (state.mode !== 'android' || !window.AndroidBridge || syncInFlight) return;
    var s = state.doc.settings;
    if (!s.syncHost) {
      if (!silent) setSyncStatus('Enter your Mac\u2019s address first.', 'err');
      return;
    }
    syncInFlight = true;
    setSyncStatus('Syncing…', '');
    setTimeout(function () {
      var result = null;
      try {
        var raw = window.AndroidBridge.sync(s.syncHost, Number(s.syncPort) || 47800, s.syncCode || '', JSON.stringify(state.doc.records));
        result = JSON.parse(raw);
      } catch (e) {
        result = { ok: false, error: 'bridge_error' };
      }
      syncInFlight = false;
      if (result && result.ok) {
        var before = JSON.stringify(state.doc.records);
        state.doc.records = C.mergeRecords(state.doc.records, result.records || []);
        s.lastSyncAt = Date.now();
        saveDocLocal();
        var changed = JSON.stringify(state.doc.records) !== before;
        setSyncStatus('Synced ' + timeAgo(s.lastSyncAt), 'ok');
        if (changed) render(); else updateSyncStatusDom();
        if (!silent) toast('Synced with your Mac');
      } else {
        var msg = syncErrorText(result && result.error);
        setSyncStatus(msg, 'err');
        if (!silent) toast(msg);
      }
    }, 40);
  }

  function saveAndroidSync(form) {
    var s = state.doc.settings;
    var host = valOf(form, 'syncHost').replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
    var port = C.parseNum(valOf(form, 'syncPort'));
    var code = valOf(form, 'syncCode').replace(/\s+/g, '');
    s.syncHost = host;
    s.syncPort = (isNaN(port) || port <= 0) ? 47800 : Math.floor(port);
    s.syncCode = code;
    saveDocLocal();
    if (!host) { setSyncStatus('Enter your Mac\u2019s address first.', 'err'); return; }
    androidSync(false);
  }

  // ---------- toast ----------

  function toast(msg) {
    var root = $('toastRoot');
    if (!root) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2800);
  }

  // ---------- event delegation ----------

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var el = t.closest('[data-act]');
    if (!el) return;
    lastClickTarget = el;
    var act = el.getAttribute('data-act');

    if (act === 'backdrop') {
      if (t === el) closeModal();
      return;
    }
    if (act === 'nav') {
      e.preventDefault();
      var view = el.getAttribute('data-view');
      if (view) {
        state.view = view;
        render();
        try { window.scrollTo(0, 0); } catch (err) { /* ignore */ }
      }
      return;
    }
    if (act === 'add') { e.preventDefault(); openAdd(el.getAttribute('data-type')); return; }
    if (act === 'add-menu') { e.preventDefault(); openAddMenu(); return; }
    if (act === 'add-pick') {
      e.preventDefault();
      var ty = el.getAttribute('data-type');
      closeModal();
      openAdd(ty);
      return;
    }
    if (act === 'edit') {
      e.preventDefault();
      var rec = findLive(el.getAttribute('data-id'));
      if (rec) openEdit(rec); else render();
      return;
    }
    if (act === 'delete-vehicle') {
      e.preventDefault();
      var rv = findLive(el.getAttribute('data-id'));
      if (rv) requestDeleteVehicle(rv);
      return;
    }
    if (act === 'close-modal') { e.preventDefault(); closeModal(); return; }
    if (act === 'modal-delete') { e.preventDefault(); if (modalHandlers.onDelete) modalHandlers.onDelete(); return; }
    if (act === 'costs-tab') {
      state.costsTab = el.getAttribute('data-tab') === 'income' ? 'income' : 'costs';
      render();
      return;
    }
    if (act === 'period') {
      state.period = el.getAttribute('data-preset') || 'month';
      render();
      return;
    }
    if (act === 'done') {
      e.preventDefault();
      e.stopPropagation();
      markReminderDone(el.getAttribute('data-id'));
      return;
    }
    if (act === 'select-vehicle') {
      state.prefs.selectedVehicleId = el.getAttribute('data-id');
      savePrefs();
      state.view = 'dash';
      render();
      try { window.scrollTo(0, 0); } catch (err2) { /* ignore */ }
      toast('Switched vehicle');
      return;
    }
    if (act === 'export') { e.preventDefault(); exportBackup(); return; }
    if (act === 'import') {
      e.preventDefault();
      pickImport('backup');
      return;
    }
    if (act === 'import-drivvo') {
      e.preventDefault();
      pickImport('drivvo');
      return;
    }
    if (act === 'add-item') {
      e.preventDefault();
      var rows = $('itemRows');
      if (rows) {
        rows.insertAdjacentHTML('beforeend', itemRowHtml({ name: '', cost: '' }));
        var inputs = rows.querySelectorAll('.item-name');
        var last = inputs[inputs.length - 1];
        if (last) last.focus();
        var f = rows.closest('form');
        if (f) f.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return;
    }
    if (act === 'remove-item') {
      e.preventDefault();
      var row = el.closest('.item-row');
      if (!row) return;
      var rowsEl = row.parentNode;
      var form = row.closest('form');
      if (rowsEl && rowsEl.querySelectorAll('.item-row').length <= 1) {
        Array.prototype.forEach.call(row.querySelectorAll('input'), function (inp) { inp.value = ''; });
      } else if (row.parentNode) {
        row.parentNode.removeChild(row);
      }
      if (form) form.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var el = t.closest('[data-change]');
    if (!el) return;
    var what = el.getAttribute('data-change');
    if (what === 'vehicle') {
      state.prefs.selectedVehicleId = el.value;
      savePrefs();
      render();
      try { window.scrollTo(0, 0); } catch (err) { /* ignore */ }
      return;
    }
    if (what === 'currency') {
      var code = C.normalizeCurrency(el.value);
      state.prefs.currency = code;
      savePrefs();
      render();
      var name = C.currencyName(code);
      toast('Currency set to ' + code + ' (' + C.currencySymbol(code) + ')' + (name ? ' — ' + name : ''));
    }
  });

  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (form && form.id === 'syncForm') {
      e.preventDefault();
      saveAndroidSync(form);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Tab') { trapFocus(e); return; }
    if (e.key !== 'Escape') return;
    var wraps = document.querySelectorAll('#modalRoot .modal-backdrop');
    if (!wraps.length) return;
    var top = wraps[wraps.length - 1];
    if (top.parentNode) top.parentNode.removeChild(top);
    if (!document.querySelectorAll('#modalRoot .modal-backdrop').length) closeModal();
  });

  (function wireImport() {
    var input = $('importFile');
    if (!input) return;
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        applyImportText(reader.result, importMode);
      };
      reader.onerror = function () { toast('Could not read that file.'); };
      reader.readAsText(file);
      input.value = '';
    });
  })();

  // ---------- go ----------

  load();
})();

