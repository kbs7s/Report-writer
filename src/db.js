/* Safe storage helpers (Canvas/private-mode safe) */
const Store = {
  get(k, def = null) { try { const v = localStorage.getItem(k); return v === null ? def : v; } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
  sget(k, def = null) { try { const v = sessionStorage.getItem(k); return v === null ? def : v; } catch (e) { return def; } },
  sset(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } },
  sdel(k) { try { sessionStorage.removeItem(k); } catch (e) { /* ignore */ } },
};

/* Storage layer — IndexedDB database 'report-writer' is always the working database.
 * v1 stores: patients, users, audit, settings  (unchanged, never cleared by upgrades)
 * v2 adds:   monthlyArchives, accountingPeriods, sequenceCounters, activityLog, backups,
 *            dictionaryWords, dictionaryCorrections, medicalTerms, userDictionary, learningStatistics,
 *            reportQualityHistory
 * v3 adds:   outbox, syncState, syncConflicts  (local-first Firebase sync, see sync.js)
 * v4 adds:   attachments (report photos, synced), localFiles (device-only: chosen PDF folder handle)
 * v5 adds:   referenceReports (reference library: built-in + every saved report, anonymous, synced)
 * Every write is stamped with _rev/_updatedAt/_device; with Firebase enabled the change and its outbox
 * entry are written in the same IndexedDB transaction, so nothing done offline can be lost.
 */
(function () {
  'use strict';
  const DB_VERSION = 5;
  const STORES = {
    patients: 'PID', users: 'UserName', audit: 'id', settings: 'key',
    monthlyArchives: 'ArchiveID', accountingPeriods: 'PeriodKey', sequenceCounters: 'PeriodKey', activityLog: 'id',
    dictionaryWords: 'WordID', dictionaryCorrections: 'CorrectionID', medicalTerms: 'TermID', userDictionary: 'id',
    learningStatistics: 'key', reportQualityHistory: 'id', backups: 'id',
    outbox: 'id', syncState: 'key', syncConflicts: 'id',
    attachments: 'id', localFiles: 'key',
    referenceReports: 'id',
  };
  // never sent to Firebase: backups (full copies), sync bookkeeping, per-device learning statistics
  const LOCAL_ONLY = new Set(['backups', 'outbox', 'syncState', 'syncConflicts', 'learningStatistics', 'localFiles']);
  const CONFLICT_CHECKED = new Set(['patients', 'accountingPeriods', 'monthlyArchives']);
  const DB_NAME = 'report-writer';
  const CFG_KEY = 'rw.backend';
  const DEVICE = Store.get('rw.device') || (() => { const d = 'd' + Math.random().toString(36).slice(2, 10); Store.set('rw.device', d); return d; })();
  const nowIso = () => new Date().toISOString();

  const conflictError = (store, id) => Object.assign(new Error(`تم تعديل هذا السجل (${id}) من جهاز او نافذة اخرى بعد فتحه. اعد فتح الصفحة لرؤية النسخة الاحدث.`), { code: 'conflict', store, id });
  const outboxEntry = (store, key, op, at) => ({ id: `${store}|${key}`, store, key, op, at: at || nowIso() });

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
    /** run fn(tx) in a transaction over one or more stores; resolves with whatever fn stored in box.v */
    _run(stores, mode, fn) {
      return new Promise((resolve, reject) => {
        const tx = this._db.transaction(stores, mode);
        const box = { v: undefined };
        fn(tx, box);
        tx.oncomplete = () => resolve(box.v);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx._err || tx.error);
      });
    },
    all(store) { return this._run(store, 'readonly', (tx, box) => { const r = tx.objectStore(store).getAll(); r.onsuccess = () => { box.v = r.result; }; }); },
    get(store, id) { return this._run(store, 'readonly', (tx, box) => { const r = tx.objectStore(store).get(id); r.onsuccess = () => { box.v = r.result; }; }); },
    /** all records whose string key starts with prefix (e.g. photos of one report: "PID-") */
    byPrefix(store, prefix) { return this._run(store, 'readonly', (tx, box) => { const r = tx.objectStore(store).getAll(IDBKeyRange.bound(prefix, prefix + '\uffff')); r.onsuccess = () => { box.v = r.result; }; }); },
    putRaw(store, obj) { return this._run(store, 'readwrite', tx => { tx.objectStore(store).put(obj); }); },
    delRaw(store, id) { return this._run(store, 'readwrite', tx => { tx.objectStore(store).delete(id); }); },
    /** put with optional optimistic revision check and optional outbox entry — atomically */
    put(store, obj, baseRev, queue) {
      return this._run(queue ? [store, 'outbox'] : store, 'readwrite', tx => {
        const os = tx.objectStore(store);
        const write = () => { os.put(obj); if (queue) tx.objectStore('outbox').put(outboxEntry(store, obj[STORES[store]], 'put', obj._updatedAt)); };
        if (!CONFLICT_CHECKED.has(store) || baseRev == null) return write();
        const g = os.get(obj[STORES[store]]);
        g.onsuccess = () => {
          if (g.result && (g.result._rev || 0) > baseRev) { tx._err = conflictError(store, obj[STORES[store]]); tx.abort(); return; }
          write();
        };
      });
    },
    del(store, id, queue) {
      return this._run(queue ? [store, 'outbox'] : store, 'readwrite', tx => {
        tx.objectStore(store).delete(id);
        if (queue) tx.objectStore('outbox').put(outboxEntry(store, id, 'del'));
      });
    },
    bulkPut(store, arr, queue) {
      return this._run(queue ? [store, 'outbox'] : store, 'readwrite', tx => {
        const os = tx.objectStore(store), ob = queue && tx.objectStore('outbox');
        arr.forEach(o => { os.put(o); if (ob) ob.put(outboxEntry(store, o[STORES[store]], 'put', o._updatedAt)); });
      });
    },
    clear(store, queue) {
      if (!queue) return this._run(store, 'readwrite', tx => { tx.objectStore(store).clear(); });
      return this._run([store, 'outbox'], 'readwrite', tx => {
        const os = tx.objectStore(store), ob = tx.objectStore('outbox');
        const k = os.getAllKeys();
        k.onsuccess = () => { k.result.forEach(id => ob.put(outboxEntry(store, id, 'del'))); os.clear(); };
      });
    },
    /* Atomic: read counter -> next free number -> write patient + counter in ONE transaction.
       IndexedDB serialises overlapping readwrite transactions (also across tabs), so two
       registrations on this device can never receive the same number. */
    allocatePatient(key, build, queue) {
      return this._run(queue ? ['sequenceCounters', 'patients', 'outbox'] : ['sequenceCounters', 'patients'], 'readwrite', (tx, box) => {
        const sc = tx.objectStore('sequenceCounters'), ps = tx.objectStore('patients');
        const r = sc.get(key);
        r.onsuccess = () => {
          let n = ((r.result && r.result.Last) || 0) + 1;
          const attempt = () => {
            const rec = build(n);
            const g = ps.get(rec.PID);
            g.onsuccess = () => {
              if (g.result) { n++; attempt(); return; }
              const stamp = nowIso();
              const counter = { PeriodKey: key, Last: n, UpdatedAt: stamp, _updatedAt: stamp, _device: DEVICE };
              ps.add(rec); sc.put(counter);
              if (queue) { const ob = tx.objectStore('outbox'); ob.put(outboxEntry('patients', rec.PID, 'put', rec._updatedAt)); ob.put(outboxEntry('sequenceCounters', key, 'put', stamp)); }
              box.v = rec;
            };
          };
          attempt();
        };
      });
    },
  };

  const DB = {
    STORES,
    LOCAL_ONLY,
    CONFLICT_CHECKED,
    DB_VERSION,
    DEVICE,
    adapter: LocalAdapter,
    LocalAdapter,
    Sync: null,
    get sync() { return this.Sync ? this.Sync.state : { enabled: false, online: navigator.onLine, connected: false, pending: 0, lastSync: null, conflicts: 0, error: null }; },
    get cloud() { return !!(this.Sync && this.Sync.enabled); },
    _emit() { try { window.dispatchEvent(new CustomEvent('rw-sync', { detail: this.sync })); } catch (e) { /* ignore */ } },
    getBackendConfig() {
      try { return JSON.parse(Store.get(CFG_KEY, '')) || { backend: 'local' }; } catch (e) { return { backend: 'local' }; }
    },
    setBackendConfig(cfg) { Store.set(CFG_KEY, JSON.stringify(cfg)); },
    _makeSync() {
      const local = { all: s => LocalAdapter.all(s), get: (s, k) => LocalAdapter.get(s, k), putRaw: (s, o) => LocalAdapter.putRaw(s, o), delRaw: (s, k) => LocalAdapter.delRaw(s, k) };
      const sync = RW_Sync.createSync({ local, keys: STORES, localOnly: LOCAL_ONLY });
      sync.onChange = () => this._emit();
      sync.onRemoteChange = n => { try { window.dispatchEvent(new CustomEvent('rw-remote-change', { detail: n })); } catch (e) { /* ignore */ } };
      sync.onConflict = (store, mine, theirs) => { try { window.dispatchEvent(new CustomEvent('rw-sync-conflict', { detail: { store, mine, theirs } })); } catch (e) { /* ignore */ } };
      return sync;
    },
    _makeRemote() {
      return window.RW_REMOTE_FACTORY ? window.RW_REMOTE_FACTORY({ keys: STORES, conflictChecked: CONFLICT_CHECKED })   // test hook
        : RW_Sync.createFirestoreRemote({ keys: STORES, conflictChecked: CONFLICT_CHECKED });
    },
    async init() {
      await LocalAdapter.open();
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      window.addEventListener('online', () => { this._emit(); if (this.Sync) this.Sync.kick(); });
      window.addEventListener('offline', () => this._emit());
      document.addEventListener('visibilitychange', () => { if (!document.hidden && this.Sync) this.Sync.kick(); });
      const cfg = this.getBackendConfig();
      // start sync in the background: the app never waits for the network
      if (cfg.backend === 'firebase' && cfg.config) { this.Sync = this._makeSync(); this.Sync.start(cfg, this._makeRemote()).catch(() => {}); }
    },
    /** connect this device to Firebase (needs internet once); data keeps working offline afterwards */
    async enableFirebase(cfg, cred) {
      this.setBackendConfig({ ...cfg, backend: 'firebase' });
      if (this.Sync) this.Sync.stop();
      this.Sync = this._makeSync();
      this.Sync.cfg = cfg; this.Sync.remote = this._makeRemote(); this.Sync.enabled = true;
      await this.Sync.refreshPending();
      const st = await this.Sync.connect(cred);
      if (st.connected) await this.Sync.start(cfg, this.Sync.remote);
      return st;
    },
    async disableFirebase() {
      const cfg = this.getBackendConfig();
      if (this.Sync) { try { if (this.Sync.remote && this.Sync.remote.signOut) await this.Sync.remote.signOut(); } catch (e) { /* ignore */ } this.Sync.stop(); }
      this.Sync = null;
      this.setBackendConfig({ ...cfg, backend: 'local' });
      this._emit();
    },
    syncNow() { return this.Sync ? this.Sync.syncNow() : Promise.resolve(this.sync); },
    _q(s) { return !!(this.Sync && this.Sync.enabled && !LOCAL_ONLY.has(s)); },
    all(s) { return LocalAdapter.all(s); },
    get(s, id) { return LocalAdapter.get(s, id); },
    byPrefix(s, prefix) { return LocalAdapter.byPrefix(s, prefix); },
    /** put stamps a new revision; for patients/periods/archives it fails with code 'conflict'
        if someone saved a newer revision since this record was loaded. */
    async put(s, o) {
      if (LOCAL_ONLY.has(s)) return LocalAdapter.putRaw(s, o);
      const baseRev = o._rev || 0;
      const rec = { ...o, _rev: baseRev + 1, _updatedAt: nowIso(), _device: DEVICE };
      try { await LocalAdapter.put(s, rec, baseRev, this._q(s)); }
      catch (e) { throw e; }
      o._rev = rec._rev; o._updatedAt = rec._updatedAt;
      if (this._q(s)) { this.Sync.state.pending++; this._emit(); this.Sync.kick(); }
    },
    async del(s, id) { await LocalAdapter.del(s, id, this._q(s)); if (this._q(s)) this.Sync.kick(); },
    async clear(s) { await LocalAdapter.clear(s, this._q(s)); if (this._q(s)) this.Sync.kick(); },
    async bulkPut(s, a) {
      const stamp = nowIso();
      const rows = LOCAL_ONLY.has(s) ? a : a.map(o => (o._updatedAt ? o : { ...o, _updatedAt: stamp }));
      await LocalAdapter.bulkPut(s, rows, this._q(s));
      if (this._q(s)) this.Sync.kick();
    },
    async allocatePatient(key, build) {
      const stamp = nowIso();
      const stamped = n => ({ ...build(n), _rev: 1, _updatedAt: stamp, _device: DEVICE });
      if (this.Sync && this.Sync.enabled) {
        const rec = await this.Sync.allocate(key, stamped, (k, b) => LocalAdapter.allocatePatient(k, b, true));
        this.Sync.kick();
        return rec;
      }
      return LocalAdapter.allocatePatient(key, stamped, false);
    },
  };
  window.DB = DB;
})();

