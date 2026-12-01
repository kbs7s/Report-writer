/* Storage layer.
 * Every screen talks only to `DB` (all/get/put/del/bulkPut/clear), so the backend can be
 * swapped without touching the UI:
 *   - LocalAdapter    : IndexedDB in the browser (default, works fully offline, also from file://)
 *   - FirebaseAdapter : Cloud Firestore (enabled from ادوات النظام -> Firebase), with offline cache
 * Stores (Access tables):  patients (PDATA, key PID) · users (USERS, key UserName) · audit (LoginAudit, key id) · settings (lists/templates, key key)
 * The backend choice + Firebase config live in localStorage so they are known before the DB opens.
 */
(function () {
  'use strict';
  const STORES = { patients: 'PID', users: 'UserName', audit: 'id', settings: 'key' };
  const DB_NAME = 'report-writer';
  const CFG_KEY = 'rw.backend';

  /* ---------------- IndexedDB ---------------- */
  const LocalAdapter = {
    name: 'local',
    _db: null,
    open() {
      return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          for (const [s, key] of Object.entries(STORES)) {
            if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: key });
          }
        };
        req.onsuccess = () => { this._db = req.result; resolve(); };
        req.onerror = () => reject(req.error);
      });
    },
    _tx(store, mode, fn) {
      return new Promise((resolve, reject) => {
        const tx = this._db.transaction(store, mode);
        const os = tx.objectStore(store);
        let result;
        const r = fn(os);
        if (r) r.onsuccess = () => { result = r.result; };
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    },
    all(store) { return this._tx(store, 'readonly', os => os.getAll()); },
    get(store, id) { return this._tx(store, 'readonly', os => os.get(id)); },
    put(store, obj) { return this._tx(store, 'readwrite', os => os.put(obj)); },
    del(store, id) { return this._tx(store, 'readwrite', os => os.delete(id)); },
    clear(store) { return this._tx(store, 'readwrite', os => os.clear()); },
    bulkPut(store, arr) { return this._tx(store, 'readwrite', os => { arr.forEach(o => os.put(o)); }); },
  };

  /* ---------------- Firestore (compat SDK, loaded on demand) ---------------- */
  const FB_VER = '10.12.2';
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('تعذر تحميل ' + src));
      document.head.appendChild(s);
    });
  }
  const FirebaseAdapter = {
    name: 'firebase',
    _fs: null,
    async open(cfg) {
      const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
      if (!window.firebase) await loadScript(base + 'firebase-app-compat.js');
      if (!firebase.firestore) await loadScript(base + 'firebase-firestore-compat.js');
      if (!firebase.auth) await loadScript(base + 'firebase-auth-compat.js');
      const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(cfg.config);
      // Firestore rules should require auth; anonymous sign-in must be enabled in the console.
      if (!firebase.auth().currentUser) await firebase.auth(app).signInAnonymously();
      this._fs = firebase.firestore(app);
      try { await this._fs.enablePersistence({ synchronizeTabs: true }); } catch (e) { /* already enabled / unsupported */ }
      this._prefix = cfg.prefix || '';
    },
    _col(store) { return this._fs.collection(this._prefix + store); },
    _id(store, v) { return String(v); },
    async all(store) { const snap = await this._col(store).get(); return snap.docs.map(d => d.data()); },
    async get(store, id) { const d = await this._col(store).doc(this._id(store, id)).get(); return d.exists ? d.data() : undefined; },
    put(store, obj) { return this._col(store).doc(this._id(store, obj[STORES[store]])).set(obj); },
    del(store, id) { return this._col(store).doc(this._id(store, id)).delete(); },
    async clear(store) {
      const snap = await this._col(store).get();
      for (let i = 0; i < snap.docs.length; i += 400) {
        const b = this._fs.batch(); snap.docs.slice(i, i + 400).forEach(d => b.delete(d.ref)); await b.commit();
      }
    },
    async bulkPut(store, arr) {
      for (let i = 0; i < arr.length; i += 400) {
        const b = this._fs.batch();
        arr.slice(i, i + 400).forEach(o => b.set(this._col(store).doc(this._id(store, o[STORES[store]])), o));
        await b.commit();
      }
    },
  };

  /* ---------------- Facade ---------------- */
  const DB = {
    STORES,
    adapter: LocalAdapter,
    LocalAdapter,
    FirebaseAdapter,
    getBackendConfig() {
      try { return JSON.parse(localStorage.getItem(CFG_KEY)) || { backend: 'local' }; } catch (e) { return { backend: 'local' }; }
    },
    setBackendConfig(cfg) { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); },
    async init() {
      const cfg = this.getBackendConfig();
      await LocalAdapter.open();
      if (cfg.backend === 'firebase' && cfg.config) {
        try { await FirebaseAdapter.open(cfg); this.adapter = FirebaseAdapter; }
        catch (e) { console.error(e); this.firebaseError = e.message || String(e); this.adapter = LocalAdapter; }
      }
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    },
    all(s) { return this.adapter.all(s); },
    get(s, id) { return this.adapter.get(s, id); },
    put(s, o) { return this.adapter.put(s, o); },
    del(s, id) { return this.adapter.del(s, id); },
    clear(s) { return this.adapter.clear(s); },
    bulkPut(s, a) { return this.adapter.bulkPut(s, a); },

    /** Copy every store from one adapter to another (local -> Firebase upload, or back). */
    async copy(from, to) {
      const counts = {};
      for (const s of Object.keys(STORES)) {
        const rows = await from.all(s);
        await to.bulkPut(s, rows);
        counts[s] = rows.length;
      }
      return counts;
    },
  };
  window.DB = DB;
})();
