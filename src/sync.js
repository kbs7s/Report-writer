
/* ==================== Local-first sync with Firebase / Firestore ====================
 * The device database (IndexedDB) is ALWAYS the working database, online or offline.
 * Every change is written locally together with an entry in the local 'outbox' (same transaction).
 * When there is internet the sync engine:
 *   1. reconcile (first connection only): two-way merge, newer record wins (by _updatedAt)
 *   2. push    : sends outbox entries; a remote record that is newer is never overwritten —
 *                the remote version is taken and the local one is kept in 'syncConflicts'
 *   3. pull    : fetches records changed by other devices since the last server timestamp (_srv)
 *                and deletions (tombstones in the '_deleted' collection)
 * Monthly numbers are allocated in a Firestore transaction when online; offline they are
 * provisional (flagged) and protected against double registration with a RegID marker.
 */
(function () {
  'use strict';
  const nowIso = () => new Date().toISOString();
  const newer = (a, b) => (a || '') > (b || '');
  const isOnline = () => (typeof navigator === 'undefined' ? true : navigator.onLine !== false);
  const offlineErr = e => !isOnline() || /unavailable|offline|network|timeout|deadline|failed to fetch/i.test(String((e && (e.code || e.message)) || ''));
  const errText = e => (e && e.message) || String(e);

  function createSync({ local, keys, localOnly }) {
    const X = {
      remote: null, cfg: null, enabled: false, connected: false, running: false,
      onChange: () => {}, onRemoteChange: () => {}, onConflict: () => {},
      state: { enabled: false, online: isOnline(), connected: false, pending: 0, lastSync: null, conflicts: 0, error: null, user: null, needsLogin: false, syncing: false },
    };
    let loop = null, kickT = null;
    const emit = () => { X.state.online = isOnline(); X.state.connected = X.connected; X.state.enabled = X.enabled; X.onChange(X.state); };
    const synced = () => Object.keys(keys).filter(s => !localOnly.has(s));
    const castKey = (s, k) => (keys[s] === 'PID' ? Number(k) : k);
    const getMeta = async () => (await local.get('syncState', 'meta')) || { key: 'meta', cursors: {}, tombCursor: 0, reconciled: false };
    const pendingFor = async (s, k) => !!(await local.get('outbox', `${s}|${k}`));
    X.refreshPending = async () => { X.state.pending = (await local.all('outbox')).length; return X.state.pending; };

    X.start = async function (cfg, remote) {
      X.cfg = cfg; X.remote = remote; X.enabled = true;
      await X.refreshPending(); emit();
      clearInterval(loop); loop = setInterval(() => X.kick(), 30000);
      return X.connect();
    };
    X.stop = function () { X.enabled = false; X.connected = false; clearInterval(loop); emit(); };
    X.connect = async function (cred) {
      if (!X.enabled) return X.state;
      if (!isOnline()) { X.connected = false; emit(); return X.state; }
      try {
        await X.remote.open(X.cfg, cred);
        X.connected = true; X.state.user = X.remote.user(); X.state.needsLogin = false; X.state.error = null; emit();
        await X.syncNow();
      } catch (e) {
        X.connected = false; X.state.needsLogin = e && e.code === 'needs-login';
        X.state.error = offlineErr(e) && !X.state.needsLogin ? null : errText(e);   // no internet is a state, not an error
        emit();
      }
      return X.state;
    };
    X.kick = function () {
      if (!X.enabled) return;
      if (!X.connected) { if (isOnline() && !X.state.needsLogin) X.connect(); return; }
      clearTimeout(kickT); kickT = setTimeout(() => X.syncNow(), 400);
    };

    X.syncNow = async function () {
      if (!X.connected) { await X.connect(); return X.state; }
      if (X.running) return X.state;
      X.running = true; X.state.syncing = true; emit();
      try {
        const m = await getMeta();
        if (!m.reconciled) await reconcile(m);
        await push();
        await pull(m);
        X.state.lastSync = nowIso(); X.state.error = null;
      } catch (e) {
        if (offlineErr(e)) { X.connected = false; X.state.error = null; } else X.state.error = errText(e);
      } finally {
        X.running = false; X.state.syncing = false; await X.refreshPending(); emit();
      }
      return X.state;
    };

    /* ---- 1. first connection: two-way merge ---- */
    async function reconcile(m) {
      let changed = 0;
      for (const s of synced()) {
        const remoteRows = await X.remote.all(s);
        const lmap = new Map((await local.all(s)).map(r => [String(r[keys[s]]), r]));
        const rmap = new Map();
        let max = m.cursors[s] || 0;
        for (const r of remoteRows) {
          const k = String(r[keys[s]]); rmap.set(k, r); max = Math.max(max, r._srv || 0);
          const l = lmap.get(k);
          const takeRemote = !l
            || (s === 'sequenceCounters' ? (r.Last || 0) > (l.Last || 0) : newer(r._updatedAt, l._updatedAt))
            || (!r._updatedAt && !l._updatedAt && JSON.stringify(r) !== JSON.stringify(l)); // legacy cloud-primary data wins
          if (takeRemote && !(l && JSON.stringify(l) === JSON.stringify(r))) { await local.putRaw(s, r); changed++; }
        }
        for (const [k, l] of lmap) {
          const r = rmap.get(k);
          const pushIt = !r || (s === 'sequenceCounters' ? (l.Last || 0) > (r.Last || 0) : newer(l._updatedAt, r._updatedAt));
          if (pushIt) await local.putRaw('outbox', { id: `${s}|${l[keys[s]]}`, store: s, key: l[keys[s]], op: 'put', at: l._updatedAt || nowIso() });
        }
        m.cursors[s] = max;
      }
      for (const t of await X.remote.tombstones(0)) { m.tombCursor = Math.max(m.tombCursor || 0, t._srv || 0); changed += await applyTomb(t); }
      m.reconciled = true; m.reconciledAt = nowIso();
      await local.putRaw('syncState', m);
      if (changed) X.onRemoteChange(changed);
    }

    /* ---- 2. push local changes ---- */
    async function push() {
      const items = (await local.all('outbox')).sort((a, b) => String(a.at).localeCompare(String(b.at)));
      // bulk stores without conflict checks are sent in batches
      const bulk = new Map();
      for (const it of items) {
        if (it.op === 'del') { await X.remote.del(it.store, it.key, it.at); await done(it); continue; }
        const rec = await local.get(it.store, castKey(it.store, it.key));
        if (!rec) { await done(it); continue; }
        if (X.remote.batchable(it.store)) { if (!bulk.has(it.store)) bulk.set(it.store, []); bulk.get(it.store).push([it, rec]); continue; }
        if (it.store === 'patients' && rec.SeqProvisional && rec.RegID) {
          const real = await X.remote.findByRegId(rec.RegID);
          if (real && real.PID !== rec.PID) { // the online registration did commit after all: keep the real one
            await local.delRaw('patients', rec.PID); await local.putRaw('patients', real); await done(it); X.onRemoteChange(1); continue;
          }
        }
        const res = await X.remote.put(it.store, rec);
        if (res && res.conflict) {
          await local.putRaw('syncConflicts', { id: `${it.store}|${it.key}|${Date.now()}`, store: it.store, key: it.key, at: nowIso(), mine: rec, theirs: res.remote });
          await local.putRaw(it.store, res.remote);
          X.state.conflicts++; X.onConflict(it.store, rec, res.remote); X.onRemoteChange(1);
        } else if (res && res.merged) await local.putRaw(it.store, res.merged);
        await done(it);
      }
      for (const [s, list] of bulk) {
        for (let i = 0; i < list.length; i += 400) {
          const part = list.slice(i, i + 400);
          await X.remote.putMany(s, part.map(x => x[1]));
          for (const [it] of part) await done(it);
        }
      }
    }
    async function done(it) { const cur = await local.get('outbox', it.id); if (cur && cur.at === it.at && cur.op === it.op) await local.delRaw('outbox', it.id); }

    /* ---- 3. pull remote changes ---- */
    async function pull(m) {
      let changed = 0;
      for (const s of synced()) {
        const since = m.cursors[s] || 0;
        const rows = await X.remote.since(s, since);
        let max = since;
        for (const r of rows) {
          max = Math.max(max, r._srv || 0);
          const k = r[keys[s]];
          if (await pendingFor(s, k)) continue; // local change waiting: it will be pushed (and conflict-checked)
          const l = await local.get(s, castKey(s, k));
          if (s === 'sequenceCounters') { if (!l || (r.Last || 0) > (l.Last || 0)) { await local.putRaw(s, r); changed++; } continue; }
          if (!l || !newer(l._updatedAt, r._updatedAt)) {
            if (!l || JSON.stringify(l) !== JSON.stringify(r)) { await local.putRaw(s, r); changed++; }
          }
        }
        m.cursors[s] = max;
      }
      for (const t of await X.remote.tombstones(m.tombCursor || 0)) { m.tombCursor = Math.max(m.tombCursor || 0, t._srv || 0); changed += await applyTomb(t); }
      await local.putRaw('syncState', m);
      if (changed) X.onRemoteChange(changed);
    }
    async function applyTomb(t) {
      if (!keys[t.store] || localOnly.has(t.store)) return 0;
      if (await pendingFor(t.store, t.key)) return 0;
      const k = castKey(t.store, t.key);
      const l = await local.get(t.store, k);
      if (l && !newer(l._updatedAt, t._updatedAt)) { await local.delRaw(t.store, k); return 1; }
      return 0;
    }

    /** queue every local record for upload (admin "upload everything") */
    X.queueAll = async function () {
      let n = 0;
      for (const s of synced()) for (const r of await local.all(s)) { await local.putRaw('outbox', { id: `${s}|${r[keys[s]]}`, store: s, key: r[keys[s]], op: 'put', at: r._updatedAt || nowIso() }); n++; }
      await X.refreshPending(); emit(); return n;
    };
    /** forget sync position (next connection does a full two-way merge again) */
    X.resetCursors = async function () { await local.putRaw('syncState', { key: 'meta', cursors: {}, tombCursor: 0, reconciled: false }); };

    /** Allocate a monthly number: online -> Firestore transaction; offline -> provisional local number */
    X.allocate = async function (key, build, localAlloc) {
      const regId = 'R' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      const withReg = n => ({ ...build(n), RegID: regId });
      if (X.connected && isOnline()) {
        try {
          const rec = await withTimeout(X.remote.allocate(key, withReg), 10000);
          await local.putRaw('patients', rec);
          const c = await local.get('sequenceCounters', key);
          if (!c || (c.Last || 0) < rec.MonthlyNumber) await local.putRaw('sequenceCounters', { PeriodKey: key, Last: rec.MonthlyNumber, UpdatedAt: nowIso(), _updatedAt: nowIso() });
          return rec;
        } catch (e) { if (!offlineErr(e)) throw e; X.connected = false; emit(); }
      }
      const yymm = Number(key.slice(2, 4) + key.slice(5, 7));
      // provisional PID: YYMM9 + 10 random digits (15 digits, unique across devices, never clashes with YYMMnnn)
      const rnd = Math.floor(Math.random() * 1e10);
      return localAlloc(key, n => ({ ...withReg(n), PID: yymm * 1e11 + 9e10 + rnd, SeqProvisional: true }));
    };
    function withTimeout(p, ms) { return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('timeout'), { code: 'timeout' })), ms))]); }

    return X;
  }

  /* ==================== Firestore remote (compat SDK, loaded only when online) ==================== */
  function createFirestoreRemote({ keys, conflictChecked }) {
    const FB_VER = '10.12.2';
    const R = { fs: null, auth: null, prefix: '' };
    const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(Object.assign(new Error('تعذر تحميل مكتبة Firebase (لا يوجد اتصال)'), { code: 'unavailable' })); document.head.appendChild(s); });
    const conv = d => { const x = d.data(); if (x && x._srv && x._srv.toMillis) x._srv = x._srv.toMillis(); return x; };
    // the Firestore 'users' collection is reserved for service accounts (Firebase Console) → employee accounts sync in 'appUsers'
    const REMOTE_NAME = { users: 'appUsers' };
    const col = s => R.fs.collection(R.prefix + (REMOTE_NAME[s] || s));
    const ts = () => firebase.firestore.FieldValue.serverTimestamp();
    const since = ms => firebase.firestore.Timestamp.fromMillis(ms || 0);

    R.open = async function (cfg, cred) {
      const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
      if (!window.firebase) await loadScript(base + 'firebase-app-compat.js');
      if (!firebase.auth) await loadScript(base + 'firebase-auth-compat.js');
      if (!firebase.firestore) await loadScript(base + 'firebase-firestore-compat.js');
      const conf = Object.fromEntries(Object.entries(cfg.config || {}).filter(([, v]) => v !== '' && v != null));   // e.g. databaseURL: "" from init.json
      const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(conf);
      R.auth = firebase.auth(app);
      await new Promise(res => { const un = R.auth.onAuthStateChanged(() => { un(); res(); }); });
      if (cred && cred.email) await R.auth.signInWithEmailAndPassword(cred.email.trim(), cred.password);
      if (!R.auth.currentUser) {
        if (cfg.authMode === 'anonymous') await R.auth.signInAnonymously();
        else throw Object.assign(new Error('يلزم تسجيل الدخول بحساب المزامنة (البريد وكلمة السر) من ادوات النظام ← Firebase'), { code: 'needs-login' });
      }
      if (!R.fs) { R.fs = firebase.firestore(app); try { R.fs.settings({ ignoreUndefinedProperties: true, merge: true }); } catch (e) { /* already set */ } }
      R.prefix = cfg.prefix || '';
    };
    R.user = () => { const u = R.auth && R.auth.currentUser; return u ? (u.email || `anonymous (${u.uid.slice(0, 6)})`) : null; };
    R.signOut = () => (R.auth ? R.auth.signOut() : Promise.resolve());
    R.batchable = s => !conflictChecked.has(s) && s !== 'sequenceCounters';
    R.all = async s => (await col(s).get()).docs.map(conv);
    R.since = async (s, ms) => (await col(s).where('_srv', '>', since(ms)).get()).docs.map(conv);
    R.tombstones = async ms => (await col('_deleted').where('_srv', '>', since(ms)).get()).docs.map(conv);
    R.findByRegId = async id => { const q = await col('patients').where('RegID', '==', id).limit(1).get(); return q.empty ? null : conv(q.docs[0]); };
    R.put = async function (s, rec) {
      const ref = col(s).doc(String(rec[keys[s]]));
      return R.fs.runTransaction(async t => {
        const d = await t.get(ref);
        const cur = d.exists ? conv(d) : null;
        if (s === 'sequenceCounters') {
          const last = Math.max((cur && cur.Last) || 0, rec.Last || 0);
          t.set(ref, { ...rec, Last: last, _srv: ts() });
          return last !== rec.Last ? { merged: { ...rec, Last: last } } : { ok: true };
        }
        if (cur && newer(cur._updatedAt, rec._updatedAt)) return { conflict: true, remote: cur };
        t.set(ref, { ...rec, _srv: ts() });
        return { ok: true };
      });
    };
    R.putMany = async function (s, recs) {
      const b = R.fs.batch();
      recs.forEach(r => b.set(col(s).doc(String(r[keys[s]])), { ...r, _srv: ts() }));
      await b.commit();
    };
    R.del = async function (s, key, at) {
      const b = R.fs.batch();
      b.delete(col(s).doc(String(key)));
      b.set(col('_deleted').doc(`${s}__${key}`), { store: s, key: String(key), _updatedAt: at, _srv: ts() });
      await b.commit();
    };
    R.allocate = async function (key, build) {
      const cRef = col('sequenceCounters').doc(key);
      return R.fs.runTransaction(async t => {
        const c = await t.get(cRef);
        let n = ((c.exists && c.data().Last) || 0) + 1;
        for (let i = 0; i < 25; i++, n++) {
          const rec = build(n);
          const pRef = col('patients').doc(String(rec.PID));
          const d = await t.get(pRef);
          if (d.exists) continue;
          t.set(pRef, { ...rec, _srv: ts() });
          t.set(cRef, { PeriodKey: key, Last: n, UpdatedAt: nowIso(), _updatedAt: nowIso(), _srv: ts() });
          return rec;
        }
        throw new Error('تعذر حجز رقم شهري');
      });
    };
    return R;
  }

  window.RW_Sync = { createSync, createFirestoreRemote, newer };
})();
