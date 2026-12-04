
/* ==================== Reference report library (MRI · CT · US · X-RAY) ====================
 * Built-in reference reports (editable starting points, not diagnoses) + helpers used to turn every
 * saved patient report into an anonymous library entry (no name / phone), so the library grows with use.
 * Entries live in the synced store 'referenceReports' (shared through Firebase when enabled).
 */
(function () {
  'use strict';
  const MODALITIES = [['MRI', 'رنين MRI'], ['CT', 'مفراس CT'], ['US', 'سونار US'], ['X-RAY', 'اشعة X-RAY']];
  const REGIONS = [
    ['brain', 'الدماغ والرأس', /\b(brain|head|cerebr|cranial|pituitar|sella|ventric|iac|orbit|mastoid)/i],
    ['sinus', 'الجيوب والوجه والرقبة', /\b(sinus|pns|paranasal|nasal|neck|thyroid|parotid|larynx|orbit)/i],
    ['spine', 'العمود الفقري', /\b(spine|spinal|cervical|dorsal|thoracic spine|lumbar|lumbosacral|sacr|disc|vertebr|myelo)/i],
    ['chest', 'الصدر', /\b(chest|lung|pulmonar|thorax|pleur|mediastin|cardiac|heart|hrct)/i],
    ['abdomen', 'البطن', /\b(abdom|liver|hepat|gall|biliar|pancrea|spleen|kidney|renal|kub|bowel|append|mrcp)/i],
    ['pelvis', 'الحوض والنساء والولادة', /\b(pelvi|uter|ovar|adnex|endometri|pregnan|gestation|fetal|fetus|prostat|bladder|scrot|testi)/i],
    ['msk', 'المفاصل والعظام', /\b(knee|shoulder|hip|ankle|wrist|elbow|hand|foot|joint|menisc|ligament|tendon|fractur|bone|femur|tibia|radius|humer)/i],
    ['breast', 'الثدي', /\b(breast|mammo|axill)/i],
    ['vascular', 'الاوعية (دوبلر)', /\b(doppler|venous|arterial|carotid|dvt|vascular|angio)/i],
    ['other', 'اخرى', /$^/],
  ];
  const regionName = k => (REGIONS.find(r => r[0] === k) || REGIONS[REGIONS.length - 1])[1];
  const normalizeModality = t => {
    const s = String(t || '').toUpperCase().replace(/[\s_-]/g, '');
    if (s.startsWith('MR')) return 'MRI';
    if (s === 'CT' || s.startsWith('CT')) return 'CT';
    if (s === 'US' || s.startsWith('ULTRA') || s.startsWith('SONO') || s === 'DOPPLER') return 'US';
    if (s.startsWith('XR') || s.startsWith('X') || s === 'CR' || s === 'DR') return 'X-RAY';
    return String(t || '').toUpperCase() || 'MRI';
  };
  const plain = html => String(html || '').replace(/<(br|\/div|\/p|\/li|\/h\d)\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
  /** region from the title / first lines of a report (falls back to scanning the whole text) */
  function detectRegion(html) {
    const t = plain(html); const lines = t.split('\n').filter(l => l.trim());
    // the title line decides first ("MRI Cervical Spine" + "CLINICAL INFORMATION: Neck pain" is spine, not neck)
    for (const part of [lines[0] || '', lines.slice(0, 2).join(' '), t]) for (const [k, , re] of REGIONS) if (re.test(part)) return k;
    return 'other';
  }
  const titleOf = html => (plain(html).split('\n').find(l => l.trim().length > 3) || '').trim().slice(0, 90);
  /** tiny stable hash for de-duplication of identical report texts */
  function textHash(html) { const s = plain(html).toLowerCase().replace(/[^a-z0-9ء-ي]+/g, ''); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + s.length.toString(36); }
  /** anonymous library entry from a saved patient report */
  function entryFromReport(p, user) {
    const now = new Date().toISOString();
    return {
      id: `rep-${p.PID}`, Source: 'report', Modality: normalizeModality(p.TestType), Contrast: p.Contrast || '',
      Region: detectRegion(p.RTXT), Title: titleOf(p.RTXT), Html: p.RTXT, Hash: textHash(p.RTXT),
      Keywords: '', AgeGroup: ageGroup(p.PAGE), Sex: p.PSEX || '', PID: p.PID, Favorite: false, Uses: 0,
      CreatedBy: user || '', CreatedAt: p.CreatedAt || now, UpdatedAt: now,
    };
  }
  function ageGroup(a) { const n = parseInt(a, 10); if (!n && n !== 0) return ''; return n < 15 ? 'طفل' : n < 60 ? 'بالغ' : 'كبير سن'; }
  /** frequent sentences across entries (for one-click insertion) */
  function topSentences(entries, limit = 40) {
    const m = new Map();
    for (const e of entries) {
      const seen = new Set();
      const text = plain(e.Html); const title = text.split('\n')[0].trim().toLowerCase();
      for (const raw of text.split(/(?<=[.!?])\s+|\n/)) {
        const s = raw.trim(); if (s.length < 12 || s.length > 220 || /^[A-Z\s&:-]+$/.test(s) || s.toLowerCase() === title) continue;
        const k = s.toLowerCase().replace(/\s+/g, ' '); if (seen.has(k)) continue; seen.add(k);
        const cur = m.get(k) || { text: s, n: 0 }; cur.n++; m.set(k, cur);
      }
    }
    return [...m.values()].sort((a, b) => b.n - a.n || a.text.length - b.text.length).slice(0, limit);
  }
  /* ---------- sentence bank: write reports sentence by sentence instead of from a whole draft ---------- */
  // section headings: technique · findings · impression (history/clinical lines are patient-specific and skipped)
  const SEC_RX = /^\s*(techniques?|protocol|sequences|findings?|impressions?|conclusions?|opinion|comments?|recommendations?|clinical\s+(?:data|history|information|indications?|details)|history|indications?|examination|exam|reason\s+for\s+(?:exam|study)|age|sex)\b\s*[:\-–]?\s*(.*)$/i;
  const secOf = w => /^(tech|proto|seq)/i.test(w) ? 'tech' : /^find/i.test(w) ? 'find' : /^(impr|concl|opin|comm|recomm)/i.test(w) ? 'imp' : 'hist';
  const TECH_RX = /\b(sequences?|multiplanar|multi-?sequence|slices|protocol|were obtained|was performed|images? (?:were|was)|reformat\w*|(?:axial|sagittal|coronal) (?:t1|t2|flair|stir|images|sections|cuts|planes?)|post[- ]?contrast images)\b/i;
  const sentKey = s => String(s).toLowerCase().replace(/\s+/g, ' ').replace(/[\s.;,]+$/, '').trim();
  const SENT_CACHE = new WeakMap();
  /** sentences of one report, each tagged with its section */
  function sentencesOf(html) {
    const lines = plain(html).split('\n').map(s => s.trim()).filter(Boolean);
    const out = []; let sec = null;
    lines.forEach((line, i) => {
      // the first line is the exam title ("MRI OF THE right KNEE JOINT"), not a sentence to reuse
      if (i === 0 && lines.length > 1 && line.length < 100 && !/[.]$/.test(line) && /\b(mri|ct|us|x-?ray|scan|ultrasound|sonograph|doppler|examination|study|mammo|of the)\b/i.test(line)) return;
      let body = line; const m = line.match(SEC_RX);
      // "Impression muscle spasm…" (no colon) only counts as a heading for the real section words
      if (m && (/[:\-–]/.test(line.slice(m[1].length, m[1].length + 3)) || !m[2] || /^(impression|findings?|conclusion|technique|recommendations?)$/i.test(m[1]))) { sec = secOf(m[1]); body = m[2] || ''; }
      else if (/^[A-Z][A-Z\s&/()-]{3,}:?$/.test(line)) return; // other heading in capitals
      if (!body) return;
      for (const raw of body.split(/(?<=[.!?])\s+(?=[A-Z(])/)) {
        let s = raw.trim().replace(/^(?:[-•*·]+|\d{1,2}\s*[-.)])\s+/, '');
        // "… normal. Impression: unremarkable MRA." — a heading inside the line starts a new section
        const h = s.match(/^(impressions?|conclusions?|findings?|opinion|recommendations?)\s*:\s*(.+)$/i);
        if (h) { sec = secOf(h[1]); s = h[2]; }
        const s0 = sec === 'hist' ? 'hist' : TECH_RX.test(s) && (sec === 'tech' || !sec) ? 'tech' : sec === 'imp' ? 'imp' : 'find';
        if (s0 === 'hist') continue;
        if (s.length < 10 || s.length > 260 || !/[a-z]{3}/i.test(s)) continue;
        out.push({ text: s.charAt(0).toUpperCase() + s.slice(1), section: s0 });
      }
    });
    return out;
  }
  /** unique sentences across entries with frequency (weighted by how many reports an entry represents) */
  function sentenceBank(entries) {
    const m = new Map();
    for (const e of entries) {
      let ss = SENT_CACHE.get(e); if (!ss) { ss = sentencesOf(e.Html); SENT_CACHE.set(e, ss); }
      const w = Math.max(1, +e.Count || 1); const seen = new Set();
      for (const x of ss) {
        const k = sentKey(x.text); if (!k || seen.has(k)) continue; seen.add(k);
        let cur = m.get(k); if (!cur) { cur = { text: x.text, key: k, n: 0, sec: { tech: 0, find: 0, imp: 0 } }; m.set(k, cur); }
        cur.n += w; cur.sec[x.section] += w;
        if (!/[.!?]$/.test(cur.text) && /[.!?]$/.test(x.text)) cur.text = x.text; // prefer the variant with a full stop
      }
    }
    return [...m.values()].map(x => ({ text: x.text, key: x.key, n: x.n, lc: x.key,
      section: x.sec.imp > x.sec.find && x.sec.imp >= x.sec.tech ? 'imp' : x.sec.tech > x.sec.find ? 'tech' : 'find' }));
  }
  /** filter + rank the bank: section, search words, and the user's own usage */
  function rankSentences(bank, { q = '', section = '', uses = {}, limit = 80 } = {}) {
    const terms = String(q).toLowerCase().split(/\s+/).filter(Boolean);
    const ql = terms.join(' ');
    return bank.filter(x => (!section || x.section === section) && terms.every(t => x.lc.includes(t)))
      .map(x => ({ x, s: (ql && x.lc.startsWith(ql) ? 1e6 : 0) + x.n + (uses[x.key] || 0) * 10 }))
      .sort((a, b) => b.s - a.s || a.x.text.length - b.x.text.length).slice(0, limit).map(o => o.x);
  }
  /** completions for the sentence being typed ("no disc" → "No disc bulge or herniation.") */
  function completeSentence(bank, fragment, { uses = {}, limit = 6 } = {}) {
    const f = String(fragment || '').toLowerCase().replace(/\s+/g, ' ').trimStart();
    if (f.replace(/\s/g, '').length < 3) return [];
    const words = f.trim().split(' ');
    const res = [];
    for (const x of bank) {
      if (x.lc.length <= f.trim().length) continue;
      let tier = 0;
      if (x.lc.startsWith(f)) tier = 3;
      else if (words.length >= 2 && words.every((w, i) => (i === words.length - 1 && !/\s$/.test(f) ? new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(x.lc) : x.lc.includes(w)))) tier = 1;
      if (!tier) continue;
      res.push({ x, s: tier * 1e6 + x.n + (uses[x.key] || 0) * 10 });
    }
    return res.sort((a, b) => b.s - a.s || a.x.text.length - b.x.text.length).slice(0, limit).map(o => o.x);
  }
  function search(entries, { modality, region, q, contrast, source, favorites } = {}) {
    const terms = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
    return entries.filter(e => (!modality || e.Modality === modality) && (!region || e.Region === region) && (!contrast || !e.Contrast || e.Contrast === contrast)
      && (!source || e.Source === source) && (!favorites || e.Favorite)
      && terms.every(t => `${e.Title} ${e.Keywords} ${plain(e.Html)}`.toLowerCase().includes(t)))
      .sort((a, b) => (b.Favorite - a.Favorite) || (b.Uses || 0) - (a.Uses || 0) || (b.Count || 1) - (a.Count || 1) || String(b.UpdatedAt || '').localeCompare(String(a.UpdatedAt || '')));
  }

  /* ---------- built-in reference reports ---------- */
  const H = (title, sections) => `<div><font color="#0072BC"><b>${title}</b></font></div><div>&nbsp;</div>` + sections.map(([h, lines]) => (h ? `<div><b><u>${h}:</u></b></div>` : '') + lines.map(l => `<div>${l}</div>`).join('') + '<div>&nbsp;</div>').join('');
  const T = 'TECHNIQUE', F = 'FINDINGS', I = 'IMPRESSION';
  const B = (id, Modality, Region, Title, Contrast, sections, Keywords = '') => ({ id: 'ref-' + id, Source: 'builtin', Modality, Region, Title, Contrast, Keywords, Html: H(Title, sections), Favorite: false, Uses: 0, CreatedBy: 'system', CreatedAt: '2026-12-01T00:00:00.000Z', UpdatedAt: '2026-12-01T00:00:00.000Z' });
  const CORR = 'Please correlate clinically.';
  const BUILTIN = [
    /* ---------------- MRI ---------------- */
    B('mri-brain-normal', 'MRI', 'brain', 'BRAIN MRI (native) — normal', 'Native', [[T, ['Multiplanar multisequence MRI of the brain (T1, T2, FLAIR, DWI/ADC) without contrast.']],
      [F, ['Normal gray and white matter signal intensity and differentiation.', 'No restricted diffusion to suggest acute infarction.', 'No intra- or extra-axial collection or hemorrhage. No mass effect or midline shift.', 'The ventricular system and basal cisterns are normal in size and configuration.', 'Basal ganglia, thalami, brainstem and cerebellum are normal.', 'Normal sellar and suprasellar region. Normal craniocervical junction.', 'Normal flow voids of the major intracranial vessels.']],
      [I, ['Normal MRI study of the brain.', CORR]]], 'normal headache'),
    B('mri-brain-contrast-normal', 'MRI', 'brain', 'BRAIN MRI with IV gadolinium — normal', 'Contrast', [[T, ['Multiplanar multisequence MRI of the brain before and after IV gadolinium.']],
      [F, ['Normal brain parenchymal signal. No restricted diffusion.', 'No abnormal parenchymal or meningeal enhancement after contrast.', 'No space occupying lesion. No hydrocephalus. No midline shift.', 'Normal pituitary gland and cerebellopontine angles.']],
      [I, ['Normal contrast-enhanced MRI of the brain.']]], 'enhancement normal'),
    B('mri-brain-smallvessel', 'MRI', 'brain', 'BRAIN MRI — chronic small vessel ischemic changes', 'Native', [[F, ['Multiple small T2/FLAIR hyperintense foci in the periventricular and deep white matter of both cerebral hemispheres, without restricted diffusion.', 'Mild generalized brain atrophy with prominent cortical sulci and ventricles, appropriate for age.', 'No acute infarction. No hemorrhage. No mass effect.']],
      [I, ['Chronic small vessel ischemic (microangiopathic) white matter changes.', 'No acute intracranial abnormality.', CORR]]], 'ischemic white matter atrophy elderly'),
    B('mri-brain-acute-infarct', 'MRI', 'brain', 'BRAIN MRI — acute ischemic infarction', 'Native', [[F, ['An area of restricted diffusion (high DWI signal, low ADC) is seen in the [left/right] [territory], with corresponding T2/FLAIR hyperintensity, measuring about __ × __ mm.', 'No hemorrhagic transformation. No significant mass effect.', 'Rest of the brain parenchyma shows normal signal.']],
      [I, ['Acute ischemic infarction in the [left/right] [vascular territory].', 'Suggest MRA / vascular assessment. ' + CORR]]], 'stroke infarct dwi'),
    B('mri-pituitary-normal', 'MRI', 'brain', 'PITUITARY MRI (dynamic contrast) — normal', 'Contrast', [[F, ['The pituitary gland is normal in size (height __ mm) with homogeneous enhancement on dynamic post-contrast images.', 'No focal lesion to suggest microadenoma.', 'The pituitary stalk is midline. Normal optic chiasm and cavernous sinuses.']],
      [I, ['Normal MRI of the pituitary gland.']]], 'sella adenoma prolactin'),
    B('mri-cspine-normal', 'MRI', 'spine', 'CERVICAL SPINE MRI — normal', 'Native', [[F, ['Normal cervical lordosis and vertebral alignment.', 'Normal vertebral body heights and marrow signal.', 'The intervertebral discs show normal height and hydration. No disc bulge or herniation.', 'The spinal canal and neural foramina are patent at all levels.', 'Normal cervical spinal cord signal and caliber. Normal craniocervical junction.']],
      [I, ['Normal MRI of the cervical spine.']]], 'neck pain'),
    B('mri-cspine-spondylosis', 'MRI', 'spine', 'CERVICAL SPINE MRI — spondylosis with disc protrusion', 'Native', [[F, ['Straightening of the normal cervical lordosis, likely muscle spasm.', 'Disc desiccation at C4-C5, C5-C6 and C6-C7 levels with small anterior osteophytes.', 'C5-C6: posterior central disc protrusion indenting the thecal sac, causing mild canal narrowing, without cord compression.', 'C6-C7: posterior disc bulge with mild bilateral neural foraminal narrowing.', 'Normal cervical cord signal.']],
      [I, ['Cervical spondylosis with C5-C6 disc protrusion and C6-C7 disc bulge as described.', CORR]]], 'disc radiculopathy'),
    B('mri-lspine-normal', 'MRI', 'spine', 'LUMBOSACRAL SPINE MRI — normal', 'Native', [[F, ['Normal lumbar lordosis and alignment.', 'Normal vertebral body heights and bone marrow signal.', 'No disc dehydration. No disc bulge or herniation. No spinal canal or neural foraminal stenosis.', 'The conus medullaris terminates normally at L1 level with normal signal.', 'Normal facet joints and paravertebral soft tissues.']],
      [I, ['Normal MRI of the lumbosacral spine.']]], 'back pain'),
    B('mri-lspine-disc', 'MRI', 'spine', 'LUMBOSACRAL SPINE MRI — L4-L5 / L5-S1 disc herniation', 'Native', [[F, ['Straightening of the lumbar lordosis.', 'Disc desiccation with reduced disc height at L4-L5 and L5-S1 levels.', 'L4-L5: posterior central and right paracentral disc protrusion indenting the thecal sac and contacting the traversing right L5 nerve root, with mild canal stenosis.', 'L5-S1: posterior disc bulge with bilateral neural foraminal narrowing, more on the left.', 'Normal conus medullaris. Mild facet joint arthropathy at the lower lumbar levels.']],
      [I, ['Degenerative lumbar disc disease with L4-L5 right paracentral disc protrusion and L5-S1 disc bulge as described.', CORR]]], 'sciatica prolapse herniation'),
    B('mri-dspine-normal', 'MRI', 'spine', 'DORSAL SPINE MRI — normal', 'Native', [[F, ['Normal dorsal kyphosis and alignment.', 'Normal vertebral body heights and marrow signal. No compression fracture.', 'Normal intervertebral discs. No disc herniation.', 'Normal dorsal spinal cord signal and caliber. Patent spinal canal.']],
      [I, ['Normal MRI of the dorsal spine.']]], 'thoracic spine'),
    B('mri-knee-normal', 'MRI', 'msk', 'KNEE MRI — normal', 'Native', [[F, ['Normal medial and lateral menisci with no tear.', 'Intact anterior and posterior cruciate ligaments.', 'Intact medial and lateral collateral ligaments.', 'Normal patellar and quadriceps tendons. Normal patellofemoral alignment.', 'Normal articular cartilage and bone marrow signal. No joint effusion. No Baker cyst.']],
      [I, ['Normal MRI of the knee.']]], 'meniscus ligament'),
    B('mri-knee-tear', 'MRI', 'msk', 'KNEE MRI — medial meniscus tear and ACL injury', 'Native', [[F, ['Oblique linear high signal in the posterior horn of the medial meniscus extending to the inferior articular surface, in keeping with a tear.', 'The anterior cruciate ligament shows abnormal increased signal and discontinuity of its fibers, in keeping with a tear [partial/complete].', 'Bone marrow edema (bone contusion) in the lateral femoral condyle and posterolateral tibial plateau.', 'Moderate joint effusion. Intact posterior cruciate and collateral ligaments.']],
      [I, ['Tear of the posterior horn of the medial meniscus.', 'ACL tear with associated bone contusions and joint effusion.']]], 'acl meniscal tear sport'),
    B('mri-shoulder-cuff', 'MRI', 'msk', 'SHOULDER MRI — rotator cuff tendinosis / tear', 'Native', [[F, ['Thickening and increased signal of the supraspinatus tendon in keeping with tendinosis, with a [partial-thickness articular-surface / full-thickness] tear measuring __ mm.', 'Mild fluid in the subacromial-subdeltoid bursa (bursitis).', 'Type II acromion with mild acromioclavicular joint arthropathy.', 'Intact infraspinatus, subscapularis and long head of biceps tendons. Normal glenoid labrum.']],
      [I, ['Supraspinatus tendinosis with tear as described, and subacromial bursitis.', 'Features of subacromial impingement.']]], 'impingement supraspinatus'),
    B('mri-pelvis-female-normal', 'MRI', 'pelvis', 'PELVIS MRI (female) — normal', 'Native', [[F, ['The uterus is anteverted, normal in size with normal zonal anatomy. Endometrial thickness __ mm.', 'No uterine mass. Normal junctional zone (no adenomyosis).', 'Both ovaries are normal in size and signal with physiological follicles.', 'No adnexal mass. No free pelvic fluid. No pelvic lymphadenopathy.', 'Normal urinary bladder.']],
      [I, ['Normal MRI of the female pelvis.']]], 'uterus ovaries'),
    B('mri-mrcp-normal', 'MRI', 'abdomen', 'MRCP — normal', 'Native', [[F, ['Normal caliber of the common bile duct (__ mm) and intrahepatic biliary radicles.', 'No filling defect to suggest choledocholithiasis.', 'Normal gallbladder without stones.', 'The pancreatic duct is normal in caliber.', 'Liver, spleen, pancreas and kidneys appear normal on the acquired sequences.']],
      [I, ['Normal MRCP study.']]], 'biliary jaundice cbd'),
    B('mri-hip-avn', 'MRI', 'msk', 'HIP MRI — avascular necrosis of the femoral head', 'Native', [[F, ['Geographic subchondral area of abnormal signal in the [right/left] femoral head with a double-line sign on T2-weighted images, involving about __% of the weight-bearing surface.', '[No / Mild] collapse of the articular surface.', 'Associated bone marrow edema and small joint effusion.', 'The contralateral hip is [normal / shows similar early changes].']],
      [I, ['Avascular necrosis of the [right/left] femoral head as described.', CORR]]], 'avn osteonecrosis'),

    /* ---------------- CT ---------------- */
    B('ct-brain-normal', 'CT', 'brain', 'CT BRAIN (non-contrast) — normal', 'Native', [[F, ['Normal gray-white matter differentiation.', 'No intracranial hemorrhage. No extra-axial collection.', 'No hypodense area to suggest established infarction. No mass effect or midline shift.', 'The ventricles and basal cisterns are normal.', 'No skull fracture. The visualized paranasal sinuses and mastoid air cells are clear.']],
      [I, ['No acute intracranial abnormality.', CORR]]], 'head trauma headache'),
    B('ct-brain-bleed', 'CT', 'brain', 'CT BRAIN — acute intracerebral hemorrhage', 'Native', [[F, ['A hyperdense intraparenchymal hematoma in the [left/right] [basal ganglia / lobe] measuring about __ × __ mm (volume ~ __ ml), with surrounding hypodense edema.', 'Mass effect with effacement of the adjacent sulci and [__ mm] midline shift to the [side].', '[No] intraventricular extension. No hydrocephalus.', 'No skull fracture.']],
      [I, ['Acute intracerebral hemorrhage as described. Urgent clinical and neurosurgical correlation is advised.']]], 'hemorrhage hematoma stroke'),
    B('ct-brain-old-infarct', 'CT', 'brain', 'CT BRAIN — old infarction and atrophy', 'Native', [[F, ['Well-defined hypodense area with CSF density in the [left/right] [territory] with ex-vacuo dilatation of the adjacent ventricle, in keeping with an old (chronic) infarction.', 'Periventricular white matter hypodensities consistent with small vessel ischemic changes.', 'Generalized cerebral atrophy. No acute hemorrhage. No mass effect.']],
      [I, ['Old infarction and chronic small vessel ischemic changes with brain atrophy.', 'No acute intracranial hemorrhage.']]], 'encephalomalacia'),
    B('ct-pns-normal', 'CT', 'sinus', 'CT PARANASAL SINUSES — normal', 'Native', [[F, ['The maxillary, ethmoid, frontal and sphenoid sinuses are clear and well pneumatized.', 'The ostiomeatal complexes are patent bilaterally.', 'The nasal septum is midline. Normal turbinates.', 'No bony erosion.']],
      [I, ['Normal CT of the paranasal sinuses.']]], 'pns sinus'),
    B('ct-pns-sinusitis', 'CT', 'sinus', 'CT PARANASAL SINUSES — chronic sinusitis', 'Native', [[F, ['Mucosal thickening of both maxillary sinuses and the anterior ethmoid air cells, more on the [right/left].', 'Obstruction of the [right/left] ostiomeatal complex.', 'Deviated nasal septum to the [right/left] with a bony spur. Hypertrophy of the inferior turbinates.', 'No bony erosion or expansion.']],
      [I, ['Bilateral chronic maxillary and ethmoid sinusitis with ostiomeatal obstruction.', 'Deviated nasal septum.']]], 'sinusitis dns'),
    B('ct-chest-normal', 'CT', 'chest', 'CT CHEST (HRCT) — normal', 'Native', [[F, ['Normal lung parenchyma with no consolidation, nodule or ground-glass opacity.', 'No interstitial lung disease. No bronchiectasis.', 'The trachea and main bronchi are patent.', 'No pleural or pericardial effusion.', 'No mediastinal or hilar lymphadenopathy. Normal heart size.']],
      [I, ['Normal CT of the chest.']]], 'lung hrct'),
    B('ct-chest-pneumonia', 'CT', 'chest', 'CT CHEST — pneumonia (consolidation)', 'Native', [[F, ['Area of consolidation with air bronchograms in the [right lower lobe], with surrounding ground-glass opacity.', 'No cavitation. No lung mass.', '[Small] [right] pleural effusion.', 'Reactive mediastinal lymph nodes measuring up to __ mm in short axis.']],
      [I, ['[Right lower lobe] consolidation in keeping with pneumonia.', 'Follow-up imaging after treatment is recommended to document resolution.']]], 'pneumonia infection'),
    B('ct-abd-normal', 'CT', 'abdomen', 'CT ABDOMEN & PELVIS with IV contrast — normal', 'Contrast', [[F, ['The liver is normal in size and attenuation with no focal lesion. No biliary dilatation.', 'Normal gallbladder, spleen, pancreas and adrenal glands.', 'Both kidneys are normal in size and enhancement. No hydronephrosis or calculi.', 'No bowel wall thickening or obstruction. Normal appendix.', 'No free fluid or free air. No abdominal or pelvic lymphadenopathy.', 'Normal urinary bladder and pelvic organs.']],
      [I, ['Normal contrast-enhanced CT of the abdomen and pelvis.']]], 'abdominal pain'),
    B('ct-kub-stone', 'CT', 'abdomen', 'CT KUB (non-contrast) — ureteric stone', 'Native', [[F, ['A __ mm calculus (density ~ __ HU) in the [right/left] [proximal/distal] ureter, causing [mild/moderate] hydroureteronephrosis upstream.', 'Mild perinephric fat stranding on the same side.', 'The contralateral kidney and ureter are normal [with a small non-obstructing __ mm lower pole calculus].', 'Normal urinary bladder.']],
      [I, ['[Right/Left] ureteric calculus causing [mild] obstructive uropathy as described.']]], 'renal colic stone'),
    B('ct-appendicitis', 'CT', 'abdomen', 'CT ABDOMEN — acute appendicitis', 'Contrast', [[F, ['The appendix is dilated (diameter __ mm) with wall thickening and enhancement and surrounding fat stranding.', '[An appendicolith is seen at its base.]', 'No periappendiceal abscess. No free air.', 'Small amount of free fluid in the right iliac fossa / pelvis.']],
      [I, ['CT features of acute appendicitis. Surgical correlation is advised.']]], 'rif pain'),
    B('ct-cspine-trauma', 'CT', 'spine', 'CT CERVICAL SPINE (trauma) — no fracture', 'Native', [[F, ['Normal alignment of the cervical vertebrae.', 'No fracture or dislocation from the craniocervical junction to T1.', 'Normal prevertebral soft tissue thickness.', 'Degenerative changes [mild disc space narrowing and osteophytes at C5-C6].']],
      [I, ['No acute cervical spine fracture or malalignment.']]], 'trauma rta'),

    /* ---------------- US ---------------- */
    B('us-abd-normal', 'US', 'abdomen', 'ABDOMINAL ULTRASOUND — normal', 'Native', [[F, ['Liver: normal size (__ cm) with homogeneous echotexture and smooth outline. No focal lesion. No intrahepatic biliary dilatation.', 'Gallbladder: well distended with thin wall. No stones. Common bile duct __ mm.', 'Pancreas and spleen (__ cm): normal.', 'Right kidney __ cm and left kidney __ cm: normal size and corticomedullary differentiation. No stones or hydronephrosis.', 'Urinary bladder: normal wall, no stones. No free fluid.']],
      [I, ['Normal abdominal ultrasound.']]], 'abdomen sonar'),
    B('us-fatty-liver', 'US', 'abdomen', 'ABDOMINAL ULTRASOUND — fatty liver', 'Native', [[F, ['The liver is [mildly enlarged, __ cm] with diffusely increased echogenicity and reduced visualization of the portal vein walls and diaphragm, in keeping with fatty infiltration grade [I/II/III].', 'No focal hepatic lesion. Normal portal vein diameter.', 'Gallbladder, pancreas, spleen and both kidneys are normal.']],
      [I, ['Fatty liver, grade [I/II/III].', 'Advise correlation with liver function tests and lipid profile.']]], 'steatosis hepatomegaly'),
    B('us-gallstones', 'US', 'abdomen', 'ULTRASOUND — gallstones / cholecystitis', 'Native', [[F, ['Multiple mobile echogenic calculi with posterior acoustic shadowing within the gallbladder, the largest measuring __ mm.', 'The gallbladder wall is [normal / thickened __ mm with pericholecystic fluid and positive sonographic Murphy sign].', 'Common bile duct is not dilated (__ mm).', 'Liver, pancreas, spleen and kidneys are unremarkable.']],
      [I, ['Cholelithiasis [with sonographic features of acute cholecystitis].']]], 'gallbladder stones'),
    B('us-kidney-stone', 'US', 'abdomen', 'ULTRASOUND KUB — renal stone with hydronephrosis', 'Native', [[F, ['[Right/Left] kidney: normal size (__ cm) with [mild/moderate] hydronephrosis and a __ mm echogenic calculus with posterior shadowing at the [pelviureteric junction / lower pole].', 'The contralateral kidney is normal in size and echotexture with no hydronephrosis.', 'The urinary bladder is normal. [The ureteric jets are seen.]']],
      [I, ['[Right/Left] renal calculus with [mild] hydronephrosis.']]], 'kub nephrolithiasis'),
    B('us-pelvis-female-normal', 'US', 'pelvis', 'PELVIC ULTRASOUND (female, transabdominal) — normal', 'Native', [[F, ['The uterus is anteverted, normal in size (__ × __ × __ cm) with homogeneous myometrium. No fibroids.', 'Endometrial thickness __ mm, appropriate for the menstrual phase.', 'Right ovary __ × __ cm and left ovary __ × __ cm: normal size with follicles.', 'No adnexal mass. No free fluid in the pouch of Douglas.']],
      [I, ['Normal pelvic ultrasound.']]], 'uterus ovary gynecology'),
    B('us-early-pregnancy', 'US', 'pelvis', 'OBSTETRIC ULTRASOUND — early intrauterine pregnancy', 'Native', [[F, ['Single intrauterine gestational sac with a yolk sac and a single live embryo.', 'Crown-rump length (CRL) __ mm corresponding to __ weeks __ days of gestation.', 'Fetal heart activity is present (__ bpm).', 'No subchorionic hematoma. Both ovaries are normal. No free fluid.', 'Estimated date of delivery (EDD): __/__/____.']],
      [I, ['Single live intrauterine pregnancy of __ weeks __ days by CRL.']]], 'pregnancy obstetric crl'),
    B('us-thyroid-normal', 'US', 'sinus', 'THYROID ULTRASOUND — normal', 'Native', [[F, ['Right lobe __ × __ × __ cm and left lobe __ × __ × __ cm, isthmus __ mm: normal size.', 'Homogeneous echotexture with normal vascularity on color Doppler.', 'No thyroid nodules. No cervical lymphadenopathy.']],
      [I, ['Normal thyroid ultrasound.']]], 'thyroid neck'),
    B('us-thyroid-nodule', 'US', 'sinus', 'THYROID ULTRASOUND — thyroid nodule (TI-RADS)', 'Native', [[F, ['A [solid / mixed] [hypoechoic / isoechoic] nodule in the [right/left] lobe measuring __ × __ × __ mm, [wider-than-tall], with [smooth] margins and [no] microcalcifications.', 'ACR TI-RADS points: __ → TR __.', 'The remaining thyroid parenchyma is homogeneous. No suspicious cervical lymph nodes.']],
      [I, ['[Right/Left] thyroid nodule, ACR TI-RADS TR __. Management according to TI-RADS size criteria (FNA / follow-up).']]], 'nodule tirads goiter'),
    B('us-breast-normal', 'US', 'breast', 'BREAST ULTRASOUND — normal (BI-RADS 1)', 'Native', [[F, ['Both breasts show normal fibroglandular tissue.', 'No solid or cystic lesion. No ductal dilatation.', 'Both axillae show normal lymph nodes with preserved fatty hila.']],
      [I, ['Normal breast ultrasound. BI-RADS 1.']]], 'breast birads'),
    B('us-scrotum-normal', 'US', 'pelvis', 'SCROTAL ULTRASOUND — normal', 'Native', [[F, ['Right testis __ × __ cm and left testis __ × __ cm: normal size and homogeneous echotexture with normal vascularity.', 'Normal epididymis bilaterally.', 'No hydrocele. No varicocele (no dilated veins on Valsalva).']],
      [I, ['Normal scrotal ultrasound.']]], 'testis scrotum'),
    B('us-dvt', 'US', 'vascular', 'LOWER LIMB VENOUS DOPPLER — no DVT', 'Native', [[F, ['The common femoral, femoral, popliteal and calf veins of the [right/left] lower limb are fully compressible.', 'Normal phasic flow with augmentation. No intraluminal thrombus.', 'Great saphenous vein is patent.']],
      [I, ['No evidence of deep venous thrombosis in the [right/left] lower limb.']]], 'dvt doppler venous'),

    /* ---------------- X-RAY ---------------- */
    B('xr-chest-normal', 'X-RAY', 'chest', 'CHEST X-RAY (PA) — normal', 'Native', [[F, ['Both lung fields are clear. No consolidation or mass.', 'Normal hila. The trachea is central.', 'Cardiothoracic ratio within normal limits.', 'Both costophrenic angles are sharp. No pleural effusion or pneumothorax.', 'Normal visualized bony thorax.']],
      [I, ['Normal chest radiograph.']]], 'cxr chest'),
    B('xr-chest-pneumonia', 'X-RAY', 'chest', 'CHEST X-RAY — pneumonia', 'Native', [[F, ['Patchy airspace opacity in the [right lower zone] with air bronchograms.', 'Normal heart size. Clear [left] lung.', '[Blunting of the right costophrenic angle suggesting a small effusion.]']],
      [I, ['[Right lower zone] consolidation, likely pneumonia. Follow-up film after treatment is recommended.']]], 'consolidation infection'),
    B('xr-chest-cardiomegaly', 'X-RAY', 'chest', 'CHEST X-RAY — cardiomegaly with pleural effusion', 'Native', [[F, ['Enlarged cardiac silhouette (cardiothoracic ratio ~ 0.__).', 'Upper lobe pulmonary venous diversion and interstitial (Kerley B) lines.', 'Bilateral pleural effusions, more on the [right].']],
      [I, ['Cardiomegaly with features of pulmonary venous congestion and bilateral pleural effusions. Clinical correlation (heart failure) is advised.']]], 'heart failure effusion'),
    B('xr-lspine-degenerative', 'X-RAY', 'spine', 'LUMBOSACRAL SPINE X-RAY — degenerative changes', 'Native', [[F, ['Straightening of the lumbar lordosis.', 'Reduced disc space height at L4-L5 and L5-S1 with anterior osteophytes and endplate sclerosis.', 'Normal vertebral body heights. No fracture. No spondylolisthesis.', 'The sacroiliac joints are normal.']],
      [I, ['Lumbar spondylosis with degenerative disc disease at L4-L5 and L5-S1. MRI is advised if radicular symptoms are present.']]], 'spondylosis back pain'),
    B('xr-knee-oa', 'X-RAY', 'msk', 'KNEE X-RAY — osteoarthritis', 'Native', [[F, ['Narrowing of the [medial] tibiofemoral joint space.', 'Marginal osteophytes and subchondral sclerosis of the femoral condyles and tibial plateau.', 'Osteophytes at the patellofemoral joint.', 'No fracture. No joint effusion on this film.']],
      [I, ['[Moderate] osteoarthritis of the knee, predominantly medial compartment.']]], 'osteoarthritis'),
    B('xr-wrist-fracture', 'X-RAY', 'msk', 'WRIST X-RAY — distal radius fracture', 'Native', [[F, ['Transverse fracture of the distal radial metaphysis about __ cm from the articular surface with [dorsal] angulation and displacement (Colles-type).', '[Associated ulnar styloid fracture.]', '[No] intra-articular extension. The carpal bones are intact.']],
      [I, ['Distal radius fracture as described.']]], 'colles fracture trauma'),
    B('xr-abdomen-obstruction', 'X-RAY', 'abdomen', 'ABDOMEN X-RAY (erect / supine) — small bowel obstruction', 'Native', [[F, ['Multiple dilated small bowel loops (up to __ cm) with air-fluid levels on the erect film.', 'Paucity of gas in the colon.', 'No free air under the diaphragm.']],
      [I, ['Features suggestive of small bowel obstruction. Clinical and surgical correlation is advised.']]], 'obstruction air fluid levels'),
    B('xr-pns-sinusitis', 'X-RAY', 'sinus', "PARANASAL SINUS X-RAY (Waters' view) — maxillary sinusitis", 'Native', [[F, ['Mucosal thickening / opacification of the [right/both] maxillary sinus(es) [with an air-fluid level].', 'The frontal sinuses are clear. Nasal septum is [midline / deviated].']],
      [I, ['[Right / bilateral] maxillary sinusitis.']]], 'waters sinus'),
    B('xr-cspine-normal', 'X-RAY', 'spine', 'CERVICAL SPINE X-RAY — normal', 'Native', [[F, ['Normal cervical lordosis and alignment.', 'Normal vertebral body heights and disc spaces.', 'No fracture. Normal prevertebral soft tissue.', 'The odontoid peg is intact.']],
      [I, ['Normal cervical spine radiograph.']]], 'neck'),
    B('xr-pelvis-normal', 'X-RAY', 'msk', 'PELVIS / HIPS X-RAY — normal', 'Native', [[F, ['Normal bony pelvis. Both hip joints show preserved joint spaces.', 'Normal femoral heads and necks. No fracture.', 'The sacroiliac joints and pubic symphysis are normal.']],
      [I, ['Normal pelvic radiograph.']]], 'hip pelvis'),
  ];
  /* ---------- cleaning & importing large report collections ---------- */
  const escH = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const keepCase = (orig, rep) => (orig === orig.toUpperCase() && /[A-Z]/.test(orig) ? rep.toUpperCase() : /^[A-Z]/.test(orig) ? rep[0].toUpperCase() + rep.slice(1) : rep);
  /** clean one report: spacing / punctuation always; spelling only with corrections listed as certain. Returns plain text + list of changes. */
  function cleanText(input, { corrections = {}, safe = new Set() } = {}) {
    const changes = new Map(); const note = (k, n = 1) => changes.set(k, (changes.get(k) || 0) + n);
    let t = /<\w+[^>]*>/.test(input) ? plain(input) : String(input || '').replace(/&nbsp;/g, ' ');
    const rx = (re, rep, label) => { t = t.replace(re, (...m) => { note(label); return typeof rep === 'function' ? rep(...m) : rep.replace(/\$(\d)/g, (_, d) => (m[+d] == null ? '' : m[+d])); }); };
    t = t.replace(/\r\n?/g, '\n').replace(/ /g, ' ');
    rx(/[ \t]+([.,;:!?])/g, '$1', 'space before punctuation');
    rx(/([,;:])\1+/g, '$1', 'repeated comma/semicolon');
    rx(/(?<!\.)\.\.(?!\.)/g, '.', 'double period');
    rx(/([A-Za-z\)]{2,})([.,;:])([A-Za-z]{2,})/g, (m, a, p, b) => `${a}${p} ${b}`, 'missing space after punctuation');
    rx(/(\S)&(?=\S)|(\S)&(?=\s)|(\s)&(?=\S)/g, (m, a, b2, c) => (a ? `${a} & ` : b2 ? `${b2} &` : `${c}& `), 'spacing around &');
    rx(/[ \t]{2,}/g, ' ', 'extra spaces');
    // intentional pairs are kept: "fluid-fluid level", "that that", "had had"
    t = t.replace(/\bfluid\s+fluid\b/gi, m => m.replace(/\s+/, '-'));
    rx(/\b([A-Za-z]{2,})\s+\1\b/gi, (m, a) => (/^(that|had|fluid)$/i.test(a) ? m : a), 'repeated word');
    // spelling: only certain corrections
    t = t.replace(/[A-Za-z]+/g, w => {
      const lw = w.toLowerCase();
      if (safe.has(lw) && corrections[lw]) { note(`${lw} → ${corrections[lw]}`); return keepCase(w, corrections[lw]); }
      return w;
    });
    rx(/\b(supra|para)\s*seller\b/gi, (m, a) => `${a} sellar`, 'seller → sellar');
    rx(/\bseller(\s*(&|and)\s*supra)/gi, 'sellar$1', 'seller → sellar');
    rx(/\bseller(\s+(area|region|fossa|mass|lesion))/gi, 'sellar$1', 'seller → sellar');
    t = t.split('\n').map(l => l.replace(/\s+$/, '')).join('\n').replace(/\n{3,}/g, '\n\n').trim();
    return { text: t, changes };
  }
  /** plain text -> HTML in the department's style (blue bold title line, one div per line) */
  function textToHtml(t) {
    const lines = String(t || '').split('\n');
    let first = true;
    return lines.map(l => {
      if (!l.trim()) return '<div><br></div>';
      if (first) { first = false; return `<div dir="auto"><font color="#0072BC"><b>${escH(l.trim())}</b></font></div>`; }
      return `<div dir="auto">${escH(l)}</div>`;
    }).join('');
  }
  const modalityFromText = (type, text) => {
    const t = String(type || '').toLowerCase();
    if (t.startsWith('mr')) return 'MRI'; if (t === 'ct') return 'CT'; if (t === 'us' || t.startsWith('ultra')) return 'US'; if (/^x|^xr/.test(t)) return 'X-RAY';
    const head = String(text || '').split('\n').slice(0, 2).join(' ').toLowerCase();
    if (/\bmri\b|\bmr[acv]\b|mrcp/.test(head)) return 'MRI'; if (/\bct\b|hrct/.test(head)) return 'CT';
    if (/ultrasound|\bus\b|sonar|doppler/.test(head)) return 'US'; if (/x-?ray|radiograph|\bxr\b/.test(head)) return 'X-RAY';
    const all = String(text || '').toLowerCase();   // unknown label: look at the whole text, default MRI
    if (/\bhu\b|hypodense|hyperdense|attenuation|\bct\b/.test(all)) return 'CT';
    if (/echogenic|anechoic|hypoechoic|sonographic/.test(all)) return 'US';
    return 'MRI';
  };
  /* near-duplicate clustering (MinHash on word 3-grams, verified Jaccard >= threshold) */
  function nearClusters(texts, threshold = 0.9) {
    const norm = s => s.toLowerCase().replace(/[^a-z0-9ء-ي]+/g, ' ').trim();
    const sh = texts.map(t => { const w = norm(t).split(' ').filter(Boolean); const s = new Set(); for (let i = 0; i + 2 < w.length; i++) s.add(w[i] + ' ' + w[i + 1] + ' ' + w[i + 2]); return s; });
    const hs = (s, seed) => { let h = 2166136261 ^ seed; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
    const K = 48, R = 4;
    const sig = sh.map(s => { const m = new Array(K).fill(4294967295); for (const x of s) for (let k = 0; k < K; k++) { const h = hs(x, k * 2654435761); if (h < m[k]) m[k] = h; } return m; });
    const par = texts.map((_, i) => i); const find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    const jac = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n / (a.size + b.size - n || 1); };
    for (let b = 0; b < K / R; b++) {
      const buckets = new Map();
      sig.forEach((m, i) => { if (sh[i].size < 5) return; const key = m.slice(b * R, b * R + R).join(','); if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(i); });
      for (const l of buckets.values()) if (l.length > 1 && l.length < 400) for (let x = 0; x < l.length; x++) for (let y = x + 1; y < l.length; y++) {
        const a = find(l[x]), c = find(l[y]); if (a !== c && jac(sh[l[x]], sh[l[y]]) >= threshold) par[c] = a;
      }
    }
    return texts.map((_, i) => find(i));
  }
  /**
   * Import a collection of raw reports [{PID, date, TestType, RTXT}] into anonymous library entries:
   * clean -> drop empty -> exact de-duplication -> near de-duplication -> entries.
   * existingHashes: Set of Hash values already in the library (never duplicated again).
   */
  function importRaw(rows, { corrections = {}, safe = new Set(), existingHashes = new Set(), near = true, user = '' } = {}) {
    const stats = { total: rows.length, empty: 0, exactDup: 0, nearDup: 0, alreadyInLibrary: 0, added: 0, changes: new Map(), byModality: {} };
    const groups = new Map();
    for (const r of rows) {
      const raw = r.RTXT || r.Html || r.text || '';
      const { text, changes } = cleanText(raw, { corrections, safe });
      if (!text || text.replace(/[^A-Za-zء-ي]/g, '').length < 15) { stats.empty++; continue; }
      for (const [k, n] of changes) stats.changes.set(k, (stats.changes.get(k) || 0) + n);
      const key = text.toLowerCase().replace(/[^a-z0-9ء-ي]+/g, ' ').trim();
      const g = groups.get(key);
      if (g) { g.count++; g.pids.push(r.PID); g.dates.push(r.date); stats.exactDup++; continue; }
      groups.set(key, { text, count: 1, pids: [r.PID], dates: [r.date], type: r.TestType });
    }
    let reps = [...groups.values()];
    if (near && reps.length > 1) {
      const root = nearClusters(reps.map(g => g.text));
      const merged = new Map();
      reps.forEach((g, i) => {
        const k = root[i]; const m = merged.get(k);
        if (!m) { merged.set(k, { ...g, variants: 1 }); return; }
        stats.nearDup += g.count;
        const best = g.count > m.count || (g.count === m.count && g.text.length > m.text.length) ? g : m;
        merged.set(k, { ...best, count: m.count + g.count, pids: m.pids.concat(g.pids), dates: m.dates.concat(g.dates), variants: m.variants + 1 });
      });
      reps = [...merged.values()];
    }
    const now = new Date().toISOString();
    const entries = [];
    for (const g of reps) {
      const html = textToHtml(g.text);
      const hash = textHash(html);
      if (existingHashes.has(hash)) { stats.alreadyInLibrary++; continue; }
      const mod = modalityFromText(g.type, g.text);
      stats.byModality[mod] = (stats.byModality[mod] || 0) + 1;
      const dates = g.dates.filter(Boolean).sort();
      entries.push({ id: 'imp-' + hash, Source: 'import', Modality: mod, Contrast: /post\s*(iv\s*)?contrast|with\s+contrast|gadolinium|enhanc/i.test(g.text.split('\n')[0]) ? 'Contrast' : '',
        Region: detectRegion(html), Title: titleOf(html), Html: html, Hash: hash, Keywords: '', Count: g.count, Variants: g.variants || 1,
        PIDs: g.pids.slice(0, 30), FirstDate: dates[0] || '', LastDate: dates[dates.length - 1] || '', Favorite: false, Uses: 0, CreatedBy: user, CreatedAt: now, UpdatedAt: now });
    }
    stats.added = entries.length;
    return { entries, stats };
  }

  // the reports are in English: the "IMPRESSION/FINDINGS" style matches the existing reports of the department
  window.RW_Library = { MODALITIES, REGIONS, regionName, normalizeModality, detectRegion, titleOf, textHash, entryFromReport, topSentences, search, plain, BUILTIN,
    cleanText, textToHtml, importRaw, nearClusters, modalityFromText, sentencesOf, sentenceBank, rankSentences, completeSentence, sentKey };
})();
