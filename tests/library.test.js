const { load, generalWords, memDB, check, summary } = require('./helpers');
const w = load(['lexicon.js', 'spell.js', 'library.js']);
const L = w.RW_Library;
(async () => {
  const by = m => L.BUILTIN.filter(e => e.Modality === m).length;
  check(`built-in references: MRI ${by('MRI')}, CT ${by('CT')}, US ${by('US')}, X-RAY ${by('X-RAY')}`, by('MRI') >= 12 && by('CT') >= 8 && by('US') >= 8 && by('X-RAY') >= 8);
  check('unique ids', new Set(L.BUILTIN.map(e => e.id)).size === L.BUILTIN.length);
  check('every built-in has findings + impression', L.BUILTIN.every(e => /FINDINGS/.test(e.Html) && /IMPRESSION/.test(e.Html)));
  const regions = [['<div>BRAIN MRI native</div>', 'brain'], ['<div>Lumbosacral SPINE MRI WITH MYELOGRAM</div>', 'spine'], ['<div>Abdominal ultrasound</div><div>Liver normal</div>', 'abdomen'],
    ['<div>KNEE MRI</div>', 'msk'], ['<div>EXAMINATION MRI Cervical Spine with Myelogram</div><div>CLINICAL INFORMATION Neck pain</div>', 'spine'], ['<div>CHEST X-RAY</div>', 'chest'], ['<div>Pelvic US</div><div>uterus normal</div>', 'pelvis'], ['<div>Thyroid scan</div>', 'sinus'], ['<div>Doppler of lower limb veins</div>', 'vascular']];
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

// ---------- cleaning + import of large collections ----------
(async () => {
  const LX = w.RW_LEXICON;
  const opt = { corrections: LX.corrections, safe: LX.safeCorrections };
  const c = L.cleanText('MRI BRAIN\n\nNormal looking seller &supra seller area , no SOL .No hydrourter ,, no ascities.  The the kidneys are normal.\nMild abd edema', opt);
  check('cleaning: punctuation spacing, ",,", missing space, repeated word', c.text.includes('area, no SOL. No') && !c.text.includes(',,') && /The kidneys/.test(c.text) && !/The the/i.test(c.text), c.text);
  check('cleaning: certain spelling fixed, seller→sellar in context', c.text.includes('hydroureter') && c.text.includes('ascites') && c.text.includes('sellar & supra sellar area'), c.text);
  check('cleaning: ambiguous "abd" NOT auto-corrected', c.text.includes('Mild abd edema'));
  check('cleaning keeps the term "fluid-fluid level"', L.cleanText('cyst with fluid fluid level', opt).text === 'cyst with fluid-fluid level');
  const rows = [
    { PID: '1', date: '2025-08-01', TestType: 'MRI', RTXT: 'BRAIN MRI\n\nNormal gray and white matter signal intensity  and differentiation. No restricted diffusion to suggest acute infarction. No intra or extra axial collection or hemorrhage. No mass effect or midline shift. The ventricular system and basal cisterns are normal in size and configuration. Basal ganglia, thalami, brainstem and cerebellum are normal. Normal sellar and suprasellar region. Normal craniocervical junction. Normal flow voids of the major intracranial vessels. Please correlate clinically .' },
    { PID: '2', date: '2025-08-02', TestType: 'MRI', RTXT: 'BRAIN MRI\n\nNormal gray and white matter signal intensity and differentiation. No restricted diffusion to suggest acute infarction. No intra or extra axial collection or hemorrhage. No mass effect or midline shift. The ventricular system and basal cisterns are normal in size and configuration. Basal ganglia, thalami, brainstem and cerebellum are normal. Normal sellar and suprasellar region. Normal craniocervical junction. Normal flow voids of the major intracranial vessels. Please correlate clinically.' },   // exact dup after cleaning
    { PID: '3', date: '2025-08-03', TestType: 'MRI', RTXT: 'BRAIN MRI\n\nNormal gray and white matter signal intensity and differentiation. No restricted diffusion to suggest acute infarction. No intra or extra axial collection or hemorrhage. No mass effect or midline shift. The ventricular system and basal cisterns are normal in size and configuration. Basal ganglia, thalami, brainstem and cerebellum are normal. Normal sellar and suprasellar region. Normal craniocervical junction. Normal flow voids of the major intracranial vessels. Please correlate clinically and compare with old images.' }, // near dup
    { PID: '4', date: '2025-08-04', TestType: 'Report', RTXT: 'CT KUB\n\nRight renal stone 5 mm with mild hydronephrosis. Normal left kidney. Normal urinary bladder.' },
    { PID: '5', date: '2025-08-05', TestType: 'c', RTXT: 'x' },
  ];
  const { entries, stats } = L.importRaw(rows, opt);
  check(`import: 5 rows → ${entries.length} entries (1 exact dup, 1 near dup, 1 empty)`, entries.length === 2 && stats.exactDup === 1 && stats.nearDup === 1 && stats.empty === 1, stats);
  const brain = entries.find(e => e.Region === 'brain');
  check('import: duplicate counts and PIDs kept on the merged entry', brain.Count === 3 && brain.PIDs.length === 3);
  check('import: wrong exam label ("Report") inferred from text → CT', entries.find(e => e.Region === 'abdomen').Modality === 'CT');
  const again = L.importRaw(rows, { ...opt, existingHashes: new Set(entries.map(e => e.Hash)) });
  check('re-importing the same file adds nothing', again.entries.length === 0 && again.stats.alreadyInLibrary === 2);
  // ---- sentence bank (writing by sentences) ----
  const rep1 = L.textToHtml('MRI OF THE LUMBOSACRAL SPINE\nClinical Information: back pain for 2 months.\nFindings:\nMild disc dehydration at L4-5. No canal stenosis.\nNormal conus medullaris\n- No discitis changes.\nImpression: muscle spasm and disc bulge changes.');
  const ss = L.sentencesOf(rep1);
  check('sentences: title and clinical history skipped', !ss.some(x => /LUMBOSACRAL|back pain/i.test(x.text)), ss);
  check('sentences: split + bullet removed + sections tagged', ss.length === 5 && ss.find(x => x.text === 'No discitis changes.') && ss.find(x => /^Muscle spasm/.test(x.text)).section === 'imp' && ss.find(x => /conus/.test(x.text)).section === 'find', ss);
  check('sentences: technique detected', L.sentencesOf(L.textToHtml('CT BRAIN\nNon-contrast axial CT images were obtained.\nNo extra axial collection.')).map(x => x.section).join() === 'tech,find');
  const bank = L.sentenceBank([{ Html: rep1, Count: 3 }, { Html: L.textToHtml('MRI L SPINE\nNo canal stenosis.\nNo anterolisthesis.') }]);
  const nc = bank.find(x => x.key === 'no canal stenosis');
  check('bank: frequency weighted by duplicate count (3 + 1)', nc && nc.n === 4, nc);
  check('bank: "Normal conus medullaris" prefers variant with full stop when seen', bank.find(x => x.key === 'normal conus medullaris').text === 'Normal conus medullaris');
  check('rank: section filter + search', L.rankSentences(bank, { section: 'imp' }).length === 1 && L.rankSentences(bank, { q: 'canal' })[0].key === 'no canal stenosis');
  check('rank: own usage moves a sentence up', L.rankSentences(bank, { section: 'find', uses: { 'no anterolisthesis': 5 } })[0].key === 'no anterolisthesis');
  check('complete: "no can" → "No canal stenosis."', L.completeSentence(bank, 'no can')[0].text === 'No canal stenosis.');
  check('complete: "mild disc" → dehydration sentence', /dehydration at L4-5/.test(L.completeSentence(bank, 'Mild disc')[0].text));
  check('complete: too short / unknown → nothing', L.completeSentence(bank, 'no').length === 0 && L.completeSentence(bank, 'zzz qqq').length === 0);
  summary();
})();
