// Firestore rules test on the real emulator (needs Java). From a folder with firebase.json pointing at the rules:
//   npm i firebase-tools@13 @firebase/rules-unit-testing@3 firebase@10
//   npx firebase emulators:exec --only firestore --project demo-shifaa "node tests/firestore-rules.emulator.js deploy/firestore.rules"
const fs = require('fs');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, deleteDoc, collection, getDocs } = require('firebase/firestore');

(async () => {
  const env = await initializeTestEnvironment({
    projectId: 'demo-shifaa',
    firestore: { rules: fs.readFileSync(process.argv[2], 'utf8'), host: '127.0.0.1', port: 8080 },
  });
  // console-created data (rules bypassed)
  await env.withSecurityRulesDisabled(async c => {
    const db = c.firestore();
    await setDoc(doc(db, 'users/svc1'), { name: 'الدعم الفني', email: 'support@shifaa.com', role: 'service', active: true, status: 'active' });
    await setDoc(doc(db, 'users/svc-off'), { name: 'موقوف', email: 'off@shifaa.com', role: 'service', active: false, status: 'active' });
    await setDoc(doc(db, 'users/svc-susp'), { name: 'معلق', email: 'susp@shifaa.com', role: 'service', active: true, status: 'suspended' });
    await setDoc(doc(db, 'users/mgr'), { name: 'مدير', email: 'mgr@shifaa.com', role: 'admin', active: true, status: 'active' });
    await setDoc(doc(db, 'patients/2612001'), { PID: 2612001, PName: 'x' });
    await setDoc(doc(db, 'appUsers/admin'), { UserName: 'admin', Role: 'Admin' });
  });
  const as = (uid, email) => env.authenticatedContext(uid, { email }).firestore();
  const sync = as('sync-uid', 'reports@shifaa.com');
  const svc = as('svc1', 'support@shifaa.com');
  const off = as('svc-off', 'off@shifaa.com');
  const susp = as('svc-susp', 'susp@shifaa.com');
  const mgr = as('mgr', 'mgr@shifaa.com');
  const stranger = as('evil', 'evil@gmail.com');
  const fake = as('evil2', 'evil2@gmail.com');
  const anon = env.unauthenticatedContext().firestore();
  const results = [];
  const t = async (name, p) => { try { await p; results.push(['✓', name]); } catch (e) { results.push(['✗', name + ' — ' + e.message.split('\n')[0]]); } };

  await t('sync account reads patients', assertSucceeds(getDoc(doc(sync, 'patients/2612001'))));
  await t('sync account writes patients', assertSucceeds(setDoc(doc(sync, 'patients/2612002'), { PID: 2612002 })));
  await t('sync account syncs employee accounts in appUsers', assertSucceeds(setDoc(doc(sync, 'appUsers/member'), { UserName: 'member' })));
  await t('active service account reads + writes clinic data', Promise.all([assertSucceeds(getDocs(collection(svc, 'patients'))), assertSucceeds(setDoc(doc(svc, 'settings/x'), { v: 1 }))]));
  await t('service account reads its own users/{UID}', assertSucceeds(getDoc(doc(svc, 'users/svc1'))));
  await t('service account cannot read other users docs', assertFails(getDoc(doc(svc, 'users/svc-off'))));
  await t('service account cannot change its own users doc', assertFails(setDoc(doc(svc, 'users/svc1'), { role: 'service', active: true, status: 'active', name: 'x' })));
  await t('active=false service account: no data', assertFails(getDoc(doc(off, 'patients/2612001'))));
  await t('status=suspended service account: no data', assertFails(getDoc(doc(susp, 'patients/2612001'))));
  await t('role=admin document is not a service account', assertFails(getDoc(doc(mgr, 'patients/2612001'))));
  await t('random signed-in user: no data', assertFails(getDoc(doc(stranger, 'patients/2612001'))));
  await t('random user cannot make himself service (create users/{own uid})', assertFails(setDoc(doc(fake, 'users/evil2'), { role: 'service', active: true, status: 'active' })));
  await t('sync account cannot create a service account', assertFails(setDoc(doc(sync, 'users/sync-uid'), { role: 'service', active: true, status: 'active' })));
  await t('sync account cannot delete a service account', assertFails(deleteDoc(doc(sync, 'users/svc1'))));
  await t('sync account cannot list users collection', assertFails(getDocs(collection(sync, 'users'))));
  await t('not signed in: no data', assertFails(getDoc(doc(anon, 'patients/2612001'))));
  await t('not signed in: no users', assertFails(getDoc(doc(anon, 'users/svc1'))));

  results.forEach(r => console.log(' ', r[0], r[1]));
  const bad = results.filter(r => r[0] === '✗').length;
  console.log(`${results.length - bad} passed, ${bad} failed`);
  await env.cleanup();
  process.exit(bad ? 1 : 0);
})();
