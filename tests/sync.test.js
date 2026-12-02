/* Local-first sync engine: two devices + one fake Firestore that can go offline. */
const { load, memDB, check, summary } = require('./helpers');
const w = load(['sync.js'], { navigator: { onLine: true } });
global.navigator = { onLine: true };
const KEYS = { patients: 'PID', users: 'UserName', settings: 'key', sequenceCounters: 'PeriodKey', accountingPeriods: 'PeriodKey', monthlyArchives: 'ArchiveID', outbox: 'id', syncState: 'key', syncConflicts: 'id', learningStatistics: 'key' };
const LOCAL_ONLY = new Set(['outbox', 'syncState', 'syncConflicts', 'learningStatistics']);
const CHECKED = new Set(['patients', 'accountingPeriods', 'monthlyArchives']);
let clock = Date.parse('2026-12-02T08:00:00Z');
const tick = () => new Date(clock += 1000).toISOString();

function fakeRemote(cloud) {
  const net = () => { if (cloud.down) throw Object.assign(new Error('offline'), { code: 'unavailable' }); };
  const col = s => (cloud.data[s] = cloud.data[s] || new Map());
  const stamp = r => ({ ...JSON.parse(JSON.stringify(r)), _srv: ++cloud.srv });
  const R = {
    open: async () => { net(); R.opened = true; }, user: () => 'clinic@test', batchable: s => !CHECKED.has(s) && s !== 'sequenceCounters',
    all: async s => { net(); return [...col(s).values()].map(x => ({ ...x })); },
    since: async (s, ms) => { net(); return [...col(s).values()].filter(x => (x._srv || 0) > ms).map(x => ({ ...x })); },
    tombstones: async ms => { net(); return [...col('_deleted').values()].filter(x => x._srv > ms); },
    findByRegId: async id => { net(); return [...col('patients').values()].find(x => x.RegID === id) || null; },
    put: async (s, rec) => {
      net(); const k = String(rec[KEYS[s]]); const cur = col(s).get(k);
      if (s === 'sequenceCounters') { const last = Math.max((cur && cur.Last) || 0, rec.Last || 0); col(s).set(k, stamp({ ...rec, Last: last })); return last !== rec.Last ? { merged: { ...rec, Last: last } } : { ok: true }; }
      if (cur && (cur._updatedAt || '') > (rec._updatedAt || '')) return { conflict: true, remote: { ...cur } };
      col(s).set(k, stamp(rec)); return { ok: true };
    },
    putMany: async (s, recs) => { net(); recs.forEach(r => col(s).set(String(r[KEYS[s]]), stamp(r))); },
    del: async (s, key, at) => { net(); col(s).delete(String(key)); col('_deleted').set(`${s}__${key}`, stamp({ store: s, key: String(key), _updatedAt: at })); },
    allocate: async (key, build) => {
      net(); if (cloud.slowCommit) { await new Promise(r => setTimeout(r, 50)); }
      const c = col('sequenceCounters').get(key); let n = ((c && c.Last) || 0) + 1;
      for (;; n++) { const rec = build(n); if (col('patients').has(String(rec.PID))) continue; col('patients').set(String(rec.PID), stamp(rec)); col('sequenceCounters').set(key, stamp({ PeriodKey: key, Last: n, _updatedAt: tick() })); return rec; }
    },
  };
  return R;
}

function device(name, cloud) {
  const db = memDB(KEYS);
  const local = { all: s => db.all(s), get: (s, k) => db.get(s, k), putRaw: (s, o) => db.put(s, o), delRaw: (s, k) => db.del(s, k) };
  const sync = w.RW_Sync.createSync({ local, keys: KEYS, localOnly: LOCAL_ONLY });
  const q = (s, k, op, at) => db.put('outbox', { id: `${s}|${k}`, store: s, key: k, op, at });
  const D = {
    name, db, sync,
    put: async (s, o) => { const r = { ...o, _rev: (o._rev || 0) + 1, _updatedAt: tick() }; await db.put(s, r); await q(s, r[KEYS[s]], 'put', r._updatedAt); return r; },
    del: async (s, k) => { await db.del(s, k); await q(s, k, 'del', tick()); },
    alloc: (key, build) => sync.allocate(key, n => ({ ...build(n), _updatedAt: tick() }), async (k, b) => {
      const c = await db.get('sequenceCounters', k); let n = ((c && c.Last) || 0) + 1; let rec = b(n);
      while (await db.get('patients', rec.PID)) { n++; rec = b(n); }
      await db.put('patients', rec); await q('patients', rec.PID, 'put', rec._updatedAt);
      const st = tick(); await db.put('sequenceCounters', { PeriodKey: k, Last: n, _updatedAt: st }); await q('sequenceCounters', k, 'put', st);
      return rec;
    }),
  };
  return D;
}
const pidFor = (k, n) => Number(k.slice(2, 4) + k.slice(5, 7)) * 1000 + n;

(async () => {
  console.log('Legacy cloud data + first connection (reconcile)');
  const cloud = { data: {}, srv: 0, down: false };
  cloud.data.patients = new Map([['2511005', { PID: 2511005, PName: 'cloud legacy', RTXT: 'cloud text' }]]);
  const A = device('A', cloud), B = device('B', cloud);
  await A.db.put('patients', { PID: 2511005, PName: 'stale local', RTXT: '' });   // stale copy, no stamps
  await A.put('patients', { PID: 2511999, PName: 'only on A', DT: '2025-11-09' });
  await A.sync.start({}, fakeRemote(cloud));
  check('legacy cloud record (no timestamps) wins over stale local copy', (await A.db.get('patients', 2511005)).PName === 'cloud legacy');
  check('local-only record uploaded', cloud.data.patients.has('2511999'));
  check('outbox empty after sync', (await A.db.all('outbox')).length === 0);
  await B.sync.start({}, fakeRemote(cloud));
  check('new device B downloads everything', (await B.db.all('patients')).length === 2);

  console.log('Offline work + automatic upload');
  cloud.down = true;
  const r1 = await A.put('patients', { PID: 2612050, PName: 'written offline', RTXT: '<div>report offline</div>', DT: '2026-12-02' });
  await A.sync.syncNow();
  check('offline: change kept locally and queued', (await A.db.get('patients', 2612050)).PName === 'written offline' && (await A.db.all('outbox')).length === 1);
  check('offline: sync reports disconnected, no data lost', A.sync.state.connected === false);
  cloud.down = false;
  await A.sync.syncNow(); await B.sync.syncNow();
  check('back online: queued change reached the cloud and device B', cloud.data.patients.has('2612050') && !!(await B.db.get('patients', 2612050)));
  void r1;

  console.log('Concurrent edits (newer wins, loser kept)');
  const a = await A.db.get('patients', 2612050), b = await B.db.get('patients', 2612050);
  cloud.down = true;
  await A.put('patients', { ...a, RTXT: 'edit by A (older)' });
  cloud.down = false;
  await B.put('patients', { ...b, RTXT: 'edit by B (newer)' });
  await B.sync.syncNow(); await A.sync.syncNow();
  check('both devices converge on the newer edit', (await A.db.get('patients', 2612050)).RTXT === 'edit by B (newer)' && cloud.data.patients.get('2612050').RTXT === 'edit by B (newer)');
  const conf = await A.db.all('syncConflicts');
  check('losing version saved in syncConflicts (never silently lost)', conf.length === 1 && conf[0].mine.RTXT === 'edit by A (older)');

  console.log('Deletes propagate (tombstones)');
  await A.del('patients', 2511999); await A.sync.syncNow(); await B.sync.syncNow();
  check('delete on A removes record on B', !(await B.db.get('patients', 2511999)));

  console.log('Monthly numbering across devices');
  const base = { PName: 'p', DT: '2026-12-02', PeriodKey: '2026-12' };
  const build = n => ({ ...base, PID: pidFor('2026-12', n), MonthlyNumber: n });
  const nums = [];
  for (let i = 0; i < 3; i++) { nums.push((await A.alloc('2026-12', build)).MonthlyNumber); nums.push((await B.alloc('2026-12', build)).MonthlyNumber); }
  check('online: two devices alternate -> 1..6 unique', nums.join() === '1,2,3,4,5,6', nums);
  await A.sync.syncNow(); await B.sync.syncNow();   // both devices up to date before the outage
  cloud.down = true;
  const offA = await A.alloc('2026-12', build), offB = await B.alloc('2026-12', build);
  check('offline: provisional records with unique PIDs', offA.SeqProvisional && offB.SeqProvisional && offA.PID !== offB.PID);
  check('offline: duplicate monthly number possible and flagged', offA.MonthlyNumber === offB.MonthlyNumber && offA.MonthlyNumber === 7);
  cloud.down = false; await A.sync.syncNow(); await B.sync.syncNow(); await A.sync.syncNow();
  const dec = [...cloud.data.patients.values()].filter(p => p.PeriodKey === '2026-12');
  check('after reconnect both provisional records uploaded (none lost)', dec.length === 8);
  check('counter in cloud = 7 (max, never lowered)', cloud.data.sequenceCounters.get('2026-12').Last === 7);
  const next = await A.alloc('2026-12', build);
  check('next online number continues at 8', next.MonthlyNumber === 8);

  console.log('Registration that timed out but committed late (RegID)');
  const C = device('C', cloud); await C.sync.start({}, fakeRemote(cloud));
  const reg = { ...base, PID: 2612777, MonthlyNumber: 9, RegID: 'Rlate', SeqProvisional: false, _updatedAt: tick() };
  cloud.data.patients.set('2612777', { ...reg, _srv: ++cloud.srv });            // the online transaction committed
  await C.db.put('patients', { ...reg, PID: 2612900555, SeqProvisional: true }); // ...but C fell back to a provisional record
  await C.db.put('outbox', { id: 'patients|2612900555', store: 'patients', key: 2612900555, op: 'put', at: reg._updatedAt });
  await C.sync.syncNow();
  check('duplicate provisional registration dropped, real one kept', !(await C.db.get('patients', 2612900555)) && !!(await C.db.get('patients', 2612777)) && !cloud.data.patients.has('2612900555'));

  console.log('Sequence counters merge with max');
  await A.put('sequenceCounters', { PeriodKey: '2027-01', Last: 3 }); await A.sync.syncNow();
  await B.put('sequenceCounters', { PeriodKey: '2027-01', Last: 1 }); await B.sync.syncNow();
  check('lower counter from another device never lowers the cloud counter', cloud.data.sequenceCounters.get('2027-01').Last === 3 && (await B.db.get('sequenceCounters', '2027-01')).Last === 3);
  [A, B, C].forEach(d => d.sync.stop());
  summary();
})();
