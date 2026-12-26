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

  var VEHICLE_TYPES = ['Car', 'Motorcycle', 'Truck', 'Bus', 'Van', 'Other'];
  var SERVICE_TYPES = ['Oil change', 'Oil filter', 'Air filter', 'Tires', 'Brakes', 'Battery', 'Coolant', 'Transmission', 'Inspection', 'Air conditioning', 'Other'];
  var EXPENSE_CATEGORIES = ['Insurance', 'Registration', 'Tax', 'Fuel', 'Toll', 'Parking', 'Car wash', 'Fine', 'Accessories', 'Other'];
  var INCOME_SOURCES = ['Rideshare', 'Delivery', 'Reimbursement', 'Other'];
  var REMINDER_KINDS = ['Service', 'Insurance', 'Registration', 'Tax', 'Inspection', 'Tires', 'Other'];
  var ENTRY_TYPES = ['service', 'expense', 'income'];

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

  function parseNum(v) {
    if (typeof v === 'number') return isFinite(v) ? v : NaN;
    var s = String(v == null ? '' : v).replace(/,/g, '').trim();
    if (s === '') return NaN;
    var n = Number(s);
    return isFinite(n) ? n : NaN;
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

  function importDrivvoCsv(text, existingRecords, deviceId) {
    var sections = parseDrivvoSections(text);
    var known = ['vehicles', 'refuelling', 'refueling', 'service', 'expense', 'income'];
    var hasData = false;
    known.forEach(function (k) { if (sections[k] && sections[k].length) hasData = true; });
    if (!hasData) return { ok: false, error: 'not_drivvo', records: [], counts: {} };

    var existing = Array.isArray(existingRecords) ? existingRecords : [];
    var origin = deviceId || 'drivvo-import';
    var ts = maxUpdatedAt(existing);
    function stamp() { ts = Math.max(Date.now(), ts + 1); return ts; }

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

    function ensureVehicle(name) {
      var clean = String(name == null ? '' : name).trim();
      var k = clean.toLowerCase();
      if (!k) return null;
      if (byName[k]) return byName[k];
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
      newVehicles[id] = v;
      out.push(v);
      counts.vehicles++;
      return v;
    }

    function applyVehicleRow(row) {
      var name = String(row.Name || '').trim();
      if (!name || name === 'NameVehicle') return;
      var k = name.toLowerCase();
      var v = ensureVehicle(name);
      if (!v) return;
      var fresh = !!newVehicles[v.id];
      var target = fresh ? v : copyRecord(v);
      var changed = false;
      if (!target.make && row.Brand) { target.make = String(row.Brand).trim(); changed = true; }
      if (!target.model && row.Model) { target.model = String(row.Model).trim(); changed = true; }
      if (!target.plate && row.Plate) { target.plate = String(row.Plate).trim(); changed = true; }
      var yr = parseInt(row.Year, 10);
      if (!target.year && yr >= 1900 && yr <= 2100) { target.year = yr; changed = true; }
      if (!changed) return;
      target.updatedAt = stamp();
      target.origin = origin;
      if (!fresh) { byName[k] = target; out.push(target); }
    }

    function trackOdo(v, odo) {
      if (!v || !newVehicles[v.id] || !(odo > 0)) return;
      if (minOdo[v.id] == null || odo < minOdo[v.id]) minOdo[v.id] = odo;
    }

    function entryVehicle(row) {
      var vehName = String(row.Vehicle || '').trim();
      if (vehName === 'NameVehicle') return { example: true };
      if (!vehName) return null;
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
      var key = ['fuel', v.id, date, odo || '', amount, row.Fuel || '', row.GasStation || ''].join('|');
      var rec = {
        id: stableId('dv-exp', key), type: 'expense', vehicleId: v.id, date: date,
        category: 'Fuel', amount: amount, notes: drivvoNotes(parts),
        updatedAt: stamp(), origin: origin
      };
      if (odo != null) rec.odometer = odo;
      trackOdo(v, odo || 0);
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
      var key = ['service', v.id, date, odo, cost, svcName].join('|');
      var rec = {
        id: stableId('dv-svc', key), type: 'service', vehicleId: v.id, date: date,
        odometer: odo, place: String(row.Local || '').trim(), title: '',
        items: [{ name: svcName, cost: cost }], discount: 0,
        notes: String(row.Notes || '').trim(), updatedAt: stamp(), origin: origin
      };
      trackOdo(v, odo);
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
      var key = ['expense', v.id, date, odo || '', amount, name].join('|');
      var rec = {
        id: stableId('dv-exp', key), type: 'expense', vehicleId: v.id, date: date,
        category: cat, amount: amount, notes: drivvoNotes(parts),
        updatedAt: stamp(), origin: origin
      };
      if (odo != null) rec.odometer = odo;
      trackOdo(v, odo || 0);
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
      var key = ['income', v.id, date, odo || '', amount, name].join('|');
      var rec = {
        id: stableId('dv-inc', key), type: 'income', vehicleId: v.id, date: date,
        source: source, amount: amount, notes: drivvoNotes(parts),
        updatedAt: stamp(), origin: origin
      };
      if (odo != null) rec.odometer = odo;
      trackOdo(v, odo || 0);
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

    return { ok: true, records: out, counts: counts };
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
        lastSyncAt: Number(settings.lastSyncAt) || 0,
        appearance: (settings.appearance === 'light' || settings.appearance === 'dark') ? settings.appearance : 'system',
        selectedVehicleId: typeof settings.selectedVehicleId === 'string' ? settings.selectedVehicleId : ''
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
    reminderStatus: reminderStatus,
    completedFields: completedFields,
    activeReminders: activeReminders,
    sortReminders: sortReminders,
    group: group,
    money: money,
    fmtDate: fmtDate,
    monthKeyLabel: monthKeyLabel,
    parseNum: parseNum,
    csvRows: csvRows,
    parseDrivvoSections: parseDrivvoSections,
    importDrivvoCsv: importDrivvoCsv,
    normalizeDoc: normalizeDoc
  };
});
