// Load the browser modules into Node with a minimal window + in-memory DB adapter.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const SRC = path.join(__dirname, '..', 'src');
function load(files, extra = {}) {
  const window = { ...extra };
  for (const f of files) new Function('window', 'document', fs.readFileSync(path.join(SRC, f), 'utf8'))(window, extra.document);
  return window;
}
function generalWords() {
  return new Set(zlib.gunzipSync(fs.readFileSync(path.join(SRC, 'data/en-words.txt.gz'))).toString().split('\n'));
}
/** In-memory implementation of the DB facade API (all/get/put/del/bulkPut/clear/tx) */
function memDB(keys) {
  const data = {}; for (const s of Object.keys(keys)) data[s] = new Map();
  const clone = o => JSON.parse(JSON.stringify(o));
  return {
    STORES: keys, data,
    async all(s) { return [...data[s].values()].map(clone); },
    async get(s, id) { const v = data[s].get(id); return v && clone(v); },
    async put(s, o) { data[s].set(o[keys[s]], clone(o)); },
    async del(s, id) { data[s].delete(id); },
    async clear(s) { data[s].clear(); },
    async bulkPut(s, arr) { arr.forEach(o => data[s].set(o[keys[s]], clone(o))); },
  };
}
let failures = 0, passes = 0;
function check(name, cond, info) { if (cond) { passes++; console.log('  ✓', name); } else { failures++; console.log('  ✗', name, info !== undefined ? JSON.stringify(info) : ''); } }
function summary() { console.log(`\n${passes} passed, ${failures} failed`); if (failures) process.exitCode = 1; }
module.exports = { load, generalWords, memDB, check, summary };
/** memDB + allocatePatient with the same contract as the real adapters */
function memDBWithAlloc(keys) {
  const db = memDB(keys);
  db.allocatePatient = async (key, build) => {
    const c = db.data.sequenceCounters.get(key);
    let n = ((c && c.Last) || 0) + 1;
    let rec = build(n);
    while (db.data.patients.has(rec.PID)) { n++; rec = build(n); }
    db.data.patients.set(rec.PID, JSON.parse(JSON.stringify(rec)));
    db.data.sequenceCounters.set(key, { PeriodKey: key, Last: n });
    return rec;
  };
  return db;
}
module.exports.memDBWithAlloc = memDBWithAlloc;
