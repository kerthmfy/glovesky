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

// ---------- fuel economy + Fuelio import ----------

test('fuelStats: full-to-full segments fold partial fills and ignore a pre-baseline partial', () => {
  const fill = (id, odo, vol, amount, full, date) => ({ id, type: 'expense', vehicleId: 'v1', category: 'Fuel', date: date || '2026-01-01', odometer: odo, volume: vol, amount, fullTank: full, updatedAt: 1, origin: 'devA' });
  const records = [
    fill('f0', 900, 1, 50, false, '2025-12-20'),
    fill('f1', 1000, 3, 150, true, '2026-01-01'),
    fill('f2', 1030, 1, 60, false, '2026-01-05'),
    fill('f3', 1100, 2, 120, true, '2026-01-10'),
    fill('f4', 1120, 1, 60, false, '2026-01-15'),
    { id: 'e1', type: 'expense', vehicleId: 'v1', category: 'Insurance', date: '2026-01-02', amount: 999, updatedAt: 1, origin: 'devA' }
  ];
  const stats = C.fuelStats(records, 'v1');
  assert.equal(stats.segments.length, 1);
  const seg = stats.segments[0];
  assert.equal(seg.id, 'f3');
  assert.equal(seg.distance, 100);
  assert.equal(seg.volume, 3);
  assert.equal(seg.cost, 180);
  assert.ok(Math.abs(seg.kmPerL - 100 / 3) < 1e-9);
  assert.ok(Math.abs(seg.costPerKm - 1.8) < 1e-9);
  assert.equal(seg.fills, 2);
  assert.equal(stats.byId.f3, seg);
  assert.equal(stats.byId.f2, undefined);
  assert.equal(stats.latest, seg);
  assert.equal(stats.best, seg);
  assert.ok(Math.abs(stats.avgKmPerL - 100 / 3) < 1e-9);
  assert.equal(stats.entries.length, 5); // fuel entries only, newest first
  assert.equal(stats.entries[0].id, 'f4');
});

test('fuelStats: duplicate odometer readings never create negative segments', () => {
  const fill = (id, odo, vol, full) => ({ id, type: 'expense', vehicleId: 'v1', category: 'Fuel', date: '2026-01-01', odometer: odo, volume: vol, amount: 100, fullTank: full, updatedAt: 1, origin: 'devA' });
  const records = [fill('a', 1000, 3, true), fill('b', 1100, 2, true), fill('c', 1100, 2, true), fill('d', 1200, 2, true)];
  const stats = C.fuelStats(records, 'v1');
  assert.equal(stats.segments.length, 2);
  assert.ok(stats.segments.every(s => s.distance === 100 && s.kmPerL > 0));
});

test('importFuelioCsv: maps vehicles, fill-up logs and favorites; re-import is stable', () => {
  const csv = [
    '"## Vehicle"',
    '"Name","Description","DistUnit","FuelUnit","ConsumptionUnit","ImportCSVDateFormat","VIN","Insurance","Plate","Make","Model","Year","TankCount","Tank1Type","Tank2Type","Active","Tank1Capacity","Tank2Capacity","FuelUnitTank2","FuelConsumptionTank2","guid","lastupdated"',
    '"Gravissimo","","0","0","3","yyyy-MM-dd","","","O3258H","Yamaha","2026","2026","1","100","0","1","4.2","0.0","0","0","veh-guid","1782040547333"',
    '"## Log"',
    '"Data","Odo (km)","Fuel (litres)","Full","Price (optional)","km/l (optional)","latitude (optional)","longitude (optional)","City (optional)","Notes (optional)","Missed","TankNumber","FuelType","VolumePrice","StationID (optional)","ExcludeDistance","UniqueId","TankCalc","Weather","guid","lastupdated"',
    '"2026-12-24 22:13","12590.0","3.016","1","205.69","0.33","14.57","121.19","Antipolo - Shell","Full tank joy","0","1","106","68.2","759400","0.0","92","0.0",,"log-1","1798121641804"',
    '"2026-12-21 21:34","12500.0","3.0","0","200","","","","Petron - ","","0","1","106","66.67","232698","0.0","91","0.0",,"log-2","1798121641805"',
    '"bad-date","12510","1","1","70","","","","","","0","1","106","70","0","0","0","0",,"log-3","1"',
    '"## FavStations"',
    '"NameBrand","Latitude","Longitude","StationID","Description","CountryCode","guid","lastupdated"',
    '"Shell","14.5","121.1","759400","","PHL","fav-1","1"',
    '"Petron","14.5","121.1","232698","","PHL","fav-2","1"'
  ].join('\n');
  const res = C.importFuelioCsv(csv, [], 'mac');
  assert.equal(res.ok, true);
  assert.deepEqual(res.favorites, ['Shell', 'Petron']);
  assert.deepEqual(res.counts, { vehicles: 1, fillups: 2, favorites: 2, skipped: 1 });
  const v = res.records.find(r => r.type === 'vehicle');
  assert.equal(v.name, 'Gravissimo');
  assert.equal(v.make, 'Yamaha');
  assert.equal(v.model, '2026');
  assert.equal(v.year, 2026);
  assert.equal(v.plate, 'O3258H');
  assert.equal(v.tankCapacity, 4.2);
  assert.equal(v.distanceUnit, 'km');
  assert.equal(v.initialOdometer, 12500);
  const logs = res.records.filter(r => r.type === 'expense' && r.category === 'Fuel');
  assert.equal(logs.length, 2);
  const first = logs[0];
  assert.equal(first.date, '2026-12-24');
  assert.equal(first.odometer, 12590);
  assert.equal(first.volume, 3.016);
  assert.equal(first.amount, 205.69);
  assert.equal(first.pricePerUnit, 68.2);
  assert.equal(first.fullTank, true);
  assert.equal(first.station, 'Antipolo - Shell');
  assert.equal(first.notes, 'Full tank joy');
  assert.equal(first.vehicleId, v.id);
  assert.match(first.id, /^fl-/);
  const second = logs[1];
  assert.equal(second.fullTank, false);
  assert.equal(second.pricePerUnit, 66.67);
  assert.equal(second.station, 'Petron');
  const again = C.importFuelioCsv(csv, res.records, 'mac');
  assert.equal(again.ok, true);
  assert.deepEqual(again.records.map(r => r.id), logs.map(r => r.id));
  assert.equal(C.importFuelioCsv('##Vehicles,', [], 'mac').ok, false);
});

test('importFuelioCsv: converts gallons and offers a fallback vehicle for log-only files', () => {
  const csv = [
    '"## Vehicle"',
    '"Name","DistUnit","FuelUnit","Tank1Capacity"',
    '"Truck","1","1","20"',
    '"## Log"',
    '"Data","Odo (km)","Fuel (litres)","Full","Price (optional)","VolumePrice","guid"',
    '"2026-02-01","1000","2","1","","10","g1"'
  ].join('\n');
  const res = C.importFuelioCsv(csv, [], 'mac');
  assert.equal(res.ok, true);
  const v = res.records.find(r => r.type === 'vehicle');
  assert.equal(v.distanceUnit, 'mi');
  const log = res.records.find(r => r.type === 'expense');
  assert.ok(Math.abs(log.volume - 2 * 3.785411784) < 1e-3);
  assert.ok(Math.abs(log.pricePerUnit - 10 / 3.785411784) < 1e-3);
  assert.ok(Math.abs(log.amount - 20) < 0.01);
  const onlyLogs = ['"## Log"', '"Data","Odo (km)","Fuel (litres)","Full","Price (optional)","guid"', '"2026-02-02","50","1","1","50","x1"'].join('\n');
  const res2 = C.importFuelioCsv(onlyLogs, [], 'mac');
  assert.equal(res2.ok, true);
  assert.equal(res2.records.some(r => r.type === 'vehicle'), true);
  assert.equal(res2.counts.fillups, 1);
});

test('suggestMergeTarget matches plate, name, model or brand', () => {
  const existing = [
    { id: 'v1', type: 'vehicle', name: 'Mio Gravis', make: 'Yamaha', model: 'Mio Gravis (BKV3)', plate: '', year: null, updatedAt: 1 },
    { id: 'v2', type: 'vehicle', name: 'Civic', make: 'Honda', model: 'Civic', plate: 'ABC 1234', year: 2019, updatedAt: 1 }
  ];
  const byBrand = C.suggestMergeTarget({ name: 'Gravissimo', make: 'Yamaha', model: '2026', plate: 'O3258H' }, existing);
  assert.equal(byBrand.id, 'v1');
  assert.equal(byBrand.reason, 'Same brand');
  const byPlate = C.suggestMergeTarget({ name: 'Other', make: '', model: '', plate: 'abc-1234' }, existing);
  assert.equal(byPlate.id, 'v2');
  assert.equal(byPlate.reason, 'Same plate');
  assert.equal(C.suggestMergeTarget({ name: 'Nope', make: 'Suzuki', model: 'Raider', plate: 'X1' }, existing), null);
});

test('importFuelioCsv: merge folds fill-ups into an existing ride and updates blank details', () => {
  const drivvo = C.importDrivvoCsv([
    '##Vehicles,', 'Name,Brand,Model,Plate,FuelCapacity,Year,Notes',
    'Civic,Honda,Civic,,50,2019,',
    '##Service,', 'Vehicle,Odometer,Date,TotalCost,ServiceName,Local,Latitude,Longitude,Notes',
    'Civic,14500,2026-01-02 09:00:00,1500,Oil change,Shop,0,0,'
  ].join('\n'), [], 'mac');
  const target = drivvo.records.find(r => r.type === 'vehicle');
  assert.ok(target);

  const fuelio = [
    '"## Vehicle"',
    '"Name","Description","DistUnit","FuelUnit","ConsumptionUnit","ImportCSVDateFormat","VIN","Insurance","Plate","Make","Model","Year","TankCount","Tank1Type","Tank2Type","Active","Tank1Capacity"',
    '"Gravissimo","","0","0","3","yyyy-MM-dd","","","O3258H","Yamaha","2026","2026","1","100","0","1","4.2"',
    '"## Log"',
    '"Data","Odo (km)","Fuel (litres)","Full","Price (optional)","City (optional)","guid"',
    '"2026-12-24 22:13","12590.0","3.016","1","205.69","Antipolo - Shell","log-1"'
  ].join('\n');

  const preview = C.importFuelioCsv(fuelio, drivvo.records, 'mac');
  assert.equal(preview.ok, true);
  assert.equal(preview.vehiclesInfo.length, 1);
  assert.equal(preview.vehiclesInfo[0].name, 'Gravissimo');
  assert.equal(preview.vehiclesInfo[0].make, 'Yamaha');

  const merged = C.importFuelioCsv(fuelio, drivvo.records, 'mac', { mergeVehicleId: target.id });
  assert.equal(merged.ok, true);
  assert.equal(merged.counts.vehicles, 0);
  const vOut = merged.records.filter(r => r.type === 'vehicle');
  assert.equal(vOut.length, 1);
  assert.equal(vOut[0].id, target.id);
  assert.equal(vOut[0].name, 'Civic'); // keeps the ride's existing identity
  assert.equal(vOut[0].plate, 'O3258H');
  assert.equal(vOut[0].tankCapacity, 4.2);
  assert.equal(vOut[0].initialOdometer, 12590);
  const fill = merged.records.find(r => r.type === 'expense');
  assert.equal(fill.vehicleId, target.id);
  assert.equal(fill.amount, 205.69);
  assert.equal(fill.fullTank, true);
  assert.equal(merged.counts.fillups, 1);

  const combined = C.mergeRecords(drivvo.records, merged.records);
  assert.equal(C.vehicles(combined).length, 1);
  assert.equal(combined.filter(r => r.type === 'expense' && r.category === 'Fuel').length, 1);
});

test('importFuelioCsv: merging folds a previously separate Fuelio ride into the target without duplicates', () => {
  const drivvo = C.importDrivvoCsv([
    '##Vehicles,', 'Name,Brand,Model,Plate,FuelCapacity,Year,Notes',
    'Mio Gravis,Yamaha,Mio Gravis (BKV3),,,,',
    '##Service,', 'Vehicle,Odometer,Date,TotalCost,ServiceName,Local,Latitude,Longitude,Notes',
    'Mio Gravis,500,2025-12-05 00:00:00,250,Oil Change,,,,'
  ].join('\n'), [], 'mac');
  const fuelio = [
    '"## Vehicle"',
    '"Name","Description","DistUnit","FuelUnit","ConsumptionUnit","ImportCSVDateFormat","VIN","Insurance","Plate","Make","Model","Year","TankCount","Tank1Type","Tank2Type","Active","Tank1Capacity"',
    '"Gravissimo","","0","0","3","yyyy-MM-dd","","","O3258H","Yamaha","2026","2026","1","100","0","1","4.2"',
    '"## Log"',
    '"Data","Odo (km)","Fuel (litres)","Full","Price (optional)","City (optional)","guid"',
    '"2026-12-24 22:13","12590.0","3.016","1","205.69","Antipolo - Shell","log-1"'
  ].join('\n');
  // Both apps were imported separately before.
  const separate = C.importFuelioCsv(fuelio, drivvo.records, 'mac');
  const both = C.mergeRecords(drivvo.records, separate.records);
  assert.equal(C.vehicles(both).length, 2);
  const target = both.find(r => r.type === 'vehicle' && r.name === 'Mio Gravis');
  const oldFuelio = both.find(r => r.type === 'vehicle' && r.name === 'Gravissimo');
  assert.ok(target && oldFuelio);

  const merged = C.importFuelioCsv(fuelio, both, 'mac', { mergeVehicleId: target.id });
  const out = C.mergeRecords(both, merged.records);
  assert.equal(C.vehicles(out).length, 1);
  assert.equal(C.vehicles(out)[0].id, target.id);
  const fuels = out.filter(r => r.type === 'expense' && r.category === 'Fuel' && !r.deleted);
  assert.equal(fuels.length, 1);
  assert.equal(fuels[0].vehicleId, target.id);
  assert.equal(out.find(r => r.id === oldFuelio.id).deleted, true);

  // Re-importing the same file with the same target stays stable.
  const again = C.importFuelioCsv(fuelio, out, 'mac', { mergeVehicleId: target.id });
  const out2 = C.mergeRecords(out, again.records);
  assert.equal(C.vehicles(out2).length, 1);
  assert.equal(out2.filter(r => r.type === 'expense' && r.category === 'Fuel' && !r.deleted).length, 1);
});

test('importDrivvoCsv: merging into a differently named ride moves the entries and removes the old ride', () => {
  const drivvoCsv = [
    '##Vehicles,', 'Name,Brand,Model,Plate,FuelCapacity,Year,Notes',
    'Mio Gravis,Yamaha,Mio Gravis (BKV3),,,,',
    '##Service,', 'Vehicle,Odometer,Date,TotalCost,ServiceName,Local,Latitude,Longitude,Notes',
    'Mio Gravis,500,2025-12-05 00:00:00,250,Oil Change,,,,'
  ].join('\n');
  const fuelio = [
    '"## Vehicle"',
    '"Name","Description","DistUnit","FuelUnit","ConsumptionUnit","ImportCSVDateFormat","VIN","Insurance","Plate","Make","Model","Year","TankCount","Tank1Type","Tank2Type","Active","Tank1Capacity"',
    '"Gravissimo","","0","0","3","yyyy-MM-dd","","","O3258H","Yamaha","2026","2026","1","100","0","1","4.2"',
    '"## Log"',
    '"Data","Odo (km)","Fuel (litres)","Full","Price (optional)","City (optional)","guid"',
    '"2026-12-24 22:13","12590.0","3.016","1","205.69","Antipolo - Shell","log-1"'
  ].join('\n');
  const firstFuelio = C.importFuelioCsv(fuelio, [], 'mac');
  const firstDrivvo = C.importDrivvoCsv(drivvoCsv, firstFuelio.records, 'mac');
  const both = C.mergeRecords(firstFuelio.records, firstDrivvo.records);
  assert.equal(C.vehicles(both).length, 2);
  const target = both.find(r => r.type === 'vehicle' && r.name === 'Gravissimo');
  assert.ok(target);

  const merged = C.importDrivvoCsv(drivvoCsv, both, 'mac', { mergeVehicleId: target.id });
  assert.equal(merged.counts.vehicles, 0);
  const svc = merged.records.find(r => r.type === 'service');
  assert.equal(svc.vehicleId, target.id);
  const out = C.mergeRecords(both, merged.records);
  assert.equal(C.vehicles(out).length, 1);
  assert.equal(C.vehicles(out)[0].name, 'Gravissimo');
  assert.equal(out.filter(r => r.type === 'service' && !r.deleted).length, 1);
  assert.equal(out.find(r => r.type === 'vehicle' && r.name === 'Mio Gravis').deleted, true);

  const again = C.importDrivvoCsv(drivvoCsv, out, 'mac', { mergeVehicleId: target.id });
  const out2 = C.mergeRecords(out, again.records);
  assert.equal(out2.filter(r => r.type === 'service' && !r.deleted).length, 1);
});

test('normalizeDoc keeps favoriteStations, fuel odometer mode and station country', () => {
  const doc = C.normalizeDoc({ settings: { favoriteStations: ['Shell', ' Petron ', 'Shell', 42], fuelOdoMode: 'total', stationCountry: 'ph' } });
  assert.deepEqual(doc.settings.favoriteStations, ['Shell', 'Petron']);
  assert.equal(doc.settings.fuelOdoMode, 'total');
  assert.equal(doc.settings.stationCountry, 'PH');
  assert.equal(C.normalizeDoc({}).settings.fuelOdoMode, 'trip');
  assert.equal(C.normalizeDoc({ settings: { stationCountry: 'ALL' } }).settings.stationCountry, 'ALL');
  assert.equal(C.normalizeDoc({ settings: { stationCountry: 'nope' } }).settings.stationCountry, '');
  assert.ok(C.FUEL_TYPE_GROUPS.some(g => g.options.includes('91')));
  assert.ok(C.FUEL_TYPE_GROUPS.some(g => g.options.includes('Diesel')));
});



test('parseNum accepts comma decimals from numeric keyboards and thousands separators', () => {
  assert.equal(C.parseNum('68,2'), 68.2);
  assert.equal(C.parseNum('68,20'), 68.2);
  assert.equal(C.parseNum('0,125'), 0.125);
  assert.equal(C.parseNum('1,234'), 1234);
  assert.equal(C.parseNum('1,234.5'), 1234.5);
  assert.equal(C.parseNum('1.234,56'), 1234.56);
  assert.equal(C.parseNum('1,234,567.89'), 1234567.89);
  assert.ok(Number.isNaN(C.parseNum('abc')));
});

test('fuelAutoFill keeps the two fields typed last and derives the third', () => {
  const none = { volume: NaN, amount: NaN, pricePerUnit: NaN };
  // price/L declared first, then total cost -> litres follows every total keystroke
  let r = C.fuelAutoFill([], 'pricePerUnit', { ...none, pricePerUnit: 68.2 });
  assert.equal(r.field, '');
  assert.deepEqual(r.order, ['pricePerUnit']);
  r = C.fuelAutoFill(r.order, 'amount', { volume: NaN, amount: 2, pricePerUnit: 68.2 });
  assert.equal(r.field, 'volume');
  assert.ok(Math.abs(r.value - 2 / 68.2) < 1e-9);
  r = C.fuelAutoFill(r.order, 'amount', { volume: 0.029, amount: 200, pricePerUnit: 68.2 });
  assert.equal(r.field, 'volume');
  assert.ok(Math.abs(r.value - 200 / 68.2) < 1e-9);
  assert.deepEqual(r.order, ['pricePerUnit', 'amount']);
  // editing the price later keeps the total and re-derives litres
  r = C.fuelAutoFill(r.order, 'pricePerUnit', { volume: 2.933, amount: 200, pricePerUnit: 70 });
  assert.equal(r.field, 'volume');
  assert.ok(Math.abs(r.value - 200 / 70) < 1e-9);
  // typing into the derived field keeps the newest edit and derives another
  r = C.fuelAutoFill(['pricePerUnit', 'amount'], 'volume', { volume: 3, amount: 200, pricePerUnit: 68.2 });
  assert.equal(r.field, 'pricePerUnit');
  assert.ok(Math.abs(r.value - 200 / 3) < 1e-9);
  r = C.fuelAutoFill(['amount', 'volume'], 'amount', { volume: 3, amount: 210, pricePerUnit: 70 });
  assert.equal(r.field, 'pricePerUnit');
  assert.ok(Math.abs(r.value - 210 / 3) < 1e-9);
  // litres + total -> price; litres + price -> total
  r = C.fuelAutoFill(['volume'], 'amount', { volume: 3, amount: 200, pricePerUnit: NaN });
  assert.equal(r.field, 'pricePerUnit');
  assert.ok(Math.abs(r.value - 200 / 3) < 1e-9);
  r = C.fuelAutoFill(['volume'], 'pricePerUnit', { volume: 3, amount: NaN, pricePerUnit: 68.2 });
  assert.equal(r.field, 'amount');
  assert.ok(Math.abs(r.value - 3 * 68.2) < 1e-9);
  // missing or zero kept field clears the derived one instead of computing garbage
  r = C.fuelAutoFill(['pricePerUnit', 'amount'], 'amount', { volume: 2.933, amount: NaN, pricePerUnit: 68.2 });
  assert.equal(r.field, 'volume');
  assert.ok(Number.isNaN(r.value));
});

// ---------- report export (CSV + PDF) ----------

test('reportExportData and reportCsv cover the period, totals and details', () => {
  const v = V({ name: 'Civic', make: 'Honda', model: 'Civic', year: 2020, plate: 'ABC 123' });
  const records = [
    v,
    svc('s1', { date: '2026-01-10', cost: 1200, title: '60k service', place: 'Casa, "Main"' }),
    exp('e1', { date: '2026-01-15', category: 'Fuel', amount: 2000, odometer: 1600, volume: 29.3, pricePerUnit: 68.2, station: 'Shell', fullTank: true, fuelType: '95' }),
    inc('i1', { date: '2026-01-20', amount: 4000 }),
    exp('e2', { date: '2026-02-05', category: 'Toll', amount: 50 })
  ];
  const d = C.reportExportData(records, v, '2026-01-01', '2026-01-31', 'PHP');
  assert.equal(d.entries.length, 3);
  assert.equal(d.distance, 600);
  assert.equal(d.totals.cost, 3200);
  assert.equal(d.totals.income, 4000);
  assert.equal(d.totals.balance, 800);
  assert.equal(d.entries[1].category, 'Fuel');
  assert.equal(d.entries[1].volume, 29.3);
  assert.equal(d.entries[1].station, 'Shell');

  const csv = C.reportCsv(records, v, '2026-01-01', '2026-01-31', 'PHP');
  assert.ok(csv.startsWith('\uFEFFGlovesky report\r\n'));
  assert.ok(csv.includes('Vehicle,Civic\r\n'));
  assert.ok(csv.includes('Total cost,3200.00\r\n'));
  assert.ok(csv.includes('Balance,800.00\r\n'));
  assert.ok(csv.includes('2026-01-10,Service,Oil change,"60k service - Casa, ""Main""",1200.00,1500,,,,'));
  assert.ok(csv.includes('2026-01-15,Cost,Fuel,95,2000.00,1600,29.3,68.200,Shell,'));
  assert.ok(!csv.includes('2026-02-05'));
});

test('reportPdf is a valid ASCII PDF with correct xref offsets and escaped text', () => {
  const v = V({ name: 'Civic Café', make: 'Honda', model: 'Civic' });
  const records = [
    v,
    svc('s1', { date: '2026-01-10', cost: 1200, notes: 'Receipt (A) \u20b1 ok' }),
    exp('e1', { date: '2026-01-15', category: 'Fuel', amount: 2000, odometer: 1600, volume: 29.3, pricePerUnit: 68.2, station: 'Shell' })
  ];
  const pdf = C.reportPdf(records, v, '2026-01-01', '2026-01-31', 'PHP');
  assert.ok(pdf.startsWith('%PDF-1.4\n'));
  assert.ok(pdf.trim().endsWith('%%EOF'));
  assert.ok(pdf.includes(' 0 J 1 j '), 'GLVSKY wordmark is drawn as a vector logo');
  assert.ok(pdf.includes(' 1 J 1 j '), 'glovebox brand mark is drawn beside the wordmark');
  assert.ok(/^[\x00-\x7F]*$/.test(pdf), 'PDF bytes must be ASCII-only for the Android bridge');
  const start = Number(pdf.match(/startxref\n(\d+)\n/)[1]);
  assert.equal(pdf.slice(start, start + 4), 'xref');
  const entries = pdf.slice(start).match(/^(\d{10}) 00000 n $/gm) || [];
  assert.ok(entries.length >= 6);
  entries.forEach((line, i) => {
    const off = Number(line.split(' ')[0]);
    assert.ok(pdf.slice(off).startsWith((i + 1) + ' 0 obj\n'), 'xref offset for object ' + (i + 1));
  });
  assert.ok(pdf.includes('/Count 1'));
  // Café is written as a WinAnsi octal escape; peso in notes is transliterated in the PDF text.
  assert.ok(pdf.includes('Caf\\351'));
  assert.ok(pdf.includes('Receipt \\(A\\) PHP ok'));
});

test('reportPdf paginates long periods', () => {
  const v = V({ name: 'Civic' });
  const records = [v];
  for (let i = 0; i < 90; i++) {
    const day = String((i % 28) + 1).padStart(2, '0');
    records.push(exp('e' + i, { date: '2026-01-' + day, amount: 100 + i, notes: 'long note '.repeat(6) }));
  }
  const pdf = C.reportPdf(records, v, '2026-01-01', '2026-01-31', 'PHP');
  const count = Number(pdf.match(/\/Count (\d+)/)[1]);
  assert.ok(count > 1);
  assert.ok(pdf.includes('Page 1 of ' + count));
  assert.ok(pdf.includes('Entries \\(continued\\)'));
});

test('milestonesFor derives distance, fill-up and ownership milestones without storing records', () => {
  const y = new Date().getFullYear();
  const v = V({ name: 'Mio Gravis', initialOdometer: 500, purchaseDate: `${y - 2}-01-01` });
  const records = [v, exp('f1', { category: 'Fuel', odometer: 12000, volume: 4, amount: 300, date: '2026-01-02' })];
  for (let i = 0; i < 9; i++) records.push(exp('f' + (i + 2), { category: 'Fuel', odometer: 1000 + i, volume: 3, amount: 200, date: '2026-01-03' }));
  const ms = C.milestonesFor(records, v);
  const ids = ms.map(m => m.id);
  assert.ok(ids.includes('odo:1000'));
  assert.ok(ids.includes('odo:5000'));
  assert.ok(ids.includes('odo:10000'));
  assert.ok(ids.includes('fills:10'));
  assert.ok(ids.includes('years:2'));
  assert.equal(ms.find(m => m.id === 'odo:10000').title, '10,000 km with Mio Gravis');
  assert.equal(records.filter(r => r.type === 'milestone').length, 0);
});

test('hasYearEntries: true only for a vehicle with entries inside that calendar year', () => {
  const records = [
    V(),
    svc('s1', { date: '2026-04-01' }),
    exp('e1', { date: '2025-12-31' }),
    exp('e2', { date: '2027-01-01' }),
    exp('other', { date: '2026-06-01', vehicleId: 'v2' }),
    { ...exp('dead', { date: '2023-07-01' }), deleted: true, updatedAt: 2 },
    rem('r1', { dueDate: '2026-08-01' })
  ];
  assert.equal(C.hasYearEntries(records, 'v1', 2026), true);
  assert.equal(C.hasYearEntries(records, 'v1', 2027), true);
  assert.equal(C.hasYearEntries(records, 'v1', 2025), true);
  assert.equal(C.hasYearEntries(records, 'v1', 2024), false);
  assert.equal(C.hasYearEntries(records, 'v1', 2023), false);
  assert.equal(C.hasYearEntries(records, 'v2', 2026), true);
  assert.equal(C.hasYearEntries(records, 'v1', 'nope'), false);
  assert.equal(C.hasYearEntries([V(), rem('r1', { dueDate: '2026-08-01' })], 'v1', 2026), false);
});

test('rewindData collects the year, fuel, best tank, top station, spending and distance', () => {
  const v = V({ name: 'Mio Gravis', initialOdometer: 1000 });
  const records = [
    v,
    exp('f1', { date: '2026-01-05', category: 'Fuel', amount: 200, volume: 3, pricePerUnit: 66.67, odometer: 1100, station: 'Shell', fullTank: true }),
    exp('f2', { date: '2026-02-05', category: 'Fuel', amount: 300, volume: 4, pricePerUnit: 75, odometer: 1300, station: 'Shell', fullTank: true }),
    exp('f3', { date: '2026-03-05', category: 'Fuel', amount: 250, volume: 3.5, pricePerUnit: 71.43, odometer: 1550, station: 'Petron', fullTank: true }),
    svc('s1', { date: '2026-04-01', title: 'CVT service', items: [{ name: 'CVT service', cost: 900 }] }),
    exp('e1', { date: '2026-05-01', category: 'Insurance', amount: 1200 }),
    inc('i1', { date: '2026-06-01', amount: 500 }),
    exp('old', { date: '2025-12-01', category: 'Toll', amount: 999 })
  ];
  const d = C.rewindData(records, v, 2026);
  assert.equal(d.year, 2026);
  assert.equal(d.entries, 6);
  assert.equal(d.fills, 3);
  assert.equal(d.liters, 10.5);
  assert.equal(d.topStation, 'Shell');
  assert.equal(d.topStationCount, 2);
  assert.equal(d.sums.cost, 2850);
  assert.equal(d.sums.income, 500);
  assert.equal(d.sums.balance, 500 - 2850);
  assert.equal(d.distance, 550);
  assert.ok(Math.abs(d.bestKmPerL - 250 / 3.5) < 0.0001);
  assert.equal(d.topCategory.name, 'Insurance');
  assert.equal(d.topService.title, 'CVT service');
  assert.equal(d.topService.amount, 900);
});
