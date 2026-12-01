const { load, generalWords, memDB, check, summary } = require('./helpers');
const w = load(['lexicon.js', 'spell.js']);
const { RW_Spell, RW_Dict } = w;
(async () => {
  const E = RW_Spell.createEngine();
  E.setGeneral(generalWords());
  const db = memDB({ medicalTerms: 'TermID', dictionaryWords: 'WordID', dictionaryCorrections: 'CorrectionID', userDictionary: 'id', learningStatistics: 'key' });
  const D = RW_Dict.createDict(db);
  await D.seedMedicalTerms();
  await D.loadInto(E, 'tester');

  console.log('Test B — spelling');
  const r = E.analyze('Hepatic parenchyma is homogenus.');
  const f = r.findings.find(x => x.text === 'homogenus');
  check('homogenus flagged as error', f && f.level === 'error', f);
  check('suggests homogeneous first', f && f.suggestions[0] === 'homogeneous', f && f.suggestions);
  check('valid medical words not flagged', !r.findings.some(x => ['Hepatic', 'parenchyma'].includes(x.text)), r.findings);

  const real = { meylogram: 'myelogram', hydrourter: 'hydroureter', soild: 'solid', ascities: 'ascites', enhacment: 'enhancement', pitutary: 'pituitary', astorocytoma: 'astrocytoma', ligment: 'ligament' };
  for (const [bad, good] of Object.entries(real)) {
    const c = E.checkWord(bad);
    check(`${bad} -> ${good}`, c && c.suggestions[0] === good, c);
  }
  const ms = E.checkWord('seenthe');
  check('missing space "seenthe" -> "seen the"', ms && ms.suggestions.includes('seen the'), ms);
  for (const ok of ['hydronephrosis', 'osteophytes', 'anterolisthesis', 'thecal', 'foramina', 'MRI', 'DWI', 'T2', 'L5', 'homogenous', 'supra', 'unremarkable']) {
    check(`"${ok}" accepted`, !E.checkWord(ok), E.checkWord(ok));
  }
  const rare = E.checkWord('trichilemmal');
  check('rare unknown word is "unverified", not an error', rare && rare.level === 'unverified', rare);
  check('"seller" (valid English) only a warning -> sellar', (E.checkWord('seller') || {}).level === 'warning');

  console.log('Typography & quality');
  const q = E.analyze('No fractures.No dislocation  seen .\nThe the liver is normal.\nKidneys normal ,, no stones.\nThere is a fracture of the radius.\nFindings:\n\n**');
  const codes = q.findings.map(x => x.code);
  for (const c of ['missing-space-after-punct', 'extra-space', 'space-before-punct', 'repeated-word', 'punctuation', 'contradiction', 'empty-section', 'placeholder']) check(`detects ${c}`, codes.includes(c), codes);
  const dup = E.analyze('Normal size and shape of liver.\nNormal size and shape of liver.');
  check('detects duplicate sentence', dup.findings.some(x => x.code === 'duplicate-sentence'));
  check('short report warning', E.analyze('Normal study.').findings.some(x => x.code === 'short'));
  check('empty report error', E.analyze('').findings.some(x => x.code === 'empty'));
  const inc = E.analyze('The liver is homogenous. The spleen is homogeneous in texture and normal in size today.');
  check('inconsistent terminology homogenous/homogeneous', inc.findings.some(x => x.code === 'inconsistent-term'), inc.findings.map(x => x.code));
  const st = RW_Spell.textStats('One two three.\n\nFour five.');
  check('stats words/paragraphs', st.words === 5 && st.paragraphs === 2, st);

  console.log('Dictionary & learning');
  await D.addUserWord('tester', 'trichilemmal'); await D.loadInto(E, 'tester');
  check('user word no longer flagged', !E.checkWord('trichilemmal'));
  await D.recordCorrection('hepatomegally', 'hepatomegaly', 'tester'); await D.loadInto(E, 'tester');
  check('learned correction suggested first', (E.checkWord('hepatomegally') || {}).suggestions[0] === 'hepatomegaly');
  const pts = [1, 2, 3].map(i => ({ PID: i, RTXT: '<div>Mild xyzosis noted. Normal liver.</div>' }));
  const lr = await D.learnFromReports(pts, E); await D.loadInto(E, 'tester');
  check('learning scanned 3 reports', lr.scanned === 3, lr);
  const cand = await db.get('dictionaryWords', 'en:xyzosis');
  check('frequent unknown word becomes PENDING candidate (not approved)', cand && cand.Approved === false && cand.Frequency === 3, cand);
  check('pending frequent word not nagged', !E.checkWord('xyzosis'));
  await D.approveWord('en:xyzosis', 'admin'); await D.loadInto(E, 'tester');
  check('approved word known', E.isKnown('xyzosis'));
  await D.learnOnSave('<div>alpha liver</div>', '<div>liver beta</div>');
  check('incremental learning updates counts', (await db.get('learningStatistics', 'en:beta')).docs === 1);
  const rs = await D.resetLearning(); await D.loadInto(E, 'tester');
  check('reset keeps approved words', E.isKnown('xyzosis') && (await db.all('learningStatistics')).length === 0, rs);

  console.log('Arabic');
  await D.addWord({ word: 'مدرسة', user: 'admin' }); await D.loadInto(E, 'tester');
  const ar = E.checkWord('مدرسه');
  check('Arabic ة/ه variant suggested', ar && ar.suggestions[0] === 'مدرسة', ar);
  check('unknown Arabic word NOT flagged', !E.checkWord('استشارية'));

  const t0 = Date.now(); E.invalidate();
  const big = Array.from({ length: 40 }, () => 'The liver shows homogenus parenchyma with mild hepatomegally and no ascities. ').join('\n');
  E.analyze(big);
  check(`performance: 40 paragraphs analysed in ${Date.now() - t0} ms (<1500)`, Date.now() - t0 < 1500);
  summary();
})();
