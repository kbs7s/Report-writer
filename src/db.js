/* Safe storage helpers (Canvas/private-mode safe) */
const Store = {
  get(k, def = null) { try { const v = localStorage.getItem(k); return v === null ? def : v; } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
  sget(k, def = null) { try { const v = sessionStorage.getItem(k); return v === null ? def : v; } catch (e) { return def; } },
  sset(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } },
  sdel(k) { try { sessionStorage.removeItem(k); } catch (e) { /* ignore */ } },
};

/* Storage layer — compatible with the original ReportWriter IndexedDB ('report-writer') & Firestore schema.
 * v1 stores: patients, users, audit, settings  (unchanged, never cleared by upgrades)
 * v2 adds:   monthlyArchives, accountingPeriods, sequenceCounters, activityLog, backups (local only),
 *            dictionaryWords, dictionaryCorrections, medicalTerms, userDictionary, learningStatistics,
 *            reportQualityHistory
 * Every synced write is stamped with _rev/_updatedAt/_device so newer data is never overwritten by older data.
 */
(function () {
  'use strict';
  const DB_VERSION = 2;
  const STORES = {
    patients: 'PID', users: 'UserName', audit: 'id', settings: 'key',
    monthlyArchives: 'ArchiveID', accountingPeriods: 'PeriodKey', sequenceCounters: 'PeriodKey', activityLog: 'id',
    dictionaryWords: 'WordID', dictionaryCorrections: 'CorrectionID', medicalTerms: 'TermID', userDictionary: 'id',
    learningStatistics: 'key', reportQualityHistory: 'id', backups: 'id',
  };
  const LOCAL_ONLY = new Set(['backups']);                       // never sent to Firebase (contain full copies)
  const CONFLICT_CHECKED = new Set(['patients', 'accountingPeriods', 'monthlyArchives']);
  const DB_NAME = 'report-writer';
  const CFG_KEY = 'rw.backend';
  const DEVICE = Store.get('rw.device') || (() => { const d = 'd' + Math.random().toString(36).slice(2, 10); Store.set('rw.device', d); return d; })();

  const conflictError = (store, id) => Object.assign(new Error(`تم تعديل هذا السجل (${id}) من جهاز او نافذة اخرى بعد فتحه. اعد فتح الصفحة لرؤية النسخة الاحدث.`), { code: 'conflict', store, id });

  const LocalAdapter = {
    name: 'local',
    _db: null,
    oldVersion: null,
    open() {
      return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = e => {
          this.oldVersion = e.oldVersion;
          const db = req.result;
          // Additive only: existing stores and their records are left untouched.
          for (const [s, key] of Object.entries(STORES)) {
            if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: key });
          }
        };
        req.onsuccess = () => {
          this._db = req.result;
          this._db.onversionchange = () => { this._db.close(); alert('تم تحديث قاعدة البيانات من نافذة اخرى، سيتم اعادة تحميل الصفحة.'); location.reload(); };
          resolve();
        };
        req.onblocked = () => reject(new Error('اغلق النوافذ الاخرى المفتوحة لهذا البرنامج ثم اعد التحميل لاكمال ترقية قاعدة البيانات.'));
        req.onerror = () => reject(req.error);
      });
    },
    _tx(store, mode, fn) {
      return new Promise((resolve, reject) => {
        const tx = this._db.transaction(store, mode);
        const os = tx.objectStore(store);
        let result;
        const r = fn(os, tx);
        if (r) r.onsuccess = () => { result = r.result; };
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || tx._err);
      });
    },
    all(store) { return this._tx(store, 'readonly', os => os.getAll()); },
    get(store, id) { return this._tx(store, 'readonly', os => os.get(id)); },
    put(store, obj, baseRev) {
      if (!CONFLICT_CHECKED.has(store) || baseRev == null) return this._tx(store, 'readwrite', os => os.put(obj));
      return this._tx(store, 'readwrite', (os, tx) => {
        const g = os.get(obj[STORES[store]]);
        g.onsuccess = () => {
          if (g.result && (g.result._rev || 0) > baseRev) { tx._err = conflictError(store, obj[STORES[store]]); tx.abort(); return; }
          os.put(obj);
        };
      });
    },
    del(store, id) { return this._tx(store, 'readwrite', os => os.delete(id)); },
    clear(store) { return this._tx(store, 'readwrite', os => os.clear()); },
    bulkPut(store, arr) { return this._tx(store, 'readwrite', os => { arr.forEach(o => os.put(o)); }); },
    /* Atomic: read counter -> next free number -> write patient + counter in ONE transaction.
       IndexedDB serialises overlapping readwrite transactions (also across tabs), so two
       registrations can never receive the same number. */
    allocatePatient(key, build) {
      return new Promise((resolve, reject) => {
        const tx = this._db.transaction(['sequenceCounters', 'patients'], 'readwrite');
        const sc = tx.objectStore('sequenceCounters'), ps = tx.objectStore('patients');
        let result;
        const r = sc.get(key);
        r.onsuccess = () => {
          let n = ((r.result && r.result.Last) || 0) + 1;
          const attempt = () => {
            const rec = build(n);
            const g = ps.get(rec.PID);
            g.onsuccess = () => {
              if (g.result) { n++; attempt(); return; }
              ps.add(rec);
              sc.put({ PeriodKey: key, Last: n, UpdatedAt: new Date().toISOString(), _device: DEVICE });
              result = rec;
            };
          };
          attempt();
        };
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    },
  };

  const FB_VER = '10.12.2';
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('تعذر تحميل ' + src));
      document.head.appendChild(s);
    });
  }
  const isOfflineErr = e => !navigator.onLine || /unavailable|offline|network/i.test((e && (e.code || e.message)) || '');
  const FirebaseAdapter = {
    name: 'firebase',
    _fs: null,
    async open(cfg) {
      const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
      if (!window.firebase) await loadScript(base + 'firebase-app-compat.js');
      if (!firebase.firestore) await loadScript(base + 'firebase-firestore-compat.js');
      if (!firebase.auth) await loadScript(base + 'firebase-auth-compat.js');
      const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(cfg.config);
      if (!firebase.auth().currentUser) await firebase.auth(app).signInAnonymously();
      this._fs = firebase.firestore(app);
      try { await this._fs.enablePersistence({ synchronizeTabs: true }); } catch (e) { /* ignore */ }
      this._prefix = cfg.prefix || '';
    },
    _col(store) { return this._fs.collection(this._prefix + store); },
    _id(store, v) { return String(v); },
    _track(p) {
      DB.sync.pending++; DB._emit();
      return Promise.resolve(p).finally(() => {
        this._fs.waitForPendingWrites().then(() => { DB.sync.pending = 0; DB.sync.lastSync = new Date().toISOString(); DB._emit(); }).catch(() => {});
      });
    },
    async all(store) { const snap = await this._col(store).get(); return snap.docs.map(d => d.data()); },
    async get(store, id) { const d = await this._col(store).doc(this._id(store, id)).get(); return d.exists ? d.data() : undefined; },
    async put(store, obj, baseRev) {
      const ref = this._col(store).doc(this._id(store, obj[STORES[store]]));
      if (CONFLICT_CHECKED.has(store) && baseRev != null && navigator.onLine) {
        try {
          return await this._track(this._fs.runTransaction(async t => {
            const d = await t.get(ref);
            if (d.exists && (d.data()._rev || 0) > baseRev) throw conflictError(store, obj[STORES[store]]);
            t.set(ref, obj);
          }));
        } catch (e) { if (e.code === 'conflict' || !isOfflineErr(e)) throw e; }
      }
      // offline: queued by Firestore's persistence layer and sent when the connection returns
      return this._track(ref.set(obj));
    },
    del(store, id) { return this._track(this._col(store).doc(this._id(store, id)).delete()); },
    async clear(store) {
      const snap = await this._col(store).get();
      for (let i = 0; i < snap.docs.length; i += 400) {
        const b = this._fs.batch(); snap.docs.slice(i, i + 400).forEach(d => b.delete(d.ref)); await this._track(b.commit());
      }
    },
    async bulkPut(store, arr) {
      for (let i = 0; i < arr.length; i += 400) {
        const b = this._fs.batch();
        arr.slice(i, i + 400).forEach(o => b.set(this._col(store).doc(this._id(store, o[STORES[store]])), o));
        await this._track(b.commit());
      }
    },
    /* Firestore transaction: counter document + patient document are read and written atomically,
       so two devices registering at the same moment get different numbers (the loser retries). */
    async allocatePatient(key, build) {
      const cRef = this._col('sequenceCounters').doc(key);
      try {
        if (!navigator.onLine) throw Object.assign(new Error('offline'), { code: 'unavailable' });
        return await this._track(this._fs.runTransaction(async t => {
          const c = await t.get(cRef);
          let n = ((c.exists && c.data().Last) || 0) + 1;
          for (let i = 0; i < 25; i++, n++) {
            const rec = build(n);
            const pRef = this._col('patients').doc(String(rec.PID));
            const d = await t.get(pRef);
            if (d.exists) continue;
            t.set(pRef, rec);
            t.set(cRef, { PeriodKey: key, Last: n, UpdatedAt: new Date().toISOString(), _device: DEVICE });
            return rec;
          }
          throw new Error('تعذر حجز رقم شهري');
        }));
      } catch (e) {
        if (!isOfflineErr(e)) throw e;
        // Offline fallback: a unique provisional PID (cannot collide with another device) and a
        // provisional monthly number from the local cache. Duplicate numbers are detected and fixed
        // by the administrator before the month can be closed.
        const c = await cRef.get().catch(() => null);
        const n = ((c && c.exists && c.data().Last) || 0) + 1;
        const rec = build(n);
        const yymm = Number(key.slice(2, 4) + key.slice(5, 7));
        rec.PID = yymm * 1000000 + 900000 + (Date.now() % 100000);
        rec.SeqProvisional = true;
        this._track(cRef.set({ PeriodKey: key, Last: n, UpdatedAt: new Date().toISOString(), _device: DEVICE }));
        await this._track(this._col('patients').doc(String(rec.PID)).set(rec));
        return rec;
      }
    },
  };

  const DB = {
    STORES,
    LOCAL_ONLY,
    DB_VERSION,
    DEVICE,
    adapter: LocalAdapter,
    LocalAdapter,
    FirebaseAdapter,
    sync: { online: navigator.onLine, pending: 0, lastSync: null, conflicts: 0 },
    _emit() { try { window.dispatchEvent(new CustomEvent('rw-sync', { detail: this.sync })); } catch (e) { /* ignore */ } },
    getBackendConfig() {
      try { return JSON.parse(Store.get(CFG_KEY, '')) || { backend: 'local' }; } catch (e) { return { backend: 'local' }; }
    },
    setBackendConfig(cfg) { Store.set(CFG_KEY, JSON.stringify(cfg)); },
    async init() {
      const cfg = this.getBackendConfig();
      await LocalAdapter.open();
      if (cfg.backend === 'firebase' && cfg.config) {
        try { await FirebaseAdapter.open(cfg); this.adapter = FirebaseAdapter; }
        catch (e) { console.error(e); this.firebaseError = e.message || String(e); this.adapter = LocalAdapter; }
      }
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      window.addEventListener('online', () => { this.sync.online = true; this._emit(); });
      window.addEventListener('offline', () => { this.sync.online = false; this._emit(); });
    },
    _for(s) { return LOCAL_ONLY.has(s) ? LocalAdapter : this.adapter; },
    all(s) { return this._for(s).all(s); },
    get(s, id) { return this._for(s).get(s, id); },
    /** put stamps a new revision; for patients/periods/archives it fails with code 'conflict'
        if someone saved a newer revision since this record was loaded. */
    put(s, o) {
      if (LOCAL_ONLY.has(s)) return LocalAdapter.put(s, o);
      const baseRev = o._rev || 0;
      const rec = { ...o, _rev: baseRev + 1, _updatedAt: new Date().toISOString(), _device: DEVICE };
      return this._for(s).put(s, rec, baseRev).then(() => { o._rev = rec._rev; o._updatedAt = rec._updatedAt; })
        .catch(e => { if (e && e.code === 'conflict') { this.sync.conflicts++; this._emit(); } throw e; });
    },
    del(s, id) { return this._for(s).del(s, id); },
    clear(s) { return this._for(s).clear(s); },
    bulkPut(s, a) { return this._for(s).bulkPut(s, a); },
    allocatePatient(key, build) {
      const stamp = new Date().toISOString();
      return this.adapter.allocatePatient(key, n => ({ ...build(n), _rev: 1, _updatedAt: stamp, _device: DEVICE }));
    },
    /** Copy all synced stores; a record is only written when the source is newer (by _updatedAt) */
    async copy(from, to, onProgress) {
      const counts = {}; let skipped = 0;
      for (const s of Object.keys(STORES)) {
        if (LOCAL_ONLY.has(s)) continue;
        const rows = await from.all(s);
        const target = new Map((await to.all(s)).map(r => [String(r[STORES[s]]), r]));
        const newer = rows.filter(r => {
          const t = target.get(String(r[STORES[s]]));
          if (!t) return true;
          if ((t._updatedAt || '') > (r._updatedAt || '')) { skipped++; return false; }
          return JSON.stringify(t) !== JSON.stringify(r);
        });
        if (newer.length) await to.bulkPut(s, newer);
        counts[s] = newer.length;
        if (onProgress) onProgress(s, newer.length);
      }
      counts.skippedNewerOnTarget = skipped;
      return counts;
    },
  };
  window.DB = DB;
})();

