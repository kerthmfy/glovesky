/* Glovesky — shared domain logic (browser + Node + Android WebView).
   Scope: vehicles, services, costs, income, reminders, reports.
   Records are plain objects: { id, type, updatedAt, origin, deleted?, vehicleId?, ...fields }
   Deletions are tombstones so sync can propagate them. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GloveskyCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  var VEHICLE_TYPES = ['Scooter', 'Motorcycle', 'Car', 'Van', 'Truck', 'Bus', 'Other'];
  var SERVICE_TYPES = ['Oil change', 'Oil filter', 'Air filter', 'Tires', 'Brakes', 'Battery', 'Coolant', 'Transmission', 'Inspection', 'Air conditioning', 'Other'];
  var EXPENSE_CATEGORIES = ['Insurance', 'Registration', 'Tax', 'Fuel', 'Toll', 'Parking', 'Car wash', 'Fine', 'Accessories', 'Other'];
  var INCOME_SOURCES = ['Rideshare', 'Delivery', 'Reimbursement', 'Other'];
  var REMINDER_KINDS = ['Service', 'Insurance', 'Registration', 'Tax', 'Inspection', 'Tires', 'Other'];
  var ENTRY_TYPES = ['service', 'expense', 'income'];
  // Fuelio-style gas type choices, grouped for the fuel type dropdown.
  var FUEL_TYPE_GROUPS = [
    { label: 'Gasoline (RON)', options: ['80', '82', '85', '87', '88', '89', '90', '91', '92', '93', '94', '95', '96', '97', '98', '99', '100', '102', '104', '110'] },
    { label: 'Diesel', options: ['Diesel', 'Premium Diesel', 'Biodiesel'] },
    { label: 'Other', options: ['LPG', 'CNG', 'E85', 'Electric', 'Hydrogen', 'Kerosene', 'Racing'] }
  ];

  // Currency picker: code, symbol shown in front of amounts, and human name.
  // The first entry is the default for fresh installs.
  var CURRENCIES = [
    { code: 'PHP', symbol: '₱', name: 'Philippine peso' },
    { code: 'USD', symbol: '$', name: 'US dollar' },
    { code: 'EUR', symbol: '€', name: 'Euro' },
    { code: 'GBP', symbol: '£', name: 'British pound' },
    { code: 'JPY', symbol: '¥', name: 'Japanese yen' },
    { code: 'CNY', symbol: '¥', name: 'Chinese yuan' },
    { code: 'AUD', symbol: 'A$', name: 'Australian dollar' },
    { code: 'CAD', symbol: 'C$', name: 'Canadian dollar' },
    { code: 'CHF', symbol: 'CHF', name: 'Swiss franc' },
    { code: 'HKD', symbol: 'HK$', name: 'Hong Kong dollar' },
    { code: 'SGD', symbol: 'S$', name: 'Singapore dollar' },
    { code: 'TWD', symbol: 'NT$', name: 'New Taiwan dollar' },
    { code: 'INR', symbol: '₹', name: 'Indian rupee' },
    { code: 'IDR', symbol: 'Rp', name: 'Indonesian rupiah' },
    { code: 'MYR', symbol: 'RM', name: 'Malaysian ringgit' },
    { code: 'THB', symbol: '฿', name: 'Thai baht' },
    { code: 'VND', symbol: '₫', name: 'Vietnamese dong' },
    { code: 'KRW', symbol: '₩', name: 'South Korean won' },
    { code: 'AED', symbol: 'د.إ', name: 'UAE dirham' },
    { code: 'SAR', symbol: '﷼', name: 'Saudi riyal' },
    { code: 'PKR', symbol: '₨', name: 'Pakistani rupee' },
    { code: 'BRL', symbol: 'R$', name: 'Brazilian real' },
    { code: 'MXN', symbol: 'MX$', name: 'Mexican peso' },
    { code: 'NGN', symbol: '₦', name: 'Nigerian naira' },
    { code: 'ZAR', symbol: 'R', name: 'South African rand' },
    { code: 'KES', symbol: 'KSh', name: 'Kenyan shilling' }
  ];
  var DEFAULT_CURRENCY = 'PHP';

  // ---------- ids & time ----------

  function uid() {
    var hex = '';
    for (var i = 0; i < 12; i++) hex += Math.floor(Math.random() * 16).toString(16);
    return hex + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function maxUpdatedAt(records) {
    var m = 0;
    (records || []).forEach(function (r) { if (r && Number(r.updatedAt) > m) m = Number(r.updatedAt); });
    return m;
  }

  // Per-device monotonic stamp so two edits on the same device never tie.
  function nextTimestamp(records) {
    return Math.max(Date.now(), maxUpdatedAt(records) + 1);
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function todayISO(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function parseISO(s) {
    var p = String(s || '').slice(0, 10).split('-');
    return { y: parseInt(p[0], 10) || 0, m: parseInt(p[1], 10) || 0, d: parseInt(p[2], 10) || 0 };
  }

  function fmtISO(y, m, d) { return y + '-' + pad2(m) + '-' + pad2(d); }

  function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }

  function addMonthsISO(iso, months) {
    var p = parseISO(iso);
    if (!p.y || !p.m) return iso;
    var total = (p.y * 12 + (p.m - 1)) + Number(months || 0);
    var ny = Math.floor(total / 12);
    var nm = (total % 12 + 12) % 12 + 1;
    var nd = Math.min(p.d || 1, daysInMonth(ny, nm));
    return fmtISO(ny, nm, nd);
  }

  function daysBetween(fromISO, toISO) {
    var a = parseISO(fromISO), b = parseISO(toISO);
    var ta = Date.UTC(a.y, a.m - 1, a.d), tb = Date.UTC(b.y, b.m - 1, b.d);
    return Math.round((tb - ta) / 86400000);
  }

  function firstOfMonth(iso) { return String(iso).slice(0, 8) + '01'; }

  // ---------- sync merge (last write wins, deterministic tie-break) ----------

  function versionWins(a, b) {
    var au = Number(a && a.updatedAt) || 0, bu = Number(b && b.updatedAt) || 0;
    if (au !== bu) return au > bu;
    var ao = String((a && a.origin) || ''), bo = String((b && b.origin) || '');
    return ao > bo;
  }

  function mergeRecords(local, incoming) {
    var map = new Map();
    (local || []).forEach(function (r) { if (r && r.id) map.set(r.id, r); });
    (incoming || []).forEach(function (r) {
      if (!r || !r.id) return;
      var cur = map.get(r.id);
      if (!cur || versionWins(r, cur)) map.set(r.id, r);
    });
    return Array.from(map.values());
  }

  // ---------- queries ----------

  function isLive(r) { return !!(r && !r.deleted); }

  function live(records) { return (records || []).filter(isLive); }

  function ofType(records, type, vehicleId) {
    return live(records).filter(function (r) {
      return r.type === type && (!vehicleId || r.vehicleId === vehicleId);
    });
  }

  function vehicles(records) { return ofType(records, 'vehicle'); }

  function vehicleById(records, id) {
    var list = vehicles(records);
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function entriesOfVehicle(records, vehicleId) {
    return live(records).filter(function (r) {
      return r.vehicleId === vehicleId && ENTRY_TYPES.indexOf(r.type) >= 0;
    });
  }

  function entriesOfType(records, vehicleId, type) {
    return live(records).filter(function (r) {
      return r.vehicleId === vehicleId && r.type === type;
    });
  }

  // A service visit holds one or more items (e.g. Air filter $14 + Oil change $45)
  // and an optional discount; the legacy flat `cost` field still works.
  function serviceTotal(r) {
    if (!r) return 0;
    var sum = 0;
    if (Array.isArray(r.items) && r.items.length) {
      r.items.forEach(function (it) { sum += Number(it && it.cost) || 0; });
    } else {
      sum = Number(r.cost) || 0;
    }
    return Math.max(0, sum - (Number(r.discount) || 0));
  }

  function serviceSummary(r) {
    if (Array.isArray(r.items) && r.items.length) {
      var names = [];
      r.items.forEach(function (it) { if (it && it.name) names.push(String(it.name)); });
      return names.length ? names.join(', ') : 'Service';
    }
    return r.serviceType || 'Service';
  }

  function recordAmount(r) {
    if (!r) return 0;
    if (r.type === 'service') return serviceTotal(r);
    return Number(r.amount) || 0;
  }

  function odoOf(r) {
    var v = Number(r && r.odometer);
    return isFinite(v) && v > 0 ? v : null;
  }

  // Latest odometer reading known for a vehicle.
  function latestOdometer(records, vehicle) {
    var max = Number(vehicle && vehicle.initialOdometer) || 0;
    entriesOfVehicle(records, vehicle.id).forEach(function (r) {
      var v = odoOf(r);
      if (v != null && v > max) max = v;
    });
    return max;
  }

  // Odometer where tracking starts: initial reading, else the earliest logged reading.
  function startingOdometer(records, vehicle) {
    var init = Number(vehicle && vehicle.initialOdometer) || 0;
    if (init > 0) return init;
    var min = null;
    entriesOfVehicle(records, vehicle.id).forEach(function (r) {
      var v = odoOf(r);
      if (v != null && (min == null || v < min)) min = v;
    });
    return min == null ? 0 : min;
  }

  function distanceUnit(vehicle) { return vehicle && vehicle.distanceUnit === 'mi' ? 'mi' : 'km'; }

  // All entries (services, costs, income) sorted newest first.
  function timeline(records, vehicleId) {
    return entriesOfVehicle(records, vehicleId).slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || '')) ||
        (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0) ||
        String(a.id).localeCompare(String(b.id));
    });
  }

  // ---------- reports ----------

  function inRange(date, from, to) {
    if (!date) return false;
    if (from && date < from) return false;
    if (to && date > to) return false;
    return true;
  }

  function totals(records, vehicleId, from, to) {
    var sums = { services: 0, expenses: 0, income: 0 };
    live(records).forEach(function (r) {
      if (ENTRY_TYPES.indexOf(r.type) < 0) return;
      if (vehicleId && r.vehicleId !== vehicleId) return;
      if (!inRange(r.date, from, to)) return;
      var amt = recordAmount(r);
      if (r.type === 'service') sums.services += amt;
      else if (r.type === 'expense') sums.expenses += amt;
      else if (r.type === 'income') sums.income += amt;
    });
    sums.cost = sums.services + sums.expenses;
    sums.balance = sums.income - sums.cost;
    return sums;
  }

  function maxOdometerUpTo(records, vehicle, toDate) {
    var max = startingOdometer(records, vehicle);
    entriesOfVehicle(records, vehicle.id).forEach(function (r) {
      if (toDate && r.date && r.date > toDate) return;
      var v = odoOf(r);
      if (v != null && v > max) max = v;
    });
    return max;
  }

  // Distance covered inside a date window, derived from odometer readings.
  function distanceInPeriod(records, vehicle, from, to) {
    var before = startingOdometer(records, vehicle);
    if (from) {
      entriesOfVehicle(records, vehicle.id).forEach(function (r) {
        if (r.date && r.date < from) {
          var v = odoOf(r);
          if (v != null && v > before) before = v;
        }
      });
    }
    var end = maxOdometerUpTo(records, vehicle, to);
    return Math.max(0, end - before);
  }

  function earliestEntryDate(records, vehicleId) {
    var min = null;
    entriesOfVehicle(records, vehicleId).forEach(function (r) {
      if (r.date && (min == null || r.date < min)) min = r.date;
    });
    return min;
  }

  // Date window of a report preset: 'month' | 'quarter' | 'year' | 'all'.
  function periodBounds(preset, today, earliestDate) {
    today = today || todayISO();
    var from, to = today;
    if (preset === 'month') from = firstOfMonth(today);
    else if (preset === 'quarter') from = addMonthsISO(firstOfMonth(today), -2);
    else if (preset === 'year') from = today.slice(0, 4) + '-01-01';
    else { from = earliestDate || today; }
    return { preset: preset, from: from, to: to, days: Math.max(1, daysBetween(from, to) + 1) };
  }

  // Monthly buckets for the last `count` months ending with today's month.
  function monthTotals(records, vehicleId, count, today) {
    var p = parseISO(today || todayISO());
    var buckets = [];
    var index = {};
    for (var i = count - 1; i >= 0; i--) {
      var total = p.y * 12 + (p.m - 1) - i;
      var y = Math.floor(total / 12);
      var m = (total % 12) + 1;
      var key = y + '-' + pad2(m);
      var b = { key: key, label: MONTHS[m - 1], year: y, services: 0, expenses: 0, income: 0, cost: 0, balance: 0 };
      buckets.push(b);
      index[key] = b;
    }
    live(records).forEach(function (r) {
      if (ENTRY_TYPES.indexOf(r.type) < 0) return;
      if (vehicleId && r.vehicleId !== vehicleId) return;
      if (!r.date) return;
      var b = index[String(r.date).slice(0, 7)];
      if (!b) return;
      var amt = recordAmount(r);
      if (r.type === 'service') b.services += amt;
      else if (r.type === 'expense') b.expenses += amt;
      else if (r.type === 'income') b.income += amt;
    });
    buckets.forEach(function (b) {
      b.cost = b.services + b.expenses;
      b.balance = b.income - b.cost;
    });
    return buckets;
  }

  function categoryBreakdown(records, vehicleId, from, to) {
    var services = 0;
    var byCat = {};
    live(records).forEach(function (r) {
      if (vehicleId && r.vehicleId !== vehicleId) return;
      if (!inRange(r.date, from, to)) return;
      if (r.type === 'service') services += recordAmount(r);
      else if (r.type === 'expense') {
        var cat = r.category || 'Other';
        byCat[cat] = (byCat[cat] || 0) + recordAmount(r);
      }
    });
    var out = [{ name: 'Services', amount: services }];
    Object.keys(byCat).forEach(function (k) { out.push({ name: k, amount: byCat[k] }); });
    return out.filter(function (x) { return x.amount > 0; }).sort(function (a, b) { return b.amount - a.amount; });
  }

  // ---------- reminders ----------

  function reminderStatus(rem, vehicle, currentOdo, today) {
    today = today || todayISO();
    if (rem.active === false) return { state: 'done', label: 'Done', reasons: [], overdue: false };
    var reasons = [];
    var overdue = false, soon = false;
    if (rem.dueDate) {
      var days = daysBetween(today, rem.dueDate);
      if (days < 0) { overdue = true; reasons.push(Math.abs(days) + ' ' + (Math.abs(days) === 1 ? 'day' : 'days') + ' overdue'); }
      else if (days === 0) { soon = true; reasons.push('due today'); }
      else { if (days <= 30) soon = true; reasons.push('in ' + days + ' ' + (days === 1 ? 'day' : 'days')); }
    }
    if (rem.dueOdometer) {
      var unit = distanceUnit(vehicle);
      var left = Number(rem.dueOdometer) - (Number(currentOdo) || 0);
      var soonLimit = unit === 'mi' ? 300 : 500;
      if (left < 0) { overdue = true; reasons.push(group(Math.abs(left), 0) + ' ' + unit + ' overdue'); }
      else if (left === 0) { soon = true; reasons.push('due now'); }
      else { if (left <= soonLimit) soon = true; reasons.push('in ' + group(left, 0) + ' ' + unit); }
    }
    var state = overdue ? 'overdue' : (soon ? 'soon' : 'ok');
    if (!reasons.length) reasons.push('No trigger set');
    return {
      state: state,
      label: state === 'overdue' ? 'Overdue' : state === 'soon' ? 'Due soon' : 'Scheduled',
      reasons: reasons,
      overdue: overdue
    };
  }

  // New fields after marking a reminder done: advance recurring triggers, archive one-shots.
  function completedFields(rem, today, currentOdo) {
    today = today || todayISO();
    var out = { lastDoneAt: today };
    var recurring = false;
    if (Number(rem.repeatMonths) > 0 && rem.dueDate) {
      recurring = true;
      // Anchor on the original due date so clamped months (Jan 31 -> Feb 28) do not drift.
      var k = 1, guard = 0, next = rem.dueDate;
      var stepMonths = Number(rem.repeatMonths);
      while (guard++ < 240) {
        next = addMonthsISO(rem.dueDate, stepMonths * k);
        if (next > today) break;
        k++;
      }
      out.dueDate = next;
    }
    if (Number(rem.repeatKm) > 0 && rem.dueOdometer) {
      recurring = true;
      var nextOdo = Number(rem.dueOdometer);
      var step = Number(rem.repeatKm);
      var guard2 = 0;
      while (nextOdo <= (Number(currentOdo) || 0) && guard2++ < 400) nextOdo += step;
      out.dueOdometer = nextOdo;
    }
    if (!recurring) out.active = false;
    return out;
  }

  function activeReminders(records, vehicleId) {
    return ofType(records, 'reminder', vehicleId).filter(function (r) { return r.active !== false; });
  }

  function sortReminders(records, vehicle, today) {
    var cur = vehicle ? latestOdometer(records, vehicle) : 0;
    var rank = { overdue: 0, soon: 1, ok: 2 };
    return activeReminders(records, vehicle && vehicle.id).map(function (r) {
      return { reminder: r, status: reminderStatus(r, vehicle, cur, today) };
    }).sort(function (a, b) {
      var d = rank[a.status.state] - rank[b.status.state];
      if (d !== 0) return d;
      return String(a.reminder.dueDate || '9999').localeCompare(String(b.reminder.dueDate || '9999')) ||
        (Number(a.reminder.dueOdometer) || 0) - (Number(b.reminder.dueOdometer) || 0);
    });
  }

  // ---------- formatting ----------

  function group(n, digits) {
    if (n == null || !isFinite(n)) return '–';
    var d = digits == null ? 0 : digits;
    var neg = n < 0;
    var fixed = Math.abs(n).toFixed(d);
    var parts = fixed.split('.');
    var int = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + int + (parts[1] ? '.' + parts[1] : '');
  }

  function currencyByCode(code) {
    var up = String(code || '').trim().toUpperCase();
    for (var i = 0; i < CURRENCIES.length; i++) if (CURRENCIES[i].code === up) return CURRENCIES[i];
    return null;
  }

  // Accepts a currency code ('PHP'), a symbol saved before the picker existed ('₱', '$', 'R$'),
  // or a short custom literal; returns a known code where one matches.
  function normalizeCurrency(value) {
    var raw = String(value == null ? '' : value).trim();
    if (!raw) return DEFAULT_CURRENCY;
    var byCode = currencyByCode(raw);
    if (byCode) return byCode.code;
    for (var i = 0; i < CURRENCIES.length; i++) {
      if (CURRENCIES[i].symbol === raw) return CURRENCIES[i].code;
    }
    return raw.slice(0, 4);
  }

  function currencySymbol(code) {
    var c = currencyByCode(code);
    if (c) return c.symbol;
    var raw = String(code == null ? '' : code).trim();
    if (!raw) return currencyByCode(DEFAULT_CURRENCY).symbol;
    return raw; // custom literal symbol kept from older data
  }

  function currencyName(code) {
    var c = currencyByCode(code);
    return c ? c.name : '';
  }

  function money(n, symbol) {
    if (symbol == null || symbol === '') symbol = '₱';
    if (n == null || !isFinite(n)) return symbol + '0.00';
    return (n < 0 ? '-' : '') + symbol + group(Math.abs(n), 2);
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    var p = parseISO(iso);
    if (!p.y || !p.m || !p.d) return String(iso);
    return p.d + ' ' + MONTHS[p.m - 1] + ' ' + p.y;
  }

  function monthKeyLabel(isoMonth) {
    var p = String(isoMonth || '').split('-');
    return (MONTHS[(parseInt(p[1], 10) || 1) - 1] || '') + ' ' + (p[0] || '');
  }

  // Accepts both "1,234.5" and comma-decimal entry from numeric keyboards ("68,2").
  function parseNum(v) {
    if (typeof v === 'number') return isFinite(v) ? v : NaN;
    var s = String(v == null ? '' : v).trim();
    if (s === '') return NaN;
    var lastComma = s.lastIndexOf(','), lastDot = s.lastIndexOf('.');
    if (lastComma >= 0 && lastDot >= 0) {
      if (lastComma > lastDot) {
        var dec = s.slice(lastComma + 1).replace(/[.,]/g, '');
        s = s.slice(0, lastComma).replace(/[.,]/g, '') + '.' + dec;
      } else {
        s = s.replace(/,/g, '');
      }
    } else if (lastComma >= 0) {
      var parts = s.split(',');
      var whole = parts[0].replace(/^[+-]/, '');
      if (parts.length === 2 && (parts[1].length !== 3 || whole === '0' || whole === '')) {
        s = parts[0] + '.' + parts[1];
      } else {
        s = s.replace(/,/g, '');
      }
    }
    var n = Number(s);
    return isFinite(n) ? n : NaN;
  }

  // ---------- report export (CSV + PDF) ----------
  // One model feeds both formats so the spreadsheet and the printable PDF
  // always show the same period, totals and rows. The PDF is built from
  // scratch with the standard Helvetica fonts and only ASCII bytes (Latin-1
  // text is written as octal escapes), so it can cross the Android bridge as a
  // plain string and still be a valid PDF file.

  var PDF_CHAR_MAP = {
    '\u00a0': ' ',
    '\u2013': '-',
    '\u2014': '-',
    '\u2018': "'",
    '\u2019': "'",
    '\u201c': '"',
    '\u201d': '"',
    '\u2022': '-',
    '\u2026': '...',
    '\u2192': '->',
    '\u20ac': 'EUR',
    '\u20b1': 'PHP'
  };

  function exportFixed(n, digits) {
    if (n == null || !isFinite(n)) return '';
    return Number(n).toFixed(digits == null ? 2 : digits);
  }

  function exportTrim(n, digits) {
    if (n == null || !isFinite(n)) return '';
    var s = Number(n).toFixed(digits == null ? 2 : digits);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s;
  }

  function exportVehicleLine(v) {
    var parts = [];
    if (v && (v.make || v.model)) parts.push([v.make, v.model].filter(Boolean).join(' '));
    if (v && v.year) parts.push(String(v.year));
    if (v && v.plate) parts.push(String(v.plate));
    return parts.join(' ');
  }

  function csvCell(v) {
    var s = v == null ? '' : String(v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function reportExportData(records, vehicle, from, to, currencyCode) {
    records = records || [];
    vehicle = vehicle || {};
    from = from || '';
    to = to || '';
    var code = normalizeCurrency(currencyCode || DEFAULT_CURRENCY);
    var unit = distanceUnit(vehicle);
    var fromBound = from || null;
    var toBound = to || null;
    var days = Math.max(1, from && to ? daysBetween(from, to) + 1 : 1);
    var T = totals(records, vehicle.id, fromBound, toBound);
    var dist = distanceInPeriod(records, vehicle, fromBound, toBound);
    var entries = timeline(records, vehicle.id)
      .filter(function (r) { return inRange(r.date, fromBound, toBound); })
      .map(function (r) {
        var kind = r.type === 'service' ? 'Service' : (r.type === 'income' ? 'Earnings' : 'Cost');
        var category, description = '';
        var volume = null, price = null, station = '';
        if (r.type === 'service') {
          category = serviceSummary(r);
          description = [r.title, r.place].filter(Boolean).join(' - ');
        } else if (r.type === 'income') {
          category = r.source || 'Earnings';
        } else {
          category = r.category || 'Cost';
          if (category === 'Fuel') {
            volume = Number(r.volume) > 0 ? Number(r.volume) : null;
            price = Number(r.pricePerUnit) > 0 ? Number(r.pricePerUnit) : null;
            station = String(r.station || '').trim();
            description = r.fuelType || (volume != null ? (isFullFill(r) ? 'Full tank' : 'Partial fill') : '');
          }
        }
        return {
          date: r.date || '',
          kind: kind,
          category: category || '',
          description: description || '',
          amount: recordAmount(r),
          odometer: odoOf(r) || '',
          volume: volume,
          pricePerUnit: price,
          station: station,
          notes: r.notes || ''
        };
      });
    return {
      vehicle: { id: vehicle.id || '', name: vehicle.name || 'Vehicle', line: exportVehicleLine(vehicle), unit: unit },
      from: from,
      to: to,
      days: days,
      currency: code,
      currencySymbol: currencySymbol(code),
      totals: T,
      distance: dist,
      perDay: { cost: T.cost / days, income: T.income / days, balance: T.balance / days },
      perDistance: {
        cost: dist > 0 ? T.cost / dist : null,
        income: dist > 0 ? T.income / dist : null,
        balance: dist > 0 ? T.balance / dist : null
      },
      categories: categoryBreakdown(records, vehicle.id, fromBound, toBound),
      entries: entries
    };
  }

  function reportCsv(records, vehicle, from, to, currencyCode) {
    var d = reportExportData(records, vehicle, from, to, currencyCode);
    var rows = [];
    rows.push(['Glovesky report']);
    rows.push(['Vehicle', d.vehicle.name]);
    if (d.vehicle.line) rows.push(['Vehicle details', d.vehicle.line]);
    rows.push(['Period', d.from, d.to]);
    rows.push(['Currency', d.currency, d.currencySymbol]);
    rows.push(['Distance (' + d.vehicle.unit + ')', exportTrim(d.distance, 2)]);
    rows.push(['Services cost', exportFixed(d.totals.services, 2)]);
    rows.push(['Other costs', exportFixed(d.totals.expenses, 2)]);
    rows.push(['Total cost', exportFixed(d.totals.cost, 2)]);
    rows.push(['Earnings', exportFixed(d.totals.income, 2)]);
    rows.push(['Balance', exportFixed(d.totals.balance, 2)]);
    rows.push(['Cost per day', exportFixed(d.perDay.cost, 2)]);
    rows.push(['Balance per day', exportFixed(d.perDay.balance, 2)]);
    rows.push(['Cost per ' + d.vehicle.unit, d.perDistance.cost == null ? '' : exportFixed(d.perDistance.cost, 2)]);
    rows.push(['Earnings per ' + d.vehicle.unit, d.perDistance.income == null ? '' : exportFixed(d.perDistance.income, 2)]);
    rows.push(['Balance per ' + d.vehicle.unit, d.perDistance.balance == null ? '' : exportFixed(d.perDistance.balance, 2)]);
    rows.push([]);
    rows.push(['Date', 'Type', 'Category', 'Description', 'Amount', 'Odometer (' + d.vehicle.unit + ')', 'Volume (L)', 'Price per L', 'Station', 'Notes']);
    d.entries.forEach(function (e) {
      rows.push([
        e.date, e.kind, e.category, e.description, exportFixed(e.amount, 2),
        e.odometer === '' ? '' : exportTrim(e.odometer, 2),
        e.volume == null ? '' : exportTrim(e.volume, 3),
        e.pricePerUnit == null ? '' : exportFixed(e.pricePerUnit, 3),
        e.station, e.notes
      ]);
    });
    return '\uFEFF' + rows.map(function (row) { return row.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }

  function pdfAsciiText(s) {
    s = String(s == null ? '' : s);
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (PDF_CHAR_MAP[ch] != null) { out += PDF_CHAR_MAP[ch]; continue; }
      var code = s.charCodeAt(i);
      if (code === 9 || code === 10 || code === 13) out += ' ';
      else if ((code >= 32 && code <= 126) || (code >= 160 && code <= 255)) out += ch;
      else out += '?';
    }
    return out;
  }

  function pdfLit(s) {
    var a = pdfAsciiText(s);
    var out = '';
    for (var i = 0; i < a.length; i++) {
      var ch = a.charAt(i);
      var code = a.charCodeAt(i);
      if (ch === '(' || ch === ')' || ch === '\\') out += '\\' + ch;
      else if (code >= 160) out += '\\' + ('000' + code.toString(8)).slice(-3);
      else out += ch;
    }
    return out;
  }

  function pdfNum(v) {
    if (!isFinite(v)) return '0';
    return String(Math.round(v * 100) / 100);
  }

  function pdfWrap(s, size, bold, maxWidth, maxLines) {
    var text = pdfAsciiText(s).replace(/\s+/g, ' ').trim();
    if (!text) return [''];
    var avg = size * (bold ? 0.56 : 0.52);
    var maxChars = Math.max(4, Math.floor(maxWidth / avg));
    var limit = maxLines || 99;
    var lines = [];
    var rest = text;
    while (rest.length > maxChars && lines.length < limit) {
      var cut = rest.lastIndexOf(' ', maxChars);
      if (cut <= 0) cut = maxChars;
      lines.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (lines.length >= limit) {
      if (rest) {
        var last = lines[lines.length - 1];
        var room = Math.max(1, maxChars - 3);
        lines[lines.length - 1] = (last.length > room ? last.slice(0, room) : last) + '...';
      }
      return lines;
    }
    if (rest) lines.push(rest);
    return lines;
  }

  // GLVSKY wordmark (the same strokes as the app's SVG logo) in viewBox units
  // 0 0 200 62, pre-converted to lines and cubic Beziers so the PDF can draw
  // it as crisp vector artwork with no embedded font or image. The glovebox
  // mark beside it has an open compartment and a drop-down door.
  var WORDMARK_PATH = [
    ['M', 25.31, 17.83], ['C', 21.3, 12.5, 15.01, 11.68, 10.29, 15.86], ['C', 5.57, 20.05, 3.73, 28.08, 5.91, 35.05], ['C', 8.08, 42.01, 13.65, 45.97, 19.22, 44.5], ['C', 24.79, 43.03, 28.8, 36.54, 28.8, 29], ['L', 16.3, 29],
    ['M', 44.2, 10], ['L', 44.2, 44.4], ['L', 59.6, 44.4],
    ['M', 71.48, 5.5], ['L', 81.68, 44.5], ['L', 91.88, 5.5],
    ['M', 81.68, 44.5], ['L', 81.68, 57],
    ['M', 71.08, 5.8], ['L', 65.98, 4.2], ['M', 92.28, 5.8], ['L', 97.18, 4.2],
    ['M', 85.38, 44.5], ['C', 85.38, 42.46, 83.72, 40.8, 81.68, 40.8], ['C', 79.63, 40.8, 77.98, 42.46, 77.98, 44.5], ['C', 77.98, 46.54, 79.63, 48.2, 81.68, 48.2], ['C', 83.72, 48.2, 85.38, 46.54, 85.38, 44.5],
    ['M', 128.03, 15.8], ['C', 125.81, 12.6, 122.47, 13, 119.69, 13], ['C', 115.23, 13, 109.3, 14.6, 109.3, 18.8], ['C', 109.3, 23.8, 114.49, 25.8, 119.5, 29], ['C', 124.51, 32.2, 129.7, 34.2, 129.7, 39.2], ['C', 129.7, 43.4, 123.77, 45, 119.31, 45], ['C', 116.53, 45, 113.19, 45.4, 110.97, 42.2],
    ['M', 145.5, 10], ['L', 145.5, 48],
    ['M', 161, 12.3], ['L', 147.1, 29], ['L', 161, 45.7],
    ['M', 176.35, 11.8], ['L', 185.85, 28.2], ['L', 195.35, 11.8], ['M', 185.85, 28.2], ['L', 185.85, 48]
  ];

  function reportPdf(records, vehicle, from, to, currencyCode) {
    var d = reportExportData(records, vehicle, from, to, currencyCode);
    var unit = d.vehicle.unit;
    var PAGE_W = 595, PAGE_H = 842, M = 44, RIGHT = PAGE_W - M, BOTTOM = 54;
    var INK = [0.067, 0.075, 0.10], MUTED = [0.42, 0.43, 0.47], LINE = [0.87, 0.88, 0.90], SOFT = [0.965, 0.968, 0.975];
    var JADE = [0.043, 0.431, 0.322], JADE_FILL = [0.055, 0.624, 0.463], JADE_SOFT = [0.925, 0.972, 0.957];
    var AMBER = [0.541, 0.353, 0.024], AMBER_FILL = [0.788, 0.541, 0.086], AMBER_SOFT = [0.980, 0.952, 0.892];
    var SCARLET = [0.702, 0.149, 0.118], SCARLET_SOFT = [0.984, 0.935, 0.925];
    var WHITE = [1, 1, 1];
    var K = 0.5522847498;
    var pages = [];

    function moneyPdf(n) { return d.currency + ' ' + group(Number(n) || 0, 2); }
    function moneyMaybe(n) { return n == null ? '-' : moneyPdf(n); }
    function textW(str, size, bold) {
      return pdfAsciiText(str).length * size * (bold ? 0.56 : 0.52);
    }
    function emit(p, s) { p.cmds.push(s); }
    function color(rgb) { return rgb.map(pdfNum).join(' ') + ' rg'; }
    function strokeColor(rgb) { return rgb.map(pdfNum).join(' ') + ' RG'; }
    function fillRect(p, x, y, w, h, rgb) {
      emit(p, color(rgb) + ' ' + pdfNum(x) + ' ' + pdfNum(y) + ' ' + pdfNum(w) + ' ' + pdfNum(h) + ' re f');
    }
    function fillRoundRect(p, x, y, w, h, r, rgb) {
      var rr = Math.min(r, w / 2, h / 2);
      if (rr <= 0) { fillRect(p, x, y, w, h, rgb); return; }
      var k = K * rr;
      var path = pdfNum(x + rr) + ' ' + pdfNum(y) + ' m ' +
        pdfNum(x + w - rr) + ' ' + pdfNum(y) + ' l ' +
        pdfNum(x + w - rr + k) + ' ' + pdfNum(y) + ' ' + pdfNum(x + w) + ' ' + pdfNum(y + rr - k) + ' ' + pdfNum(x + w) + ' ' + pdfNum(y + rr) + ' c ' +
        pdfNum(x + w) + ' ' + pdfNum(y + h - rr) + ' l ' +
        pdfNum(x + w) + ' ' + pdfNum(y + h - rr + k) + ' ' + pdfNum(x + w - rr + k) + ' ' + pdfNum(y + h) + ' ' + pdfNum(x + w - rr) + ' ' + pdfNum(y + h) + ' c ' +
        pdfNum(x + rr) + ' ' + pdfNum(y + h) + ' l ' +
        pdfNum(x + rr - k) + ' ' + pdfNum(y + h) + ' ' + pdfNum(x) + ' ' + pdfNum(y + h - rr + k) + ' ' + pdfNum(x) + ' ' + pdfNum(y + h - rr) + ' c ' +
        pdfNum(x) + ' ' + pdfNum(y + rr) + ' l ' +
        pdfNum(x) + ' ' + pdfNum(y + rr - k) + ' ' + pdfNum(x + rr - k) + ' ' + pdfNum(y) + ' ' + pdfNum(x + rr) + ' ' + pdfNum(y) + ' c h';
      emit(p, color(rgb) + ' ' + path + ' f');
    }
    function strokeLine(p, x1, y1, x2, y2, rgb, w) {
      emit(p, (w || 0.5) + ' w ' + strokeColor(rgb) + ' ' + pdfNum(x1) + ' ' + pdfNum(y1) + ' m ' + pdfNum(x2) + ' ' + pdfNum(y2) + ' l S');
    }
    function drawBrandMark(p, x, topY, box, ink, red) {
      var s = box / 40;
      function X(v) { return x + v * s; }
      function Y(v) { return topY - v * s; }
      function RR(x1, y1, x2, y2, r, rgb) {
        fillRoundRect(p, X(x1), Y(y2), (x2 - x1) * s, (y2 - y1) * s, r * s, rgb);
      }
      var TILE = [0.09, 0.098, 0.114];
      var CREAM = [0.945, 0.933, 0.902];
      var CREAM_SH = [0.788, 0.769, 0.729];
      var RIM = [0.361, 0.376, 0.408];
      var CAVITY = [0.082, 0.094, 0.11];
      var FLOOR = [0.125, 0.141, 0.165];
      var GAP = [0.027, 0.031, 0.039];
      var LATCH = [0.125, 0.137, 0.161];
      var WRENCH = [0.627, 0.647, 0.682];
      RR(1, 1, 39, 39, 9, TILE);
      RR(4.3, 8, 35.7, 23.6, 2.5, CREAM);
      RR(5.2, 21.4, 34.8, 23.4, 0.9, CREAM_SH);
      RR(7.8, 10.9, 32.2, 20.5, 2.2, RIM);
      RR(8.5, 11.4, 31.5, 19.6, 1.6, CAVITY);
      RR(9.4, 17.4, 30.6, 18.8, 0.5, FLOOR);
      function pt(px, py) { return pdfNum(X(px)) + ' ' + pdfNum(Y(py)) + ' '; }
      var wrench = pt(14.1, 13.7) + 'm ' + pt(11, 12.7) + 'l ' + pt(9.6, 15.5) + 'l ' +
        pt(11, 18.3) + 'l ' + pt(14.1, 17.3) + 'l ' +
        pt(14.1, 15.5) + 'm ' + pt(25.3, 15.5) + 'l ';
      var gx = X(27.4), gy = Y(15.5), gr = 2.15 * s, gk = K * gr;
      wrench += pdfNum(gx + gr) + ' ' + pdfNum(gy) + ' m ' +
        pdfNum(gx + gr) + ' ' + pdfNum(gy + gk) + ' ' + pdfNum(gx + gk) + ' ' + pdfNum(gy + gr) + ' ' + pdfNum(gx) + ' ' + pdfNum(gy + gr) + ' c ' +
        pdfNum(gx - gk) + ' ' + pdfNum(gy + gr) + ' ' + pdfNum(gx - gr) + ' ' + pdfNum(gy + gk) + ' ' + pdfNum(gx - gr) + ' ' + pdfNum(gy) + ' c ' +
        pdfNum(gx - gr) + ' ' + pdfNum(gy - gk) + ' ' + pdfNum(gx - gk) + ' ' + pdfNum(gy - gr) + ' ' + pdfNum(gx) + ' ' + pdfNum(gy - gr) + ' c ' +
        pdfNum(gx + gk) + ' ' + pdfNum(gy - gr) + ' ' + pdfNum(gx + gr) + ' ' + pdfNum(gy - gk) + ' ' + pdfNum(gx + gr) + ' ' + pdfNum(gy) + ' c h';
      emit(p, 'q ' + pdfNum(1.75 * s) + ' w ' + strokeColor(WRENCH) + ' 1 J 1 j ' + wrench + 'S Q');
      RR(16.2, 8.55, 23.8, 10.35, 0.7, red);
      RR(4.8, 23.8, 35.2, 25.5, 0.5, GAP);
      RR(3.6, 24.8, 36.4, 33.7, 2.6, CREAM);
      RR(4.2, 31.4, 35.8, 33.2, 0.6, CREAM_SH);
      RR(15.4, 27.2, 24.6, 31.4, 1.1, LATCH);
      RR(17.5, 28.35, 22.5, 30.35, 0.6, red);
    }
    function drawLogo(p, x, topY, height, rgb) {
      var red = [0.824, 0.251, 0.184];
      drawBrandMark(p, x, topY, height, rgb, red);
      var wx = x + height + height * 7 / 22;
      var s = height / 62;
      var path = '';
      for (var i = 0; i < WORDMARK_PATH.length; i++) {
        var c = WORDMARK_PATH[i];
        var px = function (v) { return pdfNum(wx + v * s); };
        var py = function (v) { return pdfNum(topY - v * s); };
        if (c[0] === 'M') path += px(c[1]) + ' ' + py(c[2]) + ' m ';
        else if (c[0] === 'L') path += px(c[1]) + ' ' + py(c[2]) + ' l ';
        else path += px(c[1]) + ' ' + py(c[2]) + ' ' + px(c[3]) + ' ' + py(c[4]) + ' ' + px(c[5]) + ' ' + py(c[6]) + ' c ';
      }
      emit(p, 'q ' + pdfNum(7.2 * s) + ' w ' + strokeColor(rgb) + ' 0 J 1 j ' + path + 'S Q');
    }
    function draw(p, x, y, size, bold, str, rgb, alignRight) {
      var clean = pdfAsciiText(str);
      if (!clean) return;
      var tx = alignRight ? x - textW(str, size, bold) : x;
      emit(p, 'BT /' + (bold ? 'F2' : 'F1') + ' ' + pdfNum(size) + ' Tf ' + color(rgb || INK) + ' ' + pdfNum(tx) + ' ' + pdfNum(y) + ' Td (' + pdfLit(str) + ') Tj ET');
    }
    function drawHeading(p, x, y, str) {
      fillRoundRect(p, x, y - 2, 3.2, 12, 1.6, JADE_FILL);
      draw(p, x + 9, y, 10, true, str, INK);
    }
    function newPage(continuation) {
      var p = { cmds: [] };
      pages.push(p);
      if (continuation) {
        drawLogo(p, M, PAGE_H - 26, 13, INK);
        draw(p, RIGHT, PAGE_H - 37, 7.5, false, 'Vehicle report - ' + d.vehicle.name, MUTED, true);
        strokeLine(p, M, PAGE_H - 44, RIGHT, PAGE_H - 44, LINE, 0.5);
      }
      return p;
    }

    var periodLabel = d.from || d.to
      ? (d.from === d.to ? fmtDate(d.from) : fmtDate(d.from) + ' - ' + fmtDate(d.to))
      : 'All time';

    var page = newPage();
    drawLogo(page, M, PAGE_H - 34, 22, INK);
    draw(page, RIGHT, PAGE_H - 47, 8.2, true, 'VEHICLE REPORT', JADE, true);
    draw(page, RIGHT, PAGE_H - 61, 8, false, periodLabel + '  -  ' + d.days + (d.days === 1 ? ' day' : ' days'), MUTED, true);
    strokeLine(page, M, PAGE_H - 78, RIGHT, PAGE_H - 78, LINE, 0.75);
    strokeLine(page, M, PAGE_H - 78, M + 52, PAGE_H - 78, JADE_FILL, 2.2);
    var y = PAGE_H - 104;
    draw(page, M, y, 21, true, d.vehicle.name, INK);
    y -= 15;
    if (d.vehicle.line) {
      draw(page, M, y, 9, false, d.vehicle.line, MUTED);
      y -= 14;
    }
    y -= 4;

    var gap = 10;
    var bw = (RIGHT - M - gap * 3) / 4;
    var bh = 60;
    var balNeg = d.totals.balance < 0;
    var boxes = [
      { label: 'COST', value: moneyPdf(d.totals.cost), sub: moneyPdf(d.perDay.cost) + ' / day', bg: AMBER_SOFT, ink: AMBER, accent: AMBER_FILL },
      { label: 'EARNINGS', value: moneyPdf(d.totals.income), sub: moneyPdf(d.perDay.income) + ' / day', bg: JADE_SOFT, ink: JADE, accent: JADE_FILL },
      { label: 'BALANCE', value: moneyPdf(d.totals.balance), sub: moneyPdf(d.perDay.balance) + ' / day', bg: balNeg ? SCARLET_SOFT : SOFT, ink: balNeg ? SCARLET : INK, accent: balNeg ? SCARLET : [0.55, 0.56, 0.61] },
      { label: 'DISTANCE', value: group(d.distance, 0) + ' ' + unit, sub: d.perDistance.cost == null ? '-' : moneyPdf(d.perDistance.cost) + ' / ' + unit, bg: SOFT, ink: INK, accent: MUTED }
    ];
    boxes.forEach(function (b, i) {
      var x = M + i * (bw + gap);
      fillRoundRect(page, x, y - bh, bw, bh, 8, b.bg);
      fillRoundRect(page, x + 10, y - 12, 22, 3, 1.5, b.accent);
      draw(page, x + 10, y - 25, 6.5, true, b.label, b.ink);
      draw(page, x + 10, y - 40, 11, true, b.value, b.ink);
      draw(page, x + 10, y - 51, 6.6, false, b.sub, MUTED);
    });
    y -= bh + 16;

    var rx = M;
    draw(page, rx, y, 8, true, 'Per ' + unit, MUTED);
    rx += textW('Per ' + unit, 8, true) + 12;
    function rate(label, val, rgb) {
      draw(page, rx, y, 8, false, label, MUTED);
      rx += textW(label, 8, false) + 4;
      draw(page, rx, y, 8, true, val, rgb);
      rx += textW(val, 8, true) + 14;
    }
    rate('cost ', moneyMaybe(d.perDistance.cost), AMBER);
    rate('earnings ', moneyMaybe(d.perDistance.income), JADE);
    rate('balance ', moneyMaybe(d.perDistance.balance), balNeg ? SCARLET : INK);
    y -= 22;

    if (d.categories.length) {
      drawHeading(page, M, y, 'Where the cost went');
      y -= 16;
      var maxAmt = d.categories[0].amount || 1;
      d.categories.forEach(function (c) {
        if (y < BOTTOM + 34) {
          page = newPage(true);
          y = PAGE_H - 62;
          drawHeading(page, M, y, 'Where the cost went (continued)');
          y -= 16;
        }
        draw(page, M, y, 8, false, c.name, INK);
        draw(page, RIGHT, y, 8, true, moneyPdf(c.amount), INK, true);
        var barW = RIGHT - M;
        var pct = Math.max(0.015, Math.min(1, c.amount / maxAmt));
        fillRoundRect(page, M, y - 7, barW, 4, 2, LINE);
        fillRoundRect(page, M, y - 7, barW * pct, 4, 2, JADE_FILL);
        y -= 17;
      });
      y -= 8;
    }

    function tableHeader(p, yy) {
      fillRoundRect(p, M, yy - 5, RIGHT - M, 17, 4, INK);
      draw(p, 48, yy + 1, 6.6, true, 'DATE', WHITE);
      draw(p, 104, yy + 1, 6.6, true, 'TYPE', WHITE);
      draw(p, 150, yy + 1, 6.6, true, 'DETAILS', WHITE);
      draw(p, 402, yy + 1, 6.6, true, 'ODO', WHITE, true);
      draw(p, 547, yy + 1, 6.6, true, 'AMOUNT', WHITE, true);
      return yy - 18;
    }

    if (y < BOTTOM + 82) {
      page = newPage(true);
      y = PAGE_H - 62;
    }
    drawHeading(page, M, y, 'Entries');
    draw(page, RIGHT, y, 8, false, d.entries.length + (d.entries.length === 1 ? ' entry' : ' entries') + ' in this period', MUTED, true);
    y -= 16;
    y = tableHeader(page, y);
    if (!d.entries.length) {
      draw(page, M, y - 2, 8.5, false, 'No entries in this period.', MUTED);
      y -= 20;
    }
    d.entries.forEach(function (e) {
      var detail = [];
      if (e.category) detail.push(e.category);
      if (e.description) detail.push(e.description);
      if (e.station) detail.push('Station ' + e.station);
      if (e.volume != null) detail.push(exportTrim(e.volume, 3) + ' L' + (e.pricePerUnit != null ? ' @ ' + exportTrim(e.pricePerUnit, 3) + '/L' : ''));
      if (e.notes) detail.push(e.notes);
      var lines = pdfWrap(detail.join(' - '), 7.8, false, 190, 2);
      var rowH = 14 + (lines.length - 1) * 9;
      if (y - rowH < BOTTOM + 6) {
        page = newPage(true);
        y = PAGE_H - 62;
        drawHeading(page, M, y, 'Entries (continued)');
        y -= 15;
        y = tableHeader(page, y);
      }
      var isIncome = e.kind === 'Earnings';
      var isService = e.kind === 'Service';
      var pillBg = isIncome ? JADE_SOFT : (isService ? SOFT : AMBER_SOFT);
      var pillInk = isIncome ? JADE : (isService ? INK : AMBER);
      var pillW = Math.max(32, textW(e.kind, 7, true) + 10);
      fillRoundRect(page, 104, y - 3, pillW, 13, 6.5, pillBg);
      draw(page, 109, y + 1, 7, true, e.kind, pillInk);
      draw(page, 48, y, 7.4, false, e.date, MUTED);
      lines.forEach(function (ln, i) { draw(page, 150, y - i * 9, 7.8, false, ln, INK); });
      if (e.odometer !== '') draw(page, 402, y, 7.4, false, group(Number(e.odometer), 0), MUTED, true);
      draw(page, 547, y, 8.2, true, moneyPdf(e.amount), isIncome ? JADE : AMBER, true);
      var lineY = y - (lines.length - 1) * 9 - 5;
      strokeLine(page, M, lineY, RIGHT, lineY, LINE, 0.3);
      y -= rowH;
    });

    var totalPages = pages.length;
    pages.forEach(function (p, i) {
      strokeLine(p, M, 40, RIGHT, 40, LINE, 0.5);
      draw(p, M, 29, 7, false, 'Glovesky - ' + d.vehicle.name + ' - ' + periodLabel, MUTED);
      draw(p, RIGHT, 29, 7, true, 'Page ' + (i + 1) + ' of ' + totalPages, JADE, true);
    });

    var objects = [];
    var pageIds = [];
    for (var pi = 0; pi < pages.length; pi++) pageIds.push(5 + pi * 2);
    objects.push('<< /Type /Catalog /Pages 2 0 R >>');
    objects.push('<< /Type /Pages /Kids [' + pageIds.map(function (id) { return id + ' 0 R'; }).join(' ') + '] /Count ' + pages.length + ' >>');
    objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    pages.forEach(function (p, i) {
      var content = p.cmds.join('\n');
      objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PAGE_W + ' ' + PAGE_H + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (6 + i * 2) + ' 0 R >>');
      objects.push('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
    });
    var out = '%PDF-1.4\n';
    var offsets = [];
    for (var oi = 0; oi < objects.length; oi++) {
      offsets.push(out.length);
      out += (oi + 1) + ' 0 obj\n' + objects[oi] + '\nendobj\n';
    }
    var xref = out.length;
    out += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n';
    for (var xi = 0; xi < offsets.length; xi++) {
      var off = String(offsets[xi]);
      while (off.length < 10) off = '0' + off;
      out += off + ' 00000 n \n';
    }
    out += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
    return out;
  }

  // ---------- Drivvo CSV import ----------
  // Reads the Google Sheets template Drivvo uses for "Import data" (the sheet
  // with ##Settings, ##Vehicles, ##Refuelling, ##Service, ##Expense, ##Income,
  // ##Route and ##Drivers sections, exported as CSV) and turns its rows into
  // Glovesky records. Example rows left in the template are ignored.

  function csvDelimiter(text) {
    var lines = String(text == null ? '' : text).split(/\r\n|\n|\r/);
    for (var i = 0; i < lines.length; i++) {
      if (lines[i].trim().slice(0, 2) === '##') {
        var commas = (lines[i].match(/,/g) || []).length;
        var semis = (lines[i].match(/;/g) || []).length;
        return semis > commas ? ';' : ',';
      }
    }
    return ',';
  }

  function csvRows(text) {
    var s = String(text == null ? '' : text).replace(/^\uFEFF/, '');
    var delim = csvDelimiter(s);
    var rows = [], row = [], field = '', inQuotes = false;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (inQuotes) {
        if (ch === '"') {
          if (s.charAt(i + 1) === '"') { field += '"'; i++; }
          else inQuotes = false;
        } else field += ch;
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === delim) {
        row.push(field); field = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && s.charAt(i + 1) === '\n') i++;
        row.push(field); field = '';
        rows.push(row); row = [];
      } else {
        field += ch;
      }
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  function parseDrivvoSections(text) {
    var rows = csvRows(text);
    var sections = {};
    var current = null, headers = null;
    for (var i = 0; i < rows.length; i++) {
      var cells = rows[i].map(function (c) { return String(c == null ? '' : c).trim(); });
      var nonEmpty = false;
      for (var c0 = 0; c0 < cells.length; c0++) if (cells[c0] !== '') { nonEmpty = true; break; }
      if (!nonEmpty) continue;
      if (cells[0].slice(0, 2) === '##') {
        current = cells[0].slice(2).trim().toLowerCase();
        headers = null;
        if (!sections[current]) sections[current] = [];
        continue;
      }
      if (!current) continue;
      if (!headers) { headers = cells; continue; }
      var obj = {};
      for (var c = 0; c < headers.length; c++) {
        if (!headers[c]) continue;
        obj[headers[c]] = c < cells.length ? cells[c] : '';
      }
      sections[current].push(obj);
    }
    return sections;
  }

  function drivvoDate(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v == null ? '' : v).trim());
    if (!m) return '';
    var y = parseInt(m[1], 10), mo = parseInt(m[2], 10), d = parseInt(m[3], 10);
    if (!y || mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return '';
    return fmtISO(y, mo, d);
  }

  function drivvoNum(v) {
    var s = String(v == null ? '' : v).trim().replace(/[^\d.,-]/g, '');
    if (!s) return NaN;
    if (s.indexOf(',') >= 0 && s.indexOf('.') >= 0) s = s.replace(/,/g, '');
    else if (s.indexOf(',') >= 0) {
      var parts = s.split(',');
      if (parts.length === 2 && parts[1].length !== 3) s = parts[0] + '.' + parts[1];
      else s = s.replace(/,/g, '');
    }
    var n = Number(s);
    return isFinite(n) ? n : NaN;
  }

  function drivvoRound(n) { return Math.round(n * 100) / 100; }

  function drivvoHash(s) {
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h.toString(36);
  }

  function drivvoYes(v) { return /^(y|yes|true|1|sim|sí|si)$/i.test(String(v == null ? '' : v).trim()); }

  function drivvoNotes(parts) {
    var out = [];
    (parts || []).forEach(function (p) {
      if (p == null) return;
      var s = String(p).trim();
      if (s) out.push(s);
    });
    return out.join(' · ');
  }

  function drivvoExpenseCategory(name) {
    var s = String(name == null ? '' : name).trim().toLowerCase().replace(/[^a-z ]/g, '');
    if (!s) return 'Other';
    if (/insur/.test(s)) return 'Insurance';
    if (/regist|renew/.test(s)) return 'Registration';
    if (/tax/.test(s)) return 'Tax';
    if (/fuel|gas|petrol|diesel/.test(s)) return 'Fuel';
    if (/toll/.test(s)) return 'Toll';
    if (/park/.test(s)) return 'Parking';
    if (/wash/.test(s)) return 'Car wash';
    if (/fine|ticket|violation/.test(s)) return 'Fine';
    if (/accessor|part/.test(s)) return 'Accessories';
    return 'Other';
  }

  function drivvoIncomeSource(name) {
    var s = String(name == null ? '' : name).trim().toLowerCase();
    if (!s) return 'Other';
    if (/ride|uber|taxi|grab|99|cabify|didi/.test(s)) return 'Rideshare';
    if (/deliver|courier|lalamove|foodpanda/.test(s)) return 'Delivery';
    if (/reimburs|refund|claim/.test(s)) return 'Reimbursement';
    return 'Other';
  }

  function copyRecord(r) {
    var o = {};
    for (var k in r) if (Object.prototype.hasOwnProperty.call(r, k)) o[k] = r[k];
    return o;
  }

  function mergeText(v) { return String(v == null ? '' : v).trim().toLowerCase().replace(/\s+/g, ' '); }
  function mergePlate(v) { return mergeText(v).replace(/[\s-]/g, ''); }

  // Suggests which existing ride an imported vehicle likely belongs to: the
  // same plate, name, model or brand is enough to offer a merge.
  function suggestMergeTarget(incoming, list) {
    var inc = incoming || {};
    var incName = mergeText(inc.name);
    var incMake = mergeText(inc.make);
    var incModel = mergeText(inc.model);
    var incPlate = mergePlate(inc.plate);
    var best = null;
    (list || []).forEach(function (v) {
      if (!v || v.deleted) return;
      var score = 0, reason = '';
      if (incPlate && mergePlate(v.plate) && incPlate === mergePlate(v.plate)) { score += 6; reason = 'Same plate'; }
      if (incName && mergeText(v.name) && incName === mergeText(v.name)) { score += 5; if (!reason) reason = 'Same name'; }
      var vModel = mergeText(v.model);
      if (incModel && vModel && (incModel === vModel || incModel.indexOf(vModel) >= 0 || vModel.indexOf(incModel) >= 0)) { score += 3; if (!reason) reason = 'Same model'; }
      if (incMake && mergeText(v.make) && incMake === mergeText(v.make)) { score += 2; if (!reason) reason = 'Same brand'; }
      if (score > 0 && (!best || score > best.score)) best = { id: v.id, score: score, reason: reason };
    });
    return best;
  }

  function convertDistance(odo, fromUnit, toUnit) {
    if (!(odo > 0)) return odo;
    var from = fromUnit === 'mi' ? 'mi' : 'km';
    var to = toUnit === 'mi' ? 'mi' : 'km';
    if (from === to) return odo;
    var out = from === 'km' ? odo / 1.609344 : odo * 1.609344;
    return Math.round(out * 100) / 100;
  }

  // Folds a duplicate ride left by an earlier import into the chosen ride:
  // its entries move across and the old ride becomes a tombstone, so the two
  // never stay split.
  function foldDuplicateVehicle(out, existing, dup, target, stamp, origin, fromUnit, toUnit, replacedIds) {
    if (!dup || !target || dup.id === target.id) return;
    for (var i = 0; i < existing.length; i++) {
      var rec = existing[i];
      if (!rec || rec.deleted || rec.type === 'vehicle') continue;
      if (rec.vehicleId !== dup.id) continue;
      if (replacedIds && replacedIds[rec.id]) continue;
      var copy = copyRecord(rec);
      copy.vehicleId = target.id;
      if (copy.odometer != null) copy.odometer = convertDistance(Number(copy.odometer), fromUnit, toUnit);
      copy.updatedAt = stamp();
      copy.origin = origin;
      out.push(copy);
    }
    var tomb = copyRecord(dup);
    tomb.deleted = true;
    tomb.updatedAt = stamp();
    tomb.origin = origin;
    out.push(tomb);
  }

  function importDrivvoCsv(text, existingRecords, deviceId, opts) {
    var sections = parseDrivvoSections(text);
    var known = ['vehicles', 'refuelling', 'refueling', 'service', 'expense', 'income'];
    var hasData = false;
    known.forEach(function (k) { if (sections[k] && sections[k].length) hasData = true; });
    if (!hasData) return { ok: false, error: 'not_drivvo', records: [], counts: {}, vehiclesInfo: [] };

    var existing = Array.isArray(existingRecords) ? existingRecords : [];
    var origin = deviceId || 'drivvo-import';
    var ts = maxUpdatedAt(existing);
    function stamp() { ts = Math.max(Date.now(), ts + 1); return ts; }

    var mergeId = opts && opts.mergeVehicleId ? String(opts.mergeVehicleId) : '';
    var mergeTarget = mergeId ? vehicleById(existing, mergeId) : null;
    var vehiclesInfo = [];
    var mergeSourceName = '';
    var mergeDup = null;
    var mergeRowTarget = null;
    var mergeRowChanged = false;
    var incomingIds = {};
    var sourceNames = {};

    var byName = {};
    vehicles(existing).forEach(function (v) {
      var k = String(v.name || '').trim().toLowerCase();
      if (k) byName[k] = v;
    });

    var out = [];
    var counts = { vehicles: 0, refuelling: 0, services: 0, expenses: 0, income: 0, skipped: 0, routes: 0, drivers: 0 };
    var newVehicles = {};
    var minOdo = {};
    var keyCount = {};

    function stableId(prefix, key) {
      var seen = (keyCount[key] || 0) + 1;
      keyCount[key] = seen;
      return prefix + '-' + drivvoHash(key + (seen > 1 ? '#' + seen : ''));
    }

    // Record ids follow the ride's name in the Drivvo sheet, not its record
    // id, so re-importing after a merge updates the same rows instead of
    // duplicating them.
    function vehKey(v) {
      var key = sourceNames[v && v.id];
      if (!key) key = mergeText(v && v.name);
      return 'dv-veh-' + drivvoHash(key);
    }

    function ensureVehicle(name) {
      var clean = String(name == null ? '' : name).trim();
      var k = clean.toLowerCase();
      if (!k) return null;
      if (mergeTarget && !mergeSourceName) {
        mergeSourceName = k;
        var prev = byName[k];
        if (prev && prev.id !== mergeTarget.id) mergeDup = prev;
        byName[k] = mergeTarget;
        sourceNames[mergeTarget.id] = k;
      }
      if (byName[k]) {
        if (!sourceNames[byName[k].id]) sourceNames[byName[k].id] = k;
        return byName[k];
      }
      var id = 'dv-veh-' + drivvoHash(k);
      for (var j = 0; j < existing.length; j++) {
        var ex = existing[j];
        if (ex && ex.id === id && ex.type === 'vehicle' && String(ex.name || '').trim().toLowerCase() !== k) {
          id = 'dv-veh-' + uid();
          break;
        }
      }
      var v = {
        id: id, type: 'vehicle', name: clean, make: '', model: '', year: null,
        plate: '', vehicleType: 'Car', distanceUnit: 'km', initialOdometer: 0,
        updatedAt: stamp(), origin: origin
      };
      byName[k] = v;
      sourceNames[id] = k;
      newVehicles[id] = v;
      out.push(v);
      counts.vehicles++;
      return v;
    }

    function applyVehicleRow(row) {
      var name = String(row.Name || '').trim();
      if (!name || name === 'NameVehicle') return;
      var k = name.toLowerCase();
      var yr = parseInt(row.Year, 10);
      vehiclesInfo.push({
        name: name,
        make: String(row.Brand || '').trim(),
        model: String(row.Model || '').trim(),
        plate: String(row.Plate || '').trim(),
        year: (yr >= 1900 && yr <= 2100) ? yr : null,
        distanceUnit: 'km'
      });
      var v = ensureVehicle(name);
      if (!v) return;
      var fresh = !!newVehicles[v.id];
      var isMerged = !!(mergeTarget && v.id === mergeTarget.id && !fresh);
      var target = fresh ? v : copyRecord(v);
      var changed = false;
      if (!target.make && row.Brand) { target.make = String(row.Brand).trim(); changed = true; }
      if (!target.model && row.Model) { target.model = String(row.Model).trim(); changed = true; }
      if (!target.plate && row.Plate) { target.plate = String(row.Plate).trim(); changed = true; }
      if (!target.year && yr >= 1900 && yr <= 2100) { target.year = yr; changed = true; }
      if (!changed) {
        if (isMerged) mergeRowTarget = target;
        return;
      }
      target.updatedAt = stamp();
      target.origin = origin;
      if (!fresh) {
        byName[k] = target;
        if (isMerged) {
          mergeRowTarget = target;
          mergeRowChanged = true;
        } else {
          out.push(target);
        }
      }
    }

    function trackOdo(v, odo) {
      if (!v || !(odo > 0)) return;
      if (!newVehicles[v.id] && !(mergeTarget && v.id === mergeTarget.id)) return;
      if (minOdo[v.id] == null || odo < minOdo[v.id]) minOdo[v.id] = odo;
    }

    function entryVehicle(row) {
      var vehName = String(row.Vehicle || '').trim();
      if (vehName === 'NameVehicle') return { example: true };
      if (!vehName) return null;
      var seen = false;
      for (var i = 0; i < vehiclesInfo.length; i++) if (mergeText(vehiclesInfo[i].name) === mergeText(vehName)) { seen = true; break; }
      if (!seen) vehiclesInfo.push({ name: vehName, make: '', model: '', plate: '', year: null, distanceUnit: 'km' });
      return { example: false, vehicle: ensureVehicle(vehName) };
    }

    (sections.vehicles || []).forEach(applyVehicleRow);

    (sections.refuelling || sections.refueling || []).forEach(function (row) {
      var ev = entryVehicle(row);
      if (!ev) { counts.skipped++; return; }
      if (ev.example) return;
      var v = ev.vehicle;
      var date = drivvoDate(row.Date);
      if (!date) { counts.skipped++; return; }
      var amount = drivvoNum(row.TotalCost);
      var price = drivvoNum(row.Price);
      var vol = drivvoNum(row.Amount);
      if (!(amount > 0)) amount = (price > 0 && vol > 0) ? price * vol : NaN;
      if (!(amount > 0)) { counts.skipped++; return; }
      amount = drivvoRound(amount);
      var odo = drivvoNum(row.Odometer);
      if (!(odo > 0)) odo = null;
      var parts = [];
      if (row.Fuel) parts.push(row.Fuel);
      if (vol > 0) parts.push(group(vol, 2).replace(/\.00$/, '') + ' L');
      if (price > 0) parts.push(group(price, 2) + '/L');
      if (drivvoYes(row.FullTank)) parts.push('Full tank');
      if (drivvoYes(row.FreeCharging)) parts.push('Free charging');
      if (row.GasStation) parts.push('Station: ' + row.GasStation);
      if (row.Reason) parts.push(row.Reason);
      if (row.Notes) parts.push(row.Notes);
      var key = ['fuel', vehKey(v), date, odo || '', amount, row.Fuel || '', row.GasStation || ''].join('|');
      var rec = {
        id: stableId('dv-exp', key), type: 'expense', vehicleId: v.id, date: date,
        category: 'Fuel', amount: amount, notes: drivvoNotes(parts),
        updatedAt: stamp(), origin: origin
      };
      if (odo != null) rec.odometer = odo;
      trackOdo(v, odo || 0);
      incomingIds[rec.id] = true;
      out.push(rec);
      counts.refuelling++;
    });

    (sections.service || []).forEach(function (row) {
      var ev = entryVehicle(row);
      if (!ev) { counts.skipped++; return; }
      if (ev.example) return;
      var v = ev.vehicle;
      var date = drivvoDate(row.Date);
      if (!date) { counts.skipped++; return; }
      var cost = drivvoNum(row.TotalCost);
      if (isNaN(cost) || cost < 0) cost = 0;
      cost = drivvoRound(cost);
      var odo = drivvoNum(row.Odometer);
      if (!(odo >= 0)) odo = 0;
      var svcName = String(row.ServiceName || '').trim() || 'Other';
      var key = ['service', vehKey(v), date, odo, cost, svcName].join('|');
      var rec = {
        id: stableId('dv-svc', key), type: 'service', vehicleId: v.id, date: date,
        odometer: odo, place: String(row.Local || '').trim(), title: '',
        items: [{ name: svcName, cost: cost }], discount: 0,
        notes: String(row.Notes || '').trim(), updatedAt: stamp(), origin: origin
      };
      trackOdo(v, odo);
      incomingIds[rec.id] = true;
      out.push(rec);
      counts.services++;
    });

    (sections.expense || []).forEach(function (row) {
      var ev = entryVehicle(row);
      if (!ev) { counts.skipped++; return; }
      if (ev.example) return;
      var v = ev.vehicle;
      var date = drivvoDate(row.Date);
      if (!date) { counts.skipped++; return; }
      var amount = drivvoNum(row.TotalCost);
      if (!(amount > 0)) { counts.skipped++; return; }
      amount = drivvoRound(amount);
      var odo = drivvoNum(row.Odometer);
      if (!(odo > 0)) odo = null;
      var name = String(row.ExpenseName || '').trim();
      var cat = drivvoExpenseCategory(name);
      var parts = [];
      if (name && cat === 'Other') parts.push(name);
      if (row.Local) parts.push(row.Local);
      if (row.Reason) parts.push(row.Reason);
      if (row.Notes) parts.push(row.Notes);
      var key = ['expense', vehKey(v), date, odo || '', amount, name].join('|');
      var rec = {
        id: stableId('dv-exp', key), type: 'expense', vehicleId: v.id, date: date,
        category: cat, amount: amount, notes: drivvoNotes(parts),
        updatedAt: stamp(), origin: origin
      };
      if (odo != null) rec.odometer = odo;
      trackOdo(v, odo || 0);
      incomingIds[rec.id] = true;
      out.push(rec);
      counts.expenses++;
    });

    (sections.income || []).forEach(function (row) {
      var ev = entryVehicle(row);
      if (!ev) { counts.skipped++; return; }
      if (ev.example) return;
      var v = ev.vehicle;
      var date = drivvoDate(row.Date);
      if (!date) { counts.skipped++; return; }
      var amount = drivvoNum(row.TotalCost);
      if (!(amount > 0)) { counts.skipped++; return; }
      amount = drivvoRound(amount);
      var odo = drivvoNum(row.Odometer);
      if (!(odo > 0)) odo = null;
      var name = String(row.IncomeName || '').trim();
      var source = drivvoIncomeSource(name);
      var parts = [];
      if (name) parts.push(name);
      if (row.Notes) parts.push(row.Notes);
      var key = ['income', vehKey(v), date, odo || '', amount, name].join('|');
      var rec = {
        id: stableId('dv-inc', key), type: 'income', vehicleId: v.id, date: date,
        source: source, amount: amount, notes: drivvoNotes(parts),
        updatedAt: stamp(), origin: origin
      };
      if (odo != null) rec.odometer = odo;
      trackOdo(v, odo || 0);
      incomingIds[rec.id] = true;
      out.push(rec);
      counts.income++;
    });

    counts.routes = (sections.route || []).filter(function (row) {
      var name = String(row.Vehicle || '').trim();
      return name && name !== 'NameVehicle' && (row.StartDate || row.FinalOdometer || row.Destination);
    }).length;
    counts.drivers = (sections.drivers || []).filter(function (row) {
      return row.FirstName || row.LastName || row.Email;
    }).length;

    Object.keys(newVehicles).forEach(function (id) {
      newVehicles[id].initialOdometer = minOdo[id] != null ? minOdo[id] : 0;
    });

    if (mergeTarget) {
      var curInit = Number(mergeTarget.initialOdometer) || 0;
      var newInit = curInit;
      if (minOdo[mergeTarget.id] != null && (curInit <= 0 || minOdo[mergeTarget.id] < curInit)) newInit = minOdo[mergeTarget.id];
      if (mergeRowTarget) {
        if (mergeRowChanged || newInit !== curInit) {
          mergeRowTarget.initialOdometer = newInit;
          mergeRowTarget.updatedAt = stamp();
          mergeRowTarget.origin = origin;
          out.push(mergeRowTarget);
        }
      } else if (newInit !== curInit) {
        var initUpd = copyRecord(mergeTarget);
        initUpd.initialOdometer = newInit;
        initUpd.updatedAt = stamp();
        initUpd.origin = origin;
        out.push(initUpd);
      }
      foldDuplicateVehicle(out, existing, mergeDup, mergeTarget, stamp, origin,
        mergeDup && mergeDup.distanceUnit || 'km', mergeTarget.distanceUnit || 'km', incomingIds);
    }

    return { ok: true, records: out, counts: counts, vehiclesInfo: vehiclesInfo };
  }

  // ---------- fuel economy + Fuelio CSV import ----------

  function isFullFill(r) {
    if (!r) return false;
    return !(r.fullTank === false || r.fullTank === 0 || r.fullTank === '0' || r.fullTank === 'false');
  }

  // All Fuel-category cost entries for a vehicle (fill-ups and older fuel costs).
  function fuelEntries(records, vehicleId) {
    return entriesOfType(records, vehicleId, 'expense').filter(function (r) { return r.category === 'Fuel'; });
  }

  // The three fill-up amount fields (litres, total cost, price per litre) work
  // like Fuelio's: the two fields the user edited last stay put and the third
  // is derived. `order` holds those recent edits, oldest first (at most two);
  // returns { order, field, value }, where `field` is the field to write and
  // `value` is NaN when the two kept fields cannot produce it.
  function fuelAutoFill(order, source, values) {
    var fields = ['volume', 'amount', 'pricePerUnit'];
    var next = [];
    (order || []).forEach(function (f) {
      if (f !== source && fields.indexOf(f) >= 0) next.push(f);
    });
    next.push(source);
    if (next.length > 2) next = next.slice(next.length - 2);
    if (next.length < 2) return { order: next, field: '', value: NaN };
    var field = '';
    for (var i = 0; i < fields.length; i++) {
      if (next.indexOf(fields[i]) < 0) { field = fields[i]; break; }
    }
    values = values || {};
    var vol = Number(values.volume), amt = Number(values.amount), ppl = Number(values.pricePerUnit);
    var value = NaN;
    if (field === 'volume' && amt > 0 && ppl > 0) value = amt / ppl;
    else if (field === 'amount' && vol > 0 && ppl > 0) value = vol * ppl;
    else if (field === 'pricePerUnit' && amt > 0 && vol > 0) value = amt / vol;
    return { order: next, field: field, value: value };
  }

  // Full-to-full tank economy. Partial fills accumulate into the next full tank;
  // the first full tank is the baseline. Returns the segments (one per closed full
  // tank), a map from closing record id to its segment, and totals.
  function fuelStats(records, vehicle) {
    var vehicleId = vehicle && typeof vehicle === 'object' ? vehicle.id : vehicle;
    var all = fuelEntries(records, vehicleId);
    var ledger = all.slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || '')) ||
        (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0) ||
        String(a.id).localeCompare(String(b.id));
    });
    var fills = all.filter(function (r) { return Number(r.volume) > 0 && odoOf(r) != null; });
    fills.sort(function (a, b) {
      var oa = odoOf(a), ob = odoOf(b);
      if (oa !== ob) return oa - ob;
      return String(a.date || '').localeCompare(String(b.date || '')) ||
        (Number(a.updatedAt) || 0) - (Number(b.updatedAt) || 0) ||
        String(a.id).localeCompare(String(b.id));
    });

    var segments = [];
    var byId = {};
    var lastFullOdo = null;
    var pendingVol = 0, pendingCost = 0, pendingCount = 0;
    fills.forEach(function (r) {
      var full = isFullFill(r);
      var odo = odoOf(r);
      var vol = Number(r.volume) || 0;
      var cost = recordAmount(r);
      if (lastFullOdo == null) {
        if (full) { lastFullOdo = odo; pendingVol = 0; pendingCost = 0; pendingCount = 0; }
        return;
      }
      if (odo <= lastFullOdo) {
        if (full) { lastFullOdo = odo; pendingVol = 0; pendingCost = 0; pendingCount = 0; }
        return;
      }
      pendingVol += vol;
      pendingCost += cost;
      pendingCount += 1;
      if (!full) return;
      var dist = odo - lastFullOdo;
      if (dist > 0 && pendingVol > 0) {
        var seg = {
          id: r.id,
          date: r.date || '',
          odometer: odo,
          distance: dist,
          volume: pendingVol,
          cost: pendingCost,
          fills: pendingCount,
          kmPerL: dist / pendingVol,
          costPerKm: pendingCost / dist
        };
        segments.push(seg);
        byId[r.id] = seg;
      }
      lastFullOdo = odo;
      pendingVol = 0;
      pendingCost = 0;
      pendingCount = 0;
    });

    var latest = segments.length ? segments[segments.length - 1] : null;
    var best = null;
    var sumDist = 0, sumVol = 0, sumCost = 0;
    segments.forEach(function (s) {
      if (best == null || s.kmPerL > best.kmPerL) best = s;
      sumDist += s.distance;
      sumVol += s.volume;
      sumCost += s.cost;
    });
    return {
      entries: ledger,
      segments: segments,
      recent: segments.slice(-12),
      byId: byId,
      latest: latest,
      best: best,
      avgKmPerL: sumVol > 0 ? sumDist / sumVol : null,
      avgCostPerKm: sumDist > 0 ? sumCost / sumDist : null
    };
  }

  function fieldVal(row, names) {
    var i;
    for (i = 0; i < names.length; i++) {
      if (Object.prototype.hasOwnProperty.call(row, names[i])) return row[names[i]];
    }
    var lower = {};
    Object.keys(row).forEach(function (k) { lower[String(k).trim().toLowerCase()] = row[k]; });
    for (i = 0; i < names.length; i++) {
      var lk = names[i].toLowerCase();
      if (Object.prototype.hasOwnProperty.call(lower, lk)) return lower[lk];
    }
    return undefined;
  }

  // Fuelio CSV export: ## Vehicle, ## Log, ## FavStations, ## Category.
  // Vehicles become vehicles, fill-up logs become Fuel costs with structured
  // fields (volume in litres, price per litre, full tank, station), and
  // FavStations names come back as favorites. Rows are keyed by Fuelio's guid
  // so re-importing the same export updates instead of duplicating.
  function importFuelioCsv(text, existingRecords, deviceId, opts) {
    var sections = parseDrivvoSections(text);
    var vehRows = sections.vehicle || [];
    var logRows = sections.log || [];
    var hasData = (vehRows && vehRows.length) || (logRows && logRows.length);
    if (!hasData) return { ok: false, error: 'not_fuelio', records: [], counts: {}, favorites: [], vehiclesInfo: [] };

    var existing = Array.isArray(existingRecords) ? existingRecords : [];
    var origin = deviceId || 'fuelio-import';
    var ts = maxUpdatedAt(existing);
    function stamp() { ts = Math.max(Date.now(), ts + 1); return ts; }
    function round3(n) { return Math.round(n * 1000) / 1000; }
    var GAL_TO_L = 3.785411784;

    var mergeId = opts && opts.mergeVehicleId ? String(opts.mergeVehicleId) : '';
    var mergeTarget = mergeId ? vehicleById(existing, mergeId) : null;
    var vehiclesInfo = [];
    var mergeDup = null;
    var mergeRowTarget = null;
    var mergeRowChanged = false;
    var incomingIds = {};
    var primarySourceKey = '';

    var favStations = {};
    var favorites = [];
    var seenFav = {};
    (sections.favstations || []).forEach(function (row) {
      var name = String(fieldVal(row, ['NameBrand', 'Name']) || '').trim();
      var sid = String(fieldVal(row, ['StationID']) || '').trim();
      if (!name) return;
      if (sid) favStations[sid] = name;
      var k = name.toLowerCase();
      if (!seenFav[k]) { seenFav[k] = true; favorites.push(name); }
    });

    var byName = {};
    vehicles(existing).forEach(function (v) {
      var k = String(v.name || '').trim().toLowerCase();
      if (k) byName[k] = v;
    });

    var out = [];
    var counts = { vehicles: 0, fillups: 0, favorites: favorites.length, skipped: 0 };
    var newVehicles = {};
    var minOdo = {};
    var keyCount = {};
    function stableId(prefix, key) {
      var seen = (keyCount[key] || 0) + 1;
      keyCount[key] = seen;
      return prefix + '-' + drivvoHash(key + (seen > 1 ? '#' + seen : ''));
    }
    function trackOdo(v, odo) {
      if (!v || !(odo > 0)) return;
      if (!newVehicles[v.id] && !(mergeTarget && v.id === mergeTarget.id)) return;
      if (minOdo[v.id] == null || odo < minOdo[v.id]) minOdo[v.id] = odo;
    }

    var primaryVehicle = null;
    var primaryGal = false;

    var primaryRowUnit = 'km';
    (vehRows || []).forEach(function (row) {
      var name = String(fieldVal(row, ['Name', 'NameVehicle']) || '').trim();
      if (!name || name === 'NameVehicle') return;
      var k = name.toLowerCase();
      var makeVal = String(fieldVal(row, ['Make']) || '').trim();
      var modelVal = String(fieldVal(row, ['Model']) || '').trim();
      var plateVal = String(fieldVal(row, ['Plate']) || '').trim();
      var yr = parseInt(fieldVal(row, ['Year']), 10);
      var distRaw = String(fieldVal(row, ['DistUnit']) == null ? '' : fieldVal(row, ['DistUnit'])).trim();
      var rowUnit = distRaw === '1' ? 'mi' : 'km';
      vehiclesInfo.push({
        name: name, make: makeVal, model: modelVal, plate: plateVal,
        year: (yr >= 1900 && yr <= 2100) ? yr : null, distanceUnit: rowUnit
      });
      var existingV = byName[k];
      var useMerge = !!(mergeTarget && !primaryVehicle);
      if (useMerge && existingV && existingV.id !== mergeTarget.id) mergeDup = existingV;
      var isNew = false;
      var v;
      if (useMerge) {
        v = mergeTarget;
        byName[k] = mergeTarget;
      } else if (existingV) {
        v = existingV;
      } else {
        isNew = true;
        var vid = 'fuelio-veh-' + drivvoHash(k);
        for (var j = 0; j < existing.length; j++) {
          var ex = existing[j];
          if (ex && ex.id === vid && ex.type === 'vehicle' && String(ex.name || '').trim().toLowerCase() !== k) {
            vid = 'fuelio-veh-' + uid();
            break;
          }
        }
        v = {
          id: vid, type: 'vehicle', name: name, make: '', model: '', year: null,
          plate: '', vehicleType: 'Car', distanceUnit: 'km', initialOdometer: 0,
          updatedAt: stamp(), origin: origin
        };
        byName[k] = v;
        newVehicles[v.id] = v;
        out.push(v);
        counts.vehicles++;
      }
      var isMerged = !!(mergeTarget && v.id === mergeTarget.id && !isNew);
      var target = isNew ? v : copyRecord(v);
      var changed = false;
      function fill(field, value) {
        if (value == null || value === '') return;
        if (!target[field]) { target[field] = value; changed = true; }
      }
      fill('make', makeVal);
      fill('model', modelVal);
      fill('plate', plateVal);
      if (yr >= 1900 && yr <= 2100) fill('year', yr);
      var tank = drivvoNum(fieldVal(row, ['Tank1Capacity']));
      if (tank > 0) fill('tankCapacity', round3(tank));
      if (isNew && distRaw !== '') target.distanceUnit = rowUnit;
      var isGal = String(fieldVal(row, ['FuelUnit']) == null ? '' : fieldVal(row, ['FuelUnit'])).trim() === '1';
      if (isNew && changed) target.updatedAt = stamp();
      if (!isNew && changed) {
        target.updatedAt = stamp();
        target.origin = origin;
        byName[k] = target;
        if (isMerged) {
          mergeRowTarget = target;
          mergeRowChanged = true;
        } else {
          out.push(target);
        }
      } else if (isMerged) {
        mergeRowTarget = target;
      }
      if (!primaryVehicle) {
        primaryVehicle = target;
        primaryGal = isGal;
        primaryRowUnit = rowUnit;
        primarySourceKey = useMerge ? ('fuelio-veh-' + drivvoHash(k)) : v.id;
      }
    });

    var existingVehicles = vehicles(existing);
    var logVehicle = primaryVehicle || mergeTarget || existingVehicles[0] || null;
    var gal = primaryVehicle ? primaryGal : false;
    if (logRows && logRows.length && !logVehicle) {
      var fallback = {
        id: 'fuelio-veh-' + drivvoHash('vehicle'), type: 'vehicle', name: 'My vehicle',
        make: '', model: '', year: null, plate: '', vehicleType: 'Car', distanceUnit: 'km',
        initialOdometer: 0, updatedAt: stamp(), origin: origin
      };
      out.push(fallback);
      newVehicles[fallback.id] = fallback;
      counts.vehicles++;
      logVehicle = fallback;
    }

    (logRows || []).forEach(function (row) {
      if (!logVehicle) { counts.skipped++; return; }
      var date = drivvoDate(fieldVal(row, ['Data', 'Date']));
      if (!date) { counts.skipped++; return; }
      var odo = drivvoNum(fieldVal(row, ['Odo (km)', 'Odo']));
      if (!(odo > 0)) odo = null;
      var rawVol = drivvoNum(fieldVal(row, ['Fuel (litres)', 'Fuel']));
      var vol = rawVol > 0 ? (gal ? rawVol * GAL_TO_L : rawVol) : 0;
      var rawAmount = drivvoNum(fieldVal(row, ['Price (optional)', 'Price']));
      var rawUnit = drivvoNum(fieldVal(row, ['VolumePrice']));
      var unitPrice = rawUnit > 0 ? (gal ? rawUnit / GAL_TO_L : rawUnit) : NaN;
      var amount = rawAmount > 0 ? rawAmount : (unitPrice > 0 && vol > 0 ? unitPrice * vol : 0);
      if (!(amount > 0) && !(vol > 0)) { counts.skipped++; return; }
      amount = drivvoRound(amount);
      var pricePerUnit = isFinite(unitPrice) && unitPrice > 0 ? unitPrice : (vol > 0 && amount > 0 ? amount / vol : NaN);
      var fullRaw = fieldVal(row, ['Full']);
      var full = fullRaw === undefined || fullRaw === '' ? true : drivvoYes(fullRaw);
      var station = String(fieldVal(row, ['City (optional)', 'City']) || '').trim().replace(/[\s\-–—]+$/, '').trim();
      if (!station) {
        var sid = String(fieldVal(row, ['StationID']) || '').trim();
        if (sid && favStations[sid]) station = favStations[sid];
      }
      var notes = String(fieldVal(row, ['Notes (optional)', 'Notes']) || '').trim();
      var fuelRaw = String(fieldVal(row, ['FuelType']) || '').trim();
      var fuelType = fuelRaw && !/^\d+$/.test(fuelRaw) ? fuelRaw : '';
      var guid = String(fieldVal(row, ['guid']) || '').trim();
      var keyBase = (primarySourceKey || logVehicle.id) + '|' + (guid || [date, odo || '', vol, amount, station].join('|'));
      var rec = {
        id: stableId('fl', keyBase),
        type: 'expense',
        vehicleId: logVehicle.id,
        date: date,
        category: 'Fuel',
        amount: amount,
        updatedAt: stamp(),
        origin: origin
      };
      var logOdo = odo;
      if (odo != null && vehiclesInfo.length) logOdo = convertDistance(odo, primaryRowUnit, logVehicle.distanceUnit || 'km');
      if (logOdo != null) rec.odometer = logOdo;
      if (vol > 0) {
        rec.volume = round3(vol);
        if (isFinite(pricePerUnit) && pricePerUnit > 0) rec.pricePerUnit = round3(pricePerUnit);
        rec.fullTank = full;
      }
      if (station) rec.station = station;
      if (fuelType) rec.fuelType = fuelType;
      if (notes) rec.notes = notes;
      trackOdo(logVehicle, logOdo || 0);
      incomingIds[rec.id] = true;
      out.push(rec);
      counts.fillups++;
    });

    Object.keys(newVehicles).forEach(function (id) {
      newVehicles[id].initialOdometer = minOdo[id] != null ? minOdo[id] : 0;
    });

    if (mergeTarget) {
      var curInit = Number(mergeTarget.initialOdometer) || 0;
      var newInit = curInit;
      if (minOdo[mergeTarget.id] != null && (curInit <= 0 || minOdo[mergeTarget.id] < curInit)) newInit = minOdo[mergeTarget.id];
      if (mergeRowTarget) {
        if (mergeRowChanged || newInit !== curInit) {
          mergeRowTarget.initialOdometer = newInit;
          mergeRowTarget.updatedAt = stamp();
          mergeRowTarget.origin = origin;
          out.push(mergeRowTarget);
        }
      } else if (newInit !== curInit) {
        var initUpd = copyRecord(mergeTarget);
        initUpd.initialOdometer = newInit;
        initUpd.updatedAt = stamp();
        initUpd.origin = origin;
        out.push(initUpd);
      }
      foldDuplicateVehicle(out, existing, mergeDup, mergeTarget, stamp, origin,
        mergeDup && mergeDup.distanceUnit || 'km', mergeTarget.distanceUnit || 'km', incomingIds);
    }

    return { ok: true, records: out, counts: counts, favorites: favorites, vehiclesInfo: vehiclesInfo };
  }

  // Celebration milestones derived only from recorded data. They are never stored
  // as records; the UI remembers which ids it has already shown on this device.
  function milestonesFor(records, vehicle) {
    if (!vehicle) return [];
    var out = [];
    var u = distanceUnit(vehicle);
    var odo = latestOdometer(records, vehicle);
    [1000, 5000, 10000, 25000, 50000, 75000, 100000, 150000, 200000, 250000, 300000, 400000, 500000].forEach(function (n) {
      if (odo >= n) out.push({ id: 'odo:' + n, value: n, title: group(n, 0) + ' ' + u + ' with ' + (vehicle.name || 'your ride'), body: 'Latest odometer reading' });
    });
    var fills = fuelEntries(records, vehicle.id).filter(function (r) { return Number(r.volume) > 0; }).length;
    [10, 25, 50, 100, 250, 500, 1000].forEach(function (n) {
      if (fills >= n) out.push({ id: 'fills:' + n, value: n, title: 'Fill-up #' + n + ' logged', body: (vehicle.name || 'Your ride') + ' keeps a complete fuel record' });
    });
    if (vehicle.purchaseDate && /^\d{4}-\d{2}-\d{2}$/.test(vehicle.purchaseDate)) {
      var start = parseISO(vehicle.purchaseDate);
      var now = parseISO(todayISO());
      if (start && now) {
        var years = now.y - start.y;
        if (now.m < start.m || (now.m === start.m && now.d < start.d)) years -= 1;
        if (years >= 1) out.push({ id: 'years:' + years, value: years, title: (years === 1 ? 'One year' : years + ' years') + ' with ' + (vehicle.name || 'your ride'), body: 'Since ' + fmtDate(vehicle.purchaseDate) });
      }
    }
    return out;
  }

  // A year in review, computed from entries inside that calendar year.
  function hasYearEntries(records, vehicleId, year) {
    var y = Number(year);
    if (!y) return false;
    var from = y + '-01-01';
    var to = y + '-12-31';
    return entriesOfVehicle(records, vehicleId).some(function (r) { return inRange(r.date, from, to); });
  }

  function rewindData(records, vehicle, year) {
    if (!vehicle) return null;
    var y = Number(year) || parseISO(todayISO()).y;
    var from = y + '-01-01';
    var to = y + '-12-31';
    var u = distanceUnit(vehicle);
    var yearEntries = entriesOfVehicle(records, vehicle.id).filter(function (r) { return inRange(r.date, from, to); });
    var sums = totals(records, vehicle.id, from, to);
    var distance = distanceInPeriod(records, vehicle, from, to);
    var fuel = yearEntries.filter(function (r) { return r.type === 'fuel' || (r.type === 'expense' && r.category === 'Fuel' && Number(r.volume) > 0); });
    var liters = 0;
    var stations = {};
    fuel.forEach(function (r) {
      liters += Number(r.volume) || 0;
      var s = String(r.station || '').trim();
      if (s) stations[s] = (stations[s] || 0) + 1;
    });
    var topStation = '', topStationCount = 0;
    Object.keys(stations).forEach(function (name) {
      if (stations[name] > topStationCount) { topStation = name; topStationCount = stations[name]; }
    });
    var stats = fuelStats(records, vehicle);
    var segments = stats.segments.filter(function (s) { return inRange(s.date, from, to); });
    var best = null;
    segments.forEach(function (s) { if (!best || s.kmPerL > best.kmPerL) best = s; });
    var bd = categoryBreakdown(records, vehicle.id, from, to);
    var topService = null;
    yearEntries.forEach(function (r) {
      if (r.type !== 'service') return;
      var amt = serviceTotal(r);
      if (!topService || amt > topService.amount) topService = { title: entryTitleFor(r), amount: amt, date: r.date };
    });
    return {
      year: y, from: from, to: to, unit: u,
      distance: distance, sums: sums,
      fills: fuel.length, liters: liters,
      topStation: topStation, topStationCount: topStationCount,
      bestKmPerL: best ? best.kmPerL : null,
      bestDate: best ? best.date : '',
      topCategory: bd.length ? bd[0] : null,
      topService: topService,
      entries: yearEntries.length,
      activeDays: (function () {
        var days = {};
        yearEntries.forEach(function (r) { if (r.date) days[r.date] = true; });
        return Object.keys(days).length;
      })()
    };
  }

  function entryTitleFor(r) {
    if (!r) return '';
    if (r.type === 'service') return r.title || serviceSummary(r) || 'Service';
    if (r.type === 'income') return r.source || 'Earnings';
    if (r.type === 'fuel' || (r.category === 'Fuel' && Number(r.volume) > 0)) return r.station || 'Fuel';
    return r.category || 'Cost';
  }

  // ---------- state document ----------

  function normalizeDoc(raw) {
    var doc = raw;
    if (typeof doc === 'string') {
      try { doc = JSON.parse(doc); } catch (e) { doc = null; }
    }
    if (!doc || typeof doc !== 'object') doc = {};
    var settings = doc.settings && typeof doc.settings === 'object' ? doc.settings : {};
    return {
      schema: 1,
      records: Array.isArray(doc.records) ? doc.records.filter(function (r) { return r && typeof r === 'object' && r.id; }) : [],
      settings: {
        currency: normalizeCurrency(settings.currency),
        syncHost: typeof settings.syncHost === 'string' ? settings.syncHost : '',
        syncPort: Number(settings.syncPort) || 47800,
        syncCode: typeof settings.syncCode === 'string' ? settings.syncCode : '',
        syncDeviceId: typeof settings.syncDeviceId === 'string' ? settings.syncDeviceId : '',
        syncToken: typeof settings.syncToken === 'string' ? settings.syncToken : '',
        lastSyncAt: Number(settings.lastSyncAt) || 0,
        appearance: (settings.appearance === 'light' || settings.appearance === 'dark') ? settings.appearance : 'system',
        selectedVehicleId: typeof settings.selectedVehicleId === 'string' ? settings.selectedVehicleId : '',
        fuelOdoMode: settings.fuelOdoMode === 'total' ? 'total' : 'trip',
        stationCountry: typeof settings.stationCountry === 'string' && /^(ALL|[A-Za-z]{2})$/.test(settings.stationCountry.trim()) ? settings.stationCountry.trim().toUpperCase() : '',
        favoriteStations: (function () {
          var out = [];
          var seen = {};
          (Array.isArray(settings.favoriteStations) ? settings.favoriteStations : []).forEach(function (name) {
            var s = typeof name === 'string' ? name.trim() : '';
            if (!s) return;
            var k = s.toLowerCase();
            if (seen[k]) return;
            seen[k] = true;
            if (out.length < 200) out.push(s);
          });
          return out;
        })()
      }
    };
  }

  return {
    MONTHS: MONTHS,
    VEHICLE_TYPES: VEHICLE_TYPES,
    SERVICE_TYPES: SERVICE_TYPES,
    EXPENSE_CATEGORIES: EXPENSE_CATEGORIES,
    INCOME_SOURCES: INCOME_SOURCES,
    REMINDER_KINDS: REMINDER_KINDS,
    ENTRY_TYPES: ENTRY_TYPES,
    FUEL_TYPE_GROUPS: FUEL_TYPE_GROUPS,
    CURRENCIES: CURRENCIES,
    DEFAULT_CURRENCY: DEFAULT_CURRENCY,
    normalizeCurrency: normalizeCurrency,
    currencySymbol: currencySymbol,
    currencyName: currencyName,
    uid: uid,
    maxUpdatedAt: maxUpdatedAt,
    nextTimestamp: nextTimestamp,
    pad2: pad2,
    todayISO: todayISO,
    parseISO: parseISO,
    addMonthsISO: addMonthsISO,
    daysBetween: daysBetween,
    firstOfMonth: firstOfMonth,
    versionWins: versionWins,
    mergeRecords: mergeRecords,
    live: live,
    ofType: ofType,
    vehicles: vehicles,
    vehicleById: vehicleById,
    entriesOfVehicle: entriesOfVehicle,
    entriesOfType: entriesOfType,
    serviceTotal: serviceTotal,
    serviceSummary: serviceSummary,
    recordAmount: recordAmount,
    latestOdometer: latestOdometer,
    startingOdometer: startingOdometer,
    distanceUnit: distanceUnit,
    timeline: timeline,
    totals: totals,
    distanceInPeriod: distanceInPeriod,
    earliestEntryDate: earliestEntryDate,
    periodBounds: periodBounds,
    monthTotals: monthTotals,
    categoryBreakdown: categoryBreakdown,
    milestonesFor: milestonesFor,
    hasYearEntries: hasYearEntries,
    rewindData: rewindData,
    reminderStatus: reminderStatus,
    completedFields: completedFields,
    activeReminders: activeReminders,
    sortReminders: sortReminders,
    group: group,
    money: money,
    fmtDate: fmtDate,
    monthKeyLabel: monthKeyLabel,
    parseNum: parseNum,
    reportExportData: reportExportData,
    reportCsv: reportCsv,
    reportPdf: reportPdf,
    csvRows: csvRows,
    parseDrivvoSections: parseDrivvoSections,
    importDrivvoCsv: importDrivvoCsv,
    suggestMergeTarget: suggestMergeTarget,
    isFullFill: isFullFill,
    fuelEntries: fuelEntries,
    fuelAutoFill: fuelAutoFill,
    fuelStats: fuelStats,
    importFuelioCsv: importFuelioCsv,
    normalizeDoc: normalizeDoc
  };
});
