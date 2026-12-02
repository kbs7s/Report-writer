const { load, generalWords, memDB, check, summary } = require('./helpers');
const w = load(['lexicon.js', 'spell.js', 'library.js']);
const L = w.RW_Library;
(async () => {
  const by = m => L.BUILTIN.filter(e => e.Modality === m).length;
  check(`built-in references: MRI ${by('MRI')}, CT ${by('CT')}, US ${by('US')}, X-RAY ${by('X-RAY')}`, by('MRI') >= 12 && by('CT') >= 8 && by('US') >= 8 && by('X-RAY') >= 8);
  check('unique ids', new Set(L.BUILTIN.map(e => e.id)).size === L.BUILTIN.length);
  check('every built-in has findings + impression', L.BUILTIN.every(e => /FINDINGS/.test(e.Html) && /IMPRESSION/.test(e.Html)));
  const regions = [['<div>BRAIN MRI native</div>', 'brain'], ['<div>Lumbosacral SPINE MRI WITH MYELOGRAM</div>', 'spine'], ['<div>Abdominal ultrasound</div><div>Liver normal</div>', 'abdomen'],
    ['<div>KNEE MRI</div>', 'msk'], ['<div>CHEST X-RAY</div>', 'chest'], ['<div>Pelvic US</div><div>uterus normal</div>', 'pelvis'], ['<div>Thyroid scan</div>', 'sinus'], ['<div>Doppler of lower limb veins</div>', 'vascular']];
  for (const [h, r] of regions) check(`region of "${L.plain(h).split('\n')[0]}" = ${r}`, L.detectRegion(h) === r, L.detectRegion(h));
  for (const [t, m] of [['MRI', 'MRI'], ['Ct', 'CT'], ['US', 'US'], ['Ultrasound', 'US'], ['X-RAY', 'X-RAY'], ['XRAY', 'X-RAY'], ['CR', 'X-RAY']]) check(`modality ${t} -> ${m}`, L.normalizeModality(t) === m);
  const e = L.entryFromReport({ PID: 2612001, PName: 'علي حسين', PHONE: '07701234567', TestType: 'Ct', Contrast: 'Native', PAGE: '70', RTXT: '<div>CT BRAIN</div><div>No acute bleed.</div>' }, 'dr');
  check('report -> anonymous entry (no name / phone)', e.id === 'rep-2612001' && e.Modality === 'CT' && e.Region === 'brain' && !JSON.stringify(e).includes('علي') && !JSON.stringify(e).includes('0770') && e.AgeGroup === 'كبير سن');
  check('same text -> same hash, different -> different', L.textHash('<div>A b.</div>') === L.textHash('<p>a  B.</p>') && L.textHash('<div>A</div>') !== L.textHash('<div>B</div>'));
  const res = L.search(L.BUILTIN, { modality: 'US', q: 'fatty liver' });
  check('search by modality + keyword', res.length === 1 && res[0].id === 'ref-us-fatty-liver');
  check('search by region', L.search(L.BUILTIN, { modality: 'MRI', region: 'spine' }).length >= 4);
  const top = L.topSentences(L.BUILTIN.filter(x => x.Modality === 'MRI'));
  check('frequent sentences extracted', top.length > 10 && top.every(s => s.text.length >= 12));

  // the reference texts must not light up the spelling assistant
  const E = w.RW_Spell.createEngine(); E.setGeneral(generalWords());
  const db = memDB({ medicalTerms: 'TermID', dictionaryWords: 'WordID', dictionaryCorrections: 'CorrectionID', userDictionary: 'id', learningStatistics: 'key' });
  const D = w.RW_Dict.createDict(db); await D.seedMedicalTerms(); await D.loadInto(E, 'x');
  const bad = new Map();
  for (const b of L.BUILTIN) for (const f of E.analyze(L.plain(b.Html), { quality: false }).findings) if (['error', 'warning', 'unverified'].includes(f.level)) bad.set(f.text, (bad.get(f.text) || '') + ' ' + b.id);
  check(`built-in references pass the spelling assistant (${bad.size} flagged)`, bad.size === 0, [...bad.keys()]);
  summary();
})();
