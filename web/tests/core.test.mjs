import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const C = require('../core.js');

const V = (over = {}) => ({ id: 'v1', type: 'vehicle', name: 'Civic', distanceUnit: 'km', initialOdometer: 1000, updatedAt: 1, origin: 'devA', ...over });
const svc = (id, extra = {}) => {
  const { cost, ...rest } = extra;
  return {
    id, type: 'service', vehicleId: 'v1', date: '2026-01-10', odometer: 1500, place: 'Casa',
    items: cost != null ? [{ name: 'Oil change', cost }] : [{ name: 'Oil change', cost: 1200 }],
    updatedAt: 1, origin: 'devA', ...rest
  };
};
const exp = (id, extra = {}) => ({ id, type: 'expense', vehicleId: 'v1', date: '2026-01-15', category: 'Insurance', amount: 500, updatedAt: 1, origin: 'devA', ...extra });
const inc = (id, extra = {}) => ({ id, type: 'income', vehicleId: 'v1', date: '2026-01-20', source: 'Rideshare', amount: 4000, updatedAt: 1, origin: 'devA', ...extra });
const rem = (id, extra = {}) => ({ id, type: 'reminder', vehicleId: 'v1', title: 'Oil change', kind: 'Service', active: true, updatedAt: 1, origin: 'devA', ...extra });

// ---------- sync merge ----------

test('mergeRecords: newer wins, equal timestamps break by origin deterministically', () => {
  const local = [{ id: 'a', updatedAt: 100, origin: 'mac', value: 'old' }];
  const incoming = [{ id: 'a', updatedAt: 200, origin: 'android', value: 'new' }, { id: 'b', updatedAt: 50, origin: 'android', value: 'b' }];
  const m1 = C.mergeRecords(local, incoming);
  const m2 = C.mergeRecords(incoming, local);
  assert.equal(m1.find(r => r.id === 'a').value, 'new');
  assert.equal(m2.find(r => r.id === 'a').value, 'new');
  assert.equal(m1.length, 2);

  const tA = [{ id: 'x', updatedAt: 300, origin: 'aaa', value: 'A' }];
  const tB = [{ id: 'x', updatedAt: 300, origin: 'zzz', value: 'Z' }];
  assert.equal(C.mergeRecords(tA, tB)[0].value, 'Z');
  assert.equal(C.mergeRecords(tB, tA)[0].value, 'Z');
});

test('mergeRecords: older incoming edit never overwrites newer local', () => {
  const local = [{ id: 'a', updatedAt: 500, origin: 'mac', value: 'new' }];
  const incoming = [{ id: 'a', updatedAt: 100, origin: 'android', value: 'stale' }];
  assert.equal(C.mergeRecords(local, incoming)[0].value, 'new');
});

test('mergeRecords: tombstones win when newer, propagate, and can be revived by a newer edit', () => {
  const local = [{ id: 'a', updatedAt: 100, origin: 'mac', value: 'x' }];
  const incoming = [{ id: 'a', updatedAt: 200, origin: 'android', deleted: true }];
  const m = C.mergeRecords(local, incoming);
  assert.equal(m.length, 1);
  assert.equal(m[0].deleted, true);
  assert.equal(C.live(m).length, 0);
  const revived = C.mergeRecords(m, [{ id: 'a', updatedAt: 300, origin: 'mac', value: 'back' }]);
  assert.equal(C.live(revived).length, 1);
});

test('nextTimestamp is monotonic past the newest record', () => {
  const future = Date.now() + 10_000_000;
  assert.equal(C.nextTimestamp([{ id: 'a', updatedAt: future }]), future + 1);
});

// ---------- services ----------

test('serviceTotal sums line items and applies discount; flat cost still works', () => {
  assert.equal(C.serviceTotal({ items: [{ name: 'Air filter', cost: 14 }, { name: 'Oil change', cost: 45.5 }, { name: 'Oil filter', cost: 12 }], discount: 10 }), 61.5);
  assert.equal(C.serviceTotal({ cost: 100 }), 100);
  assert.equal(C.serviceTotal({ cost: 100, discount: 10 }), 90);
  assert.equal(C.serviceTotal({ items: [], cost: 50 }), 50);
  assert.equal(C.serviceTotal({ items: [{ name: 'Oil change', cost: 10 }], discount: 50 }), 0);
  assert.equal(C.serviceSummary({ items: [{ name: 'Air filter' }, { name: 'Oil change' }] }), 'Air filter, Oil change');
  assert.equal(C.serviceSummary({ serviceType: 'Tires' }), 'Tires');
  const records = [{ id: 's', type: 'service', vehicleId: 'v1', date: '2026-01-10', items: [{ name: 'Oil change', cost: 40 }, { name: 'Oil filter', cost: 10 }], discount: 5, updatedAt: 1, origin: 'a' }];
  assert.equal(C.totals(records, 'v1').services, 45);
});

// ---------- odometer ----------

test('latestOdometer and startingOdometer use initial reading and all entry kinds', () => {
  const v = V({ initialOdometer: 5000 });
  const records = [
    svc('s1', { odometer: 5400 }),
    exp('e1', { odometer: 5600, date: '2026-01-05' })
  ];
  assert.equal(C.latestOdometer(records, v), 5600);
  assert.equal(C.startingOdometer(records, v), 5000);
  const vNoInit = V({ initialOdometer: 0 });
  assert.equal(C.startingOdometer(records, vNoInit), 5400);
  assert.equal(C.latestOdometer(records, vNoInit), 5600);
});

// ---------- reports: totals, periods, distance, months, breakdown ----------

test('totals aggregate cost, income and balance in a date window', () => {
  const records = [
    svc('s1', { date: '2026-01-10', cost: 1200 }),
    exp('e1', { date: '2026-01-15', amount: 500 }),
    inc('i1', { date: '2026-02-03', amount: 4000 }),
    exp('d1', { date: '2026-02-03', amount: 999, deleted: true, updatedAt: 9 })
  ];
  const jan = C.totals(records, 'v1', '2026-01-01', '2026-01-31');
  assert.deepEqual([jan.services, jan.expenses, jan.income, jan.cost, jan.balance], [1200, 500, 0, 1700, -1700]);
  const all = C.totals(records, 'v1');
  assert.deepEqual([all.services, all.expenses, all.income, all.cost, all.balance], [1200, 500, 4000, 1700, 2300]);
  const other = C.totals(records, 'someone-else');
  assert.equal(other.cost, 0);
});

test('periodBounds returns inclusive windows and day counts', () => {
  assert.deepEqual(C.periodBounds('month', '2026-03-10'), { preset: 'month', from: '2026-03-01', to: '2026-03-10', days: 10 });
  assert.deepEqual(C.periodBounds('quarter', '2026-03-10'), { preset: 'quarter', from: '2026-01-01', to: '2026-03-10', days: 69 });
  assert.deepEqual(C.periodBounds('year', '2026-03-10'), { preset: 'year', from: '2026-01-01', to: '2026-03-10', days: 69 });
  assert.deepEqual(C.periodBounds('all', '2026-03-10', '2025-11-20'), { preset: 'all', from: '2025-11-20', to: '2026-03-10', days: 111 });
  assert.deepEqual(C.periodBounds('all', '2026-03-10', null), { preset: 'all', from: '2026-03-10', to: '2026-03-10', days: 1 });
  // month boundary math
  assert.equal(C.addMonthsISO('2026-01-31', 1), '2026-02-28');
  assert.equal(C.addMonthsISO('2024-01-31', 1), '2024-02-29');
  assert.equal(C.addMonthsISO('2026-12-15', 1), '2027-01-15');
});

test('distanceInPeriod derives distance from readings before and inside the window', () => {
  const v = V({ initialOdometer: 1000 });
  const records = [
    svc('s1', { date: '2026-01-05', odometer: 1000 }),
    svc('s2', { date: '2026-02-05', odometer: 1500 }),
    exp('e1', { date: '2026-03-05', odometer: 1900, category: 'Fuel', amount: 3000 }),
    inc('i1', { date: '2026-02-20', amount: 999 }) // no odometer
  ];
  assert.equal(C.distanceInPeriod(records, v, '2026-02-01', '2026-02-29'), 500);
  assert.equal(C.distanceInPeriod(records, v, '2026-03-01', '2026-03-31'), 400);
  assert.equal(C.distanceInPeriod(records, v, '2026-01-01', '2026-03-31'), 900);
  assert.equal(C.distanceInPeriod(records, v, '2026-04-01', '2026-04-30'), 0);
});

test('monthTotals buckets costs and income for the last N months', () => {
  const records = [
    svc('s1', { date: '2026-01-10', cost: 1200 }),
    exp('e1', { date: '2026-01-15', amount: 500 }),
    svc('s2', { date: '2026-02-02', cost: 300 }),
    inc('i1', { date: '2026-02-03', amount: 4000 }),
    exp('old', { date: '2025-11-01', amount: 100 }) // outside window
  ];
  const buckets = C.monthTotals(records, 'v1', 3, '2026-02-20');
  assert.deepEqual(buckets.map(b => b.key), ['2025-12', '2026-01', '2026-02']);
  assert.deepEqual([buckets[1].services, buckets[1].expenses, buckets[1].cost, buckets[1].balance], [1200, 500, 1700, -1700]);
  assert.deepEqual([buckets[2].cost, buckets[2].income, buckets[2].balance], [300, 4000, 3700]);
  assert.equal(buckets[0].cost, 0);
  assert.equal(buckets[1].label, 'Jan');
});

test('categoryBreakdown merges services and groups expenses by category, sorted desc', () => {
  const records = [
    svc('s1', { cost: 1200 }),
    exp('e1', { amount: 500, category: 'Parking' }),
    exp('e2', { amount: 500, category: 'Parking' }),
    exp('e3', { amount: 700, category: 'Insurance' }),
    inc('i1', { amount: 9999 }) // income excluded from cost breakdown
  ];
  const b = C.categoryBreakdown(records, 'v1', '2026-01-01', '2026-01-31');
  assert.deepEqual(b.map(x => [x.name, x.amount]), [['Services', 1200], ['Insurance', 700], ['Parking', 1000]].sort((a, b2) => b2[1] - a[1]));
});

test('timeline is newest-first across entry types', () => {
  const records = [
    svc('s1', { date: '2026-01-10' }),
    exp('e1', { date: '2026-02-01' }),
    inc('i1', { date: '2026-01-25' })
  ];
  assert.deepEqual(C.timeline(records, 'v1').map(r => r.id), ['e1', 'i1', 's1']);
});

// ---------- reminders ----------

test('reminderStatus classifies overdue, due soon and scheduled by date and odometer', () => {
  const v = V({ distanceUnit: 'km' });
  const today = '2026-03-10';
  let s = C.reminderStatus(rem('r', { dueDate: '2026-03-01' }), v, 5000, today);
  assert.equal(s.state, 'overdue');
  assert.match(s.reasons.join(' '), /9 days overdue/);
  s = C.reminderStatus(rem('r', { dueDate: '2026-03-10' }), v, 5000, today);
  assert.equal(s.state, 'soon');
  assert.match(s.reasons.join(' '), /due today/);
  s = C.reminderStatus(rem('r', { dueDate: '2026-03-25' }), v, 5000, today);
  assert.equal(s.state, 'soon');
  s = C.reminderStatus(rem('r', { dueDate: '2026-06-01' }), v, 5000, today);
  assert.equal(s.state, 'ok');
  s = C.reminderStatus(rem('r', { dueOdometer: 4400 }), v, 5000, today);
  assert.equal(s.state, 'overdue');
  assert.match(s.reasons.join(' '), /600 km overdue/);
  s = C.reminderStatus(rem('r', { dueOdometer: 5600 }), v, 5000, today);
  assert.equal(s.state, 'ok');
  assert.match(s.reasons.join(' '), /in 600 km/);
  s = C.reminderStatus(rem('r', { dueOdometer: 5300 }), v, 5000, today);
  assert.equal(s.state, 'soon');
  s = C.reminderStatus(rem('r', { dueDate: '2026-06-01', dueOdometer: 5200 }), v, 5000, today);
  assert.equal(s.state, 'soon');
  s = C.reminderStatus(rem('r', { active: false }), v, 5000, today);
  assert.equal(s.state, 'done');
});

test('completedFields advances recurring reminders and archives one-shot ones', () => {
  const today = '2026-03-10';
  let f = C.completedFields({ active: true, dueDate: '2026-01-31', repeatMonths: 1 }, today, 5000);
  assert.equal(f.dueDate, '2026-03-31');
  assert.equal(f.lastDoneAt, today);
  assert.equal(f.active, undefined);
  f = C.completedFields({ active: true, dueDate: '2026-03-01', repeatMonths: 12 }, today, 5000);
  assert.equal(f.dueDate, '2027-03-01');
  f = C.completedFields({ active: true, dueOdometer: 9000, repeatKm: 10000 }, today, 23500);
  assert.equal(f.dueOdometer, 29000);
  f = C.completedFields({ active: true, dueDate: '2026-03-09', repeatMonths: 6, dueOdometer: 6000, repeatKm: 5000 }, today, 6500);
  assert.equal(f.dueDate, '2026-09-09');
  assert.equal(f.dueOdometer, 11000);
  f = C.completedFields({ active: true, dueDate: '2026-03-01' }, today, 5000);
  assert.equal(f.active, false);
  assert.equal(f.dueDate, undefined);
});

test('sortReminders puts overdue before soon before scheduled and hides archived', () => {
  const v = V({ initialOdometer: 4000 });
  const records = [
    rem('r1', { title: 'Later', dueDate: '2026-09-01' }),
    rem('r2', { title: 'Soon', dueDate: '2026-03-20' }),
    rem('r3', { title: 'Late', dueDate: '2026-02-01' }),
    rem('r4', { title: 'Archived', dueDate: '2026-03-05', active: false })
  ];
  const sorted = C.sortReminders(records, v, '2026-03-10');
  assert.deepEqual(sorted.map(x => x.reminder.id), ['r3', 'r2', 'r1']);
  assert.deepEqual(sorted.map(x => x.status.state), ['overdue', 'soon', 'ok']);
});

// ---------- formatting & doc ----------

test('formatting helpers', () => {
  assert.equal(C.group(1234567.891, 2), '1,234,567.89');
  assert.equal(C.group(-1234, 0), '-1,234');
  assert.equal(C.money(1234.5, '₱'), '₱1,234.50');
  assert.equal(C.money(-20, '$'), '-$20.00');
  assert.equal(C.money(null, '$'), '$0.00');
  assert.equal(C.fmtDate('2026-03-05'), '5 Mar 2026');
  assert.equal(C.parseNum(' 1,234.5 '), 1234.5);
  assert.ok(Number.isNaN(C.parseNum('')));
  assert.equal(C.monthKeyLabel('2026-03'), 'Mar 2026');
  assert.equal(C.todayISO(new Date(2026, 2, 5)), '2026-03-05');
  assert.equal(C.daysBetween('2026-03-01', '2026-03-31'), 30);
});

test('currencies: PHP is the default, codes and legacy symbols map both ways', () => {
  assert.equal(C.DEFAULT_CURRENCY, 'PHP');
  assert.equal(C.CURRENCIES[0].code, 'PHP');
  assert.equal(C.CURRENCIES[0].symbol, '₱');
  assert.equal(C.currencySymbol('PHP'), '₱');
  assert.equal(C.currencySymbol('USD'), '$');
  assert.equal(C.currencySymbol('EUR'), '€');
  assert.equal(C.currencySymbol(undefined), '₱');
  assert.equal(C.currencyName('PHP'), 'Philippine peso');
  assert.equal(C.normalizeCurrency(undefined), 'PHP');
  assert.equal(C.normalizeCurrency(''), 'PHP');
  assert.equal(C.normalizeCurrency('php'), 'PHP');
  assert.equal(C.normalizeCurrency('₱'), 'PHP');
  assert.equal(C.normalizeCurrency('$'), 'USD');
  assert.equal(C.normalizeCurrency('R$'), 'BRL');
  assert.equal(C.normalizeCurrency('¥'), 'JPY');
  assert.equal(C.normalizeCurrency('Kz'), 'Kz'); // custom literal kept
  assert.equal(C.currencySymbol('Kz'), 'Kz');
  assert.equal(C.money(1234.5), '₱1,234.50');
  assert.equal(C.money(1234.5, C.currencySymbol('PHP')), '₱1,234.50');
  assert.equal(C.money(1234.5, C.currencySymbol('USD')), '$1,234.50');
});

test('normalizeDoc keeps records and defaults settings', () => {
  const doc = C.normalizeDoc('{"records":[{"id":"a"},{"no":1}],"settings":{"currency":"₱","syncPort":"47801"}}');
  assert.equal(doc.records.length, 1);
  assert.equal(doc.settings.currency, 'PHP');
  assert.equal(doc.settings.syncPort, 47801);
  assert.equal(C.normalizeDoc(null).records.length, 0);
  assert.equal(C.normalizeDoc(undefined).settings.syncPort, 47800);
  assert.equal(C.normalizeDoc(undefined).settings.currency, 'PHP');
  assert.equal(C.normalizeDoc({ settings: { currency: 'USD' } }).settings.currency, 'USD');
});

// ---------- Drivvo CSV import ----------

const drivvoTemplate = () => [
  'Fields with the name in red are Required.,,,,,,,,,,,,,,',
  'Fields with the name in black are Optional.,,,,,,,,,,,,,,',
  '"Sessions in blue, you should fill in only what you have data.",,,,,,,,,,,,,,',
  ',,,,,,,,,,,,,,',
  '##Settings,,,,,,,,,,,,,,',
  'Date,,,,,,,,,,,,,,',
  'yyyy-MM-dd HH:mm:ss,,,,,,,,,,,,,,',
  '##Vehicles,,,,,,,,,,,,,,',
  'Name,Brand,Model,Plate,FuelCapacity,Year,Notes,,,,,,,,',
  'NameVehicle,Brand,Model of Vehicle,AAA-1234,50,2015,,,,,,,,,',
  'Civic,Honda,Civic,ABC 1234,50,2019,,,,,,,,,',
  '##Refuelling,,,,,,,,,,,,,,',
  'Vehicle,Odometer,Date,TotalCost,Price,Amount,Fuel,FullTank,FreeCharging,GasStation,Latitude,Longitude,Reason,ForgetLast,Notes',
  'NameVehicle,18940,2017-10-25 13:25:40,177.72,3.49,50.92,Name of Fuel,Yes or No,Yes or No (Electric only),Name Station,0.0,0.0,Trabalho,Yes or No,',
  'Civic,15000,2026-01-05 08:00:00,2500.00,55.00,45.45,"Gasoline (91)",Yes,No,"Shell, Katipunan",0.0,0.0,,No,Top-up',
  '##Service,,,,,,,,,,,,,,',
  'Vehicle,Odometer,Date,TotalCost,ServiceName,Local,Latitude,Longitude,Notes,,,,,,,',
  'NameVehicle,18940,2017-10-25 13:25:40,177.72,Name,Local Service Name,0.0,0.0,,,,,,,,',
  'Civic,14200,2025-12-01 09:00:00,3200.00,"Oil change, filter",Casa Honda,0.0,0.0,Receipt 123,,,,,,,',
  '##Expense,,,,,,,,,,,,,,',
  'Vehicle,Odometer,Date,TotalCost,ExpenseName,Local,Latitude,Longitude,Reason,Notes,,,,,',
  'NameVehicle,18940,2017-10-25 13:25:40,177.72,Name,Local Expense Name,0.0,0.0,Trabalho,,,,,,,',
  'Civic,14100,2025-11-15 10:00:00,1200.00,Insurance,Manila,0.0,0.0,,Paid yearly,,,,,,,',
  'Civic,14150,2025-11-20 10:00:00,300.00,Parking fee,SM,0.0,0.0,,Overnight,,,,,,,',
  '##Income,,,,,,,,,,,,,,',
  'Vehicle,Odometer,Date,TotalCost,IncomeName,Notes,,,,,,,,,',
  'NameVehicle,18940,2017-10-25 13:25:40,177.72,Name,,,,,,,,,,',
  'Civic,14500,2025-12-10 18:00:00,4500.00,Uber,"Weekend ""driving""",,,,,,,,,,',
  '##Route,,,,,,,,,,,,,,',
  'Vehicle,InitialOdometer,StartDate,Origin,LatitudeOrigin,LongitudeOrigin,FinalOdometer,EndDate,Destination,LatitudeDestination,LongitudeDestination,ValueKm,Reason,Notes,',
  'NameVehicle,18940,2017-10-25 13:25:40,Local Origin Name,0.0,0.0,18950,2017-10-25 13:35:40,Local Destination Name,0.0,0.0,0.0,Trabalho,,',
  'Civic,14500,2025-12-11 08:00:00,Home,0.0,0.0,14520,2025-12-11 08:30:00,Office,0.0,0.0,0.0,Work,,',
  '',
  'For fleet management only,,,,,,,,,,,,,,',
  '##Drivers,,,,,,,,,,,,,,',
  'FirstName,LastName,Email,UserType,,,,,,,,,,,'
].join('\r\n');

test('importDrivvoCsv: maps the Drivvo template sections and ignores example rows', () => {
  const res = C.importDrivvoCsv(drivvoTemplate(), [], 'mac');
  assert.equal(res.ok, true);
  assert.deepEqual(res.counts, { vehicles: 1, refuelling: 1, services: 1, expenses: 2, income: 1, skipped: 0, routes: 1, drivers: 0 });

  const vehicle = res.records.find(r => r.type === 'vehicle');
  assert.equal(vehicle.name, 'Civic');
  assert.equal(vehicle.make, 'Honda');
  assert.equal(vehicle.model, 'Civic');
  assert.equal(vehicle.plate, 'ABC 1234');
  assert.equal(vehicle.year, 2019);
  assert.equal(vehicle.initialOdometer, 14100); // earliest reading across imported entries

  const fuel = res.records.find(r => r.type === 'expense' && r.category === 'Fuel');
  assert.equal(fuel.amount, 2500);
  assert.equal(fuel.date, '2026-01-05');
  assert.equal(fuel.odometer, 15000);
  assert.match(fuel.notes, /Gasoline \(91\)/);
  assert.match(fuel.notes, /45\.45 L/);
  assert.match(fuel.notes, /55\.00\/L/);
  assert.match(fuel.notes, /Full tank/);
  assert.match(fuel.notes, /Station: Shell, Katipunan/);
  assert.match(fuel.notes, /Top-up/);

  const service = res.records.find(r => r.type === 'service');
  assert.equal(service.items[0].name, 'Oil change, filter');
  assert.equal(service.items[0].cost, 3200);
  assert.equal(service.place, 'Casa Honda');
  assert.equal(service.odometer, 14200);
  assert.equal(service.date, '2025-12-01');
  assert.equal(service.notes, 'Receipt 123');

  const insurance = res.records.find(r => r.type === 'expense' && r.amount === 1200);
  assert.equal(insurance.category, 'Insurance');
  assert.equal(insurance.notes, 'Manila · Paid yearly');

  const parking = res.records.find(r => r.type === 'expense' && r.amount === 300);
  assert.equal(parking.category, 'Parking');
  assert.match(parking.notes, /SM/);
  assert.match(parking.notes, /Overnight/);

  const income = res.records.find(r => r.type === 'income');
  assert.equal(income.amount, 4500);
  assert.equal(income.source, 'Rideshare');
  assert.match(income.notes, /Uber/);
  assert.match(income.notes, /Weekend "driving"/);

  assert.equal(res.records.some(r => String(r.name || '').includes('NameVehicle')), false);
  assert.equal(res.records.some(r => r.type !== 'vehicle' && !r.vehicleId), false);
  assert.equal(res.records.some(r => r.name === 'Name'), false);
});

test('importDrivvoCsv: re-importing the same sheet yields identical ids and merges cleanly', () => {
  const first = C.importDrivvoCsv(drivvoTemplate(), [], 'mac');
  const second = C.importDrivvoCsv(drivvoTemplate(), first.records, 'mac');
  const vehicleId = first.records.find(r => r.type === 'vehicle').id;
  assert.equal(second.records.some(r => r.type === 'vehicle'), false); // existing vehicle matched by name
  assert.deepEqual(second.records.map(r => r.id), first.records.filter(r => r.id !== vehicleId).map(r => r.id));
  const merged = C.mergeRecords(first.records, second.records);
  assert.equal(merged.length, first.records.length);
});

test('importDrivvoCsv: falls back to Price x Amount, creates unknown vehicles, skips bad rows', () => {
  const csv = [
    '##Vehicles,',
    'Name,Brand,Model,Plate,FuelCapacity,Year,Notes',
    'Wigo,Toyota,Wigo,WIG 101,40,2020,',
    '##Refuelling,',
    'Vehicle,Odometer,Date,TotalCost,Price,Amount,Fuel,FullTank,FreeCharging,GasStation,Latitude,Longitude,Reason,ForgetLast,Notes',
    'Wigo,1000,2026-02-01 10:00:00,,50.00,20,Fuel,Yes,No,Station,0,0,,No,',
    'Wigo,bad-odo,not-a-date,100,2,3,Fuel,Yes,No,Station,0,0,,No,',
    'Ghost,500,2026-02-02 10:00:00,800,40,20,Diesel,No,Yes,,0,0,,No,',
    '##Expense,',
    'Vehicle,Odometer,Date,TotalCost,ExpenseName,Local,Latitude,Longitude,Reason,Notes',
    'Wigo,,2026-02-03 10:00:00,,Toll,Expressway,0,0,Trip,',
    'Wigo,,2026-02-03 11:00:00,500,Detailing,Home,0,0,,',
    '##Income,',
    'Vehicle,Odometer,Date,TotalCost,IncomeName,Notes',
    'Wigo,1100,2026-02-04 10:00:00,900,Delivery,Rush hour'
  ].join('\n');
  const res = C.importDrivvoCsv(csv, [], 'mac');
  assert.equal(res.ok, true);
  const fuel = res.records.find(r => r.type === 'expense' && r.category === 'Fuel');
  assert.equal(fuel.amount, 1000); // 50 x 20 when TotalCost is empty
  assert.equal(fuel.odometer, 1000);
  assert.equal(res.counts.skipped, 2); // bad date + missing amount

  const ghost = res.records.find(r => r.type === 'vehicle' && r.name === 'Ghost');
  assert.ok(ghost);
  assert.equal(res.counts.vehicles, 2);
  assert.equal(ghost.initialOdometer, 500);
  const ghostFuel = res.records.find(r => r.type === 'expense' && r.vehicleId === ghost.id);
  assert.match(ghostFuel.notes, /Free charging/);
  assert.match(ghostFuel.notes, /Diesel/);

  const wigo = res.records.find(r => r.type === 'vehicle' && r.name === 'Wigo');
  assert.equal(wigo.initialOdometer, 1000);
  const wigoIncome = res.records.find(r => r.type === 'income');
  assert.equal(wigoIncome.source, 'Delivery');
  assert.match(wigoIncome.notes, /Delivery/);
  assert.match(wigoIncome.notes, /Rush hour/);
  const otherExpense = res.records.find(r => r.type === 'expense' && r.amount === 500);
  assert.equal(otherExpense.category, 'Other');
  assert.match(otherExpense.notes, /Detailing/);
  assert.match(otherExpense.notes, /Home/);
});

test('importDrivvoCsv: rejects files without Drivvo sections and merges into an existing vehicle', () => {
  assert.equal(C.importDrivvoCsv('Name,Brand\nCivic,Honda', [], 'mac').ok, false);
  const existing = [{ id: 'v1', type: 'vehicle', name: 'Civic', make: '', model: '', plate: '', year: null, vehicleType: 'Car', distanceUnit: 'km', initialOdometer: 5000, updatedAt: 1, origin: 'devA' }];
  const csv = ['##Vehicles,', 'Name,Brand,Model,Plate,FuelCapacity,Year,Notes', 'Civic,Honda,Civic,ABC 1234,50,2019,', '##Service,', 'Vehicle,Odometer,Date,TotalCost,ServiceName,Local,Latitude,Longitude,Notes', 'Civic,5200,2026-01-02 09:00:00,1500,Oil change,Shop,0,0,'].join('\n');
  const res = C.importDrivvoCsv(csv, existing, 'mac');
  assert.equal(res.ok, true);
  const vehiclesOut = res.records.filter(r => r.type === 'vehicle');
  assert.equal(vehiclesOut.length, 1);
  assert.equal(vehiclesOut[0].id, 'v1');
  assert.equal(vehiclesOut[0].make, 'Honda');
  const svc = res.records.find(r => r.type === 'service');
  assert.equal(svc.vehicleId, 'v1');
});
