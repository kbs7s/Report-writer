
/* ==================== Smart Medical Writing Engine (offline) ====================
 * RW_Spell  : spelling + typography + report-quality analysis (pure logic, no DOM writes)
 * RW_Dict   : dictionary database manager (stores: dictionaryWords, dictionaryCorrections,
 *             medicalTerms, userDictionary, learningStatistics) incl. the learning engine
 *
 * Principles
 *  - Nothing is ever replaced automatically; every change needs the user's click.
 *  - A word is NOT treated as wrong just because it is rare: only words with a confident
 *    close match in an approved vocabulary are flagged as errors; other unknown words are
 *    shown softly as "not in dictionary".
 *  - Frequency alone never approves a word: learned words stay "pending" until an admin
 *    approves them (they are merely not nagged about).
 */
(function () {
  'use strict';

  /* ---------- normalisation & tokenising ---------- */
  const AR_LETTERS = 'ء-ي٠-٩ٮ-ۓۺ-ۿ';
  const AR_DIAC = /[ً-ٰٟـ]/g; // tashkeel + tatweel
  const isArabic = w => /[ء-ي]/.test(w);
  const normArabic = w => String(w).replace(AR_DIAC, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  const stripArabicDiacritics = w => String(w).replace(AR_DIAC, '');
  const normalizeWord = w => isArabic(w) ? stripArabicDiacritics(w).trim() : String(w).toLowerCase().trim();
  const langOf = w => isArabic(w) ? 'ar' : 'en';
  const WORD_RE = new RegExp(`[A-Za-z]+|[${AR_LETTERS}\\u064B-\\u065F\\u0670]+`, 'g');

  function tokenize(text) {
    const out = [];
    let m;
    WORD_RE.lastIndex = 0;
    while ((m = WORD_RE.exec(text))) out.push({ word: m[0], start: m.index, end: m.index + m[0].length });
    return out;
  }

  /* HTML -> plain text with one paragraph per line (used for learning & analysis outside the editor) */
  function htmlToText(html) {
    return String(html || '')
      .replace(/<(br|\/div|\/p|\/li|\/h[1-6]|\/tr)\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/\n{3,}/g, '\n\n');
  }

  /* Optimal-string-alignment distance with early exit when > max */
  function editDistance(a, b, max) {
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > max) return max + 1;
    let prev2 = null, prev = new Array(lb + 1), cur = new Array(lb + 1);
    for (let j = 0; j <= lb; j++) prev[j] = j;
    for (let i = 1; i <= la; i++) {
      cur[0] = i; let rowMin = cur[0];
      for (let j = 1; j <= lb; j++) {
        const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        cur[j] = v; if (v < rowMin) rowMin = v;
      }
      if (rowMin > max) return max + 1;
      prev2 = prev.slice(); const t = prev; prev = cur; cur = t;
    }
    return prev[lb];
  }

  /* ---------- the engine ---------- */
  function createEngine() {
    const E = {
      general: new Set(),           // bundled English word list
      generalByFirst: new Map(),    // first letter -> array
      medical: new Map(),           // word -> category (bundled lexicon + medicalTerms store)
      approved: new Map(),          // approved dictionaryWords: normalized -> lang
      learned: new Map(),           // learned/pending words: normalized -> frequency (docs)
      corrections: new Map(),       // incorrect -> correct (approved/learned corrections + seed)
      userWords: new Set(),         // current user's dictionary
      ignore: new Set(),            // session ignore list (per report)
      alternatives: [],             // [[term, alt], ...] for terminology consistency
      learnedThreshold: 3,
      _cache: new Map(),
    };

    E.setGeneral = function (words) {
      E.general = words instanceof Set ? words : new Set(words);
      E.generalByFirst = new Map();
      for (const w of E.general) {
        const k = w[0];
        if (!E.generalByFirst.has(k)) E.generalByFirst.set(k, []);
        E.generalByFirst.get(k).push(w);
      }
      E._cache.clear();
    };
    E.invalidate = () => E._cache.clear();

    const isNumberish = w => /\d/.test(w);
    E.isKnown = function (word) {
      const lw = normalizeWord(word);
      if (!lw) return true;
      if (E.userWords.has(lw) || E.approved.has(lw) || E.medical.has(lw)) return true;
      if (isArabic(lw)) return false;
      return E.general.has(lw);
    };

    function candidatePool(lw) {
      const pools = [];
      const seen = new Set();
      const add = (w, src) => { if (!seen.has(w)) { seen.add(w); pools.push([w, src]); } };
      for (const w of E.medical.keys()) add(w, 'medical');
      for (const w of E.approved.keys()) add(w, 'approved');
      for (const w of E.userWords) add(w, 'user');
      for (const [w, f] of E.learned) if (f >= E.learnedThreshold) add(w, 'learned');
      const firsts = new Set([lw[0], lw[1]].filter(Boolean));
      for (const f of firsts) (E.generalByFirst.get(f) || []).forEach(w => add(w, 'general'));
      return pools;
    }
    const SRC_RANK = { correction: 0, medical: 1, approved: 1, user: 1, learned: 3, general: 2 };

    E.suggest = function (word, limit = 5) {
      const lw = normalizeWord(word);
      if (isArabic(lw)) return suggestArabic(lw, limit);
      const max = lw.length <= 4 ? 1 : 2;
      const res = [];
      const corr = E.corrections.get(lw);
      if (corr) res.push({ word: corr, dist: 0, src: 'correction' });
      for (const [w, src] of candidatePool(lw)) {
        if (w === lw || w === corr || Math.abs(w.length - lw.length) > max) continue;
        if (w.length < 2) continue;
        const d = editDistance(lw, w, max);
        if (d <= max) res.push({ word: w, dist: d, src });
      }
      res.sort((a, b) => a.dist - b.dist || SRC_RANK[a.src] - SRC_RANK[b.src]
        || commonPrefix(lw, b.word) - commonPrefix(lw, a.word) || a.word.localeCompare(b.word));
      return res.slice(0, limit).map(r => ({ ...r, word: matchCase(word, r.word) }));
    };
    const commonPrefix = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };
    function matchCase(orig, sugg) {
      if (orig === orig.toUpperCase() && orig.length > 1) return sugg.toUpperCase();
      if (orig[0] === orig[0].toUpperCase()) return sugg[0].toUpperCase() + sugg.slice(1);
      return sugg;
    }

    function suggestArabic(lw, limit) {
      const n = normArabic(lw);
      const res = [];
      const consider = (w, src) => { if (w !== lw && normArabic(w) === n) res.push({ word: w, dist: 0, src }); };
      for (const w of E.approved.keys()) if (isArabic(w)) consider(w, 'approved');
      for (const w of E.userWords) if (isArabic(w)) consider(w, 'user');
      for (const [w, f] of E.learned) if (isArabic(w) && f >= E.learnedThreshold) consider(w, 'learned');
      return res.slice(0, limit);
    }

    /* Try to split a run-together word ("seenthe" -> "seen the") */
    function splitSuggestion(lw) {
      if (lw.length < 5) return null;
      let best = null;
      for (let i = 2; i <= lw.length - 2; i++) {
        const a = lw.slice(0, i), b = lw.slice(i);
        const okA = E.isKnown(a) && (a.length > 2 || ['no', 'of', 'in', 'is', 'to', 'on', 'at', 'an', 'as', 'by', 'or'].includes(a));
        const okB = E.isKnown(b) && (b.length > 2 || ['no', 'of', 'in', 'is', 'to', 'on', 'at', 'an', 'as', 'by', 'or'].includes(b));
        if (okA && okB) { const score = Math.min(a.length, b.length); if (!best || score > best.score) best = { text: `${a} ${b}`, score }; }
      }
      return best && best.text;
    }

    /** Returns null when the word is fine, else {level, code, suggestions, message} */
    E.checkWord = function (word) {
      const lw = normalizeWord(word);
      if (!lw || lw.length < 2 || isNumberish(lw)) return null;
      if (E._cache.has(lw)) return E._cache.get(lw);
      const r = checkWordUncached(word, lw);
      E._cache.set(lw, r);
      return r;
    };
    function checkWordUncached(word, lw) {
      if (E.ignore.has(lw)) return null;
      const arabic = isArabic(lw);
      const corr = E.corrections.get(lw);
      if (corr && corr !== lw) {
        const validWord = E.isKnown(lw);
        return { level: validWord ? 'warning' : 'error', code: 'spelling', suggestions: E.suggest(word).map(s => s.word),
          message: validWord ? `قد تكون الكلمة مقصودة بـ "${corr}"` : `خطأ املائي محتمل` };
      }
      if (E.isKnown(lw)) return null;
      if (arabic) {
        // Arabic: only flag when a known spelling variant exists (e.g. ة/ه ، ى/ي ، همزات)
        const s = suggestArabic(lw, 5);
        return s.length ? { level: 'warning', code: 'spelling-ar', suggestions: s.map(x => x.word), message: 'صيغة املائية مختلفة عن المعتمدة في القاموس' } : null;
      }
      if (word.length <= 6 && word === word.toUpperCase()) return null; // abbreviation (MRI, DWI, LNs)
      const learnedFreq = E.learned.get(lw) || 0;
      const sugg = E.suggest(word);
      const strong = sugg.filter(s => s.src !== 'general' || lw.length > 3);
      const best = strong[0];
      const split = splitSuggestion(lw);
      if (learnedFreq >= E.learnedThreshold) {
        // familiar from previous reports but not approved: only warn if very close to an approved medical term
        const med = sugg.find(s => (s.src === 'medical' || s.src === 'approved') && s.dist <= 1);
        return med ? { level: 'warning', code: 'learned-close', suggestions: [med.word, ...sugg.map(s => s.word).filter(w => w !== med.word)].slice(0, 5),
          message: `كلمة متكررة في التقارير السابقة لكنها غير معتمدة، وقريبة من "${med.word}"` } : null;
      }
      if (best && (best.dist <= 1 || (best.dist === 2 && lw.length >= 6))) {
        const list = sugg.map(s => s.word);
        if (split && !list.includes(split)) list.push(split);
        return { level: 'error', code: 'spelling', suggestions: list.slice(0, 6), message: 'خطأ املائي محتمل' };
      }
      if (split) return { level: 'error', code: 'missing-space', suggestions: [split, ...sugg.map(s => s.word)].slice(0, 6), message: 'يبدو ان هناك مسافة ناقصة بين كلمتين' };
      return { level: 'unverified', code: 'unknown', suggestions: sugg.map(s => s.word), message: 'كلمة غير موجودة في القاموس (قد تكون صحيحة)' };
    }

    /* ---------- full analysis of a text (paragraphs separated by \n) ---------- */
    E.analyze = function (text, opts = {}) {
      const findings = [];
      const push = f => findings.push({ ...f, key: `${f.code}:${(f.text || '').toLowerCase()}` });
      const tokens = tokenize(text);

      // 1. spelling
      if (opts.spelling !== false) {
        for (const t of tokens) {
          const r = E.checkWord(t.word);
          if (r) push({ ...r, start: t.start, end: t.end, text: t.word });
        }
      }
      // 2. repeated words ("the the")
      for (let i = 1; i < tokens.length; i++) {
        const a = tokens[i - 1], b = tokens[i];
        const between = text.slice(a.end, b.start);
        if (a.word.toLowerCase() === b.word.toLowerCase() && /^[  ]+$/.test(between) && a.word.length > 1 && !/^(had|that)$/i.test(a.word)) {
          push({ level: 'error', code: 'repeated-word', start: a.end, end: b.end, text: `${a.word} ${b.word}`, message: `كلمة مكررة: "${b.word}"`, fix: { start: a.end, end: b.end, replacement: '' } });
        }
      }
      // 3. spacing & punctuation
      const re = (pattern, fn) => { let m; const r = new RegExp(pattern, 'g'); while ((m = r.exec(text))) fn(m); };
      re('([^\\s\\n])([ \\u00A0]{2,})(?=[^\\s\\n])', m => {
        const s = m.index + m[1].length;
        push({ level: 'suggestion', code: 'extra-space', start: s, end: s + m[2].length, text: m[2], message: 'مسافات زائدة', fix: { start: s, end: s + m[2].length, replacement: ' ' } });
      });
      re('([A-Za-z\\u0621-\\u064A\\)])([ \\u00A0]+)([.,;:!?،؛])', m => {
        const s = m.index + m[1].length;
        push({ level: 'suggestion', code: 'space-before-punct', start: s, end: s + m[2].length + 1, text: m[2] + m[3], message: 'مسافة قبل علامة الترقيم', fix: { start: s, end: s + m[2].length, replacement: '' } });
      });
      re('([A-Za-z\\u0621-\\u064A]{2,}|\\))([.,;:!?،؛])([A-Za-z\\u0621-\\u064A]{2,})', m => {
        const s = m.index + m[1].length + 1;
        push({ level: 'warning', code: 'missing-space-after-punct', start: s - 1, end: s + m[3].length, text: m[2] + m[3], message: 'مسافة ناقصة بعد علامة الترقيم', fix: { start: s, end: s, replacement: ' ' } });
      });
      re('[.,;:!?،؛]{2,}', m => {
        const t = m[0];
        if (/^\.{3}$/.test(t)) return; // ellipsis is fine
        push({ level: 'warning', code: 'punctuation', start: m.index, end: m.index + t.length, text: t, message: `علامات ترقيم غير معتادة "${t}"`, fix: { start: m.index, end: m.index + t.length, replacement: t[0] } });
      });

      // 4. paragraph-level checks
      const paras = []; let pos = 0;
      text.split('\n').forEach(line => { paras.push({ text: line, start: pos }); pos += line.length + 1; });
      const words = tokens.length;
      if (opts.quality !== false) {
        if (!words) push({ level: 'error', code: 'empty', start: 0, end: 0, text: '', message: 'التقرير فارغ' });
        else if (words < (opts.minWords || 15)) push({ level: 'warning', code: 'short', start: 0, end: 0, text: '', message: `التقرير قصير جداً (${words} كلمة)` });
        paras.forEach((p, i) => {
          const t = p.text.trim();
          if (!t) return;
          if (/^\*+$/.test(t)) push({ level: 'warning', code: 'placeholder', start: p.start, end: p.start + p.text.length, text: t, message: 'علامة نجوم (**) متبقية — هل هي مكان لنص لم يكتب؟' });
          if (/[:：]$/.test(t)) {
            const next = paras.slice(i + 1).find(x => x.text.trim() && !/^\*+$/.test(x.text.trim()));
            if (!next || /[:：]$/.test(next.text.trim())) push({ level: 'warning', code: 'empty-section', start: p.start, end: p.start + p.text.length, text: t, message: `قسم فارغ: "${t}"` });
          }
          const wc = tokenize(t).length;
          if (wc >= 7 && !/[.!?:)؟。]$/.test(t) && !/^[-•*\d]/.test(t)) {
            push({ level: 'suggestion', code: 'unfinished', start: p.start + p.text.length, end: p.start + p.text.length, text: t.slice(-30), message: 'جملة طويلة لا تنتهي بنقطة', fix: { start: p.start + p.text.replace(/\s+$/, '').length, end: p.start + p.text.replace(/\s+$/, '').length, replacement: '.' } });
          }
        });
        // duplicated sentences
        const seen = new Map();
        const sentRe = /[^.!?\n؟]+[.!?؟]?/g; let m;
        while ((m = sentRe.exec(text))) {
          const raw = m[0]; const norm = raw.toLowerCase().replace(/[^a-zء-ي0-9]+/g, ' ').trim();
          if (norm.split(' ').length < 4) continue;
          if (seen.has(norm)) push({ level: 'warning', code: 'duplicate-sentence', start: m.index, end: m.index + raw.length, text: raw.trim(), message: 'جملة مكررة في التقرير' });
          else seen.set(norm, m.index);
        }
        // inconsistent terminology
        const lowerTokens = new Set(tokens.map(t => t.word.toLowerCase()));
        const pairs = [...E.alternatives];
        for (const [inc, cor] of E.corrections) pairs.push([cor, inc]);
        const reported = new Set();
        for (const [a, b] of pairs) {
          if (a !== b && lowerTokens.has(a) && lowerTokens.has(b)) {
            const k = [a, b].sort().join('|'); if (reported.has(k)) continue; reported.add(k);
            const t = tokens.find(x => x.word.toLowerCase() === b);
            push({ level: 'warning', code: 'inconsistent-term', start: t.start, end: t.end, text: b, message: `استخدام مصطلحين مختلفين لنفس المعنى: "${a}" و "${b}"` });
          }
        }
        // possible contradictions (rule based, never a diagnosis)
        contradictions(text).forEach(c => push(c));
      }
      const order = { error: 0, warning: 1, suggestion: 2, info: 3, unverified: 4 };
      findings.sort((a, b) => order[a.level] - order[b.level] || a.start - b.start);
      return { findings, stats: textStats(text) };
    };

    const NEG = /\b(no|not|without|absent|absence of|negative for|free of|nor|rule out|r\/o)\b/i;
    // lines that describe the request / history / differential, not findings
    const CONTEXT = /^\s*(clinical|history|indication|known|a known|case of|evaluation|follow[- ]?up|ddx|differential|r\/o|to exclude|referr|compar)/i;
    const singular = (t, all) => (/(is|us)$/.test(t) ? t : /(ss|sh|ch|x)es$/.test(t) ? t.slice(0, -2) : /i$/.test(t) && all.includes(t.slice(0, -1) + 'us') ? t.slice(0, -1) + 'us' : /[^s]s$/.test(t) ? t.slice(0, -1) : t);
    const LEVELS = s => new Set((s.toUpperCase().match(/\b[CTLDS]\d{1,2}(\s*[-/]\s*[CTLDS]?\d{1,2})?\b/g) || []).map(x => x.replace(/\s/g, '')));
    let ANAT = null;
    const anatomyOf = s => {
      if (!ANAT) { const w = (window.RW_LEXICON && window.RW_LEXICON.words) || {}; ANAT = new Set(Object.keys(w).filter(k => w[k] === 'anatomy')); ['gb', 'ub', 'cbd', 'chd', 'bony', 'bone', 'bones', 'osseous', 'skeletal'].forEach(x => ANAT.add(x)); }
      return new Set((s.toLowerCase().match(/[a-z]+/g) || []).filter(x => ANAT.has(x)));
    };
    /* "no X" and an affirmative "X" in the same report, about the SAME organ (or both without one).
       Always only information: it is a prompt to re-read, never a diagnosis. */
    function contradictions(text) {
      const out = [];
      const terms = (window.RW_LEXICON && window.RW_LEXICON.findingTerms) || [];
      const sentences = []; const re = /[^.!?\n]+/g; let m;
      let lastLevels = new Set();   // a level heading ("L4-L5:") applies to the following sentences
      while ((m = re.exec(text))) {
        const lv = LEVELS(m[0]); if (lv.size) lastLevels = lv;
        if (!CONTEXT.test(m[0])) sentences.push({ s: m[0], start: m.index, anat: null, levels: lv.size ? lv : lastLevels });
      }
      const bases = [...new Set(terms.map(t => singular(t, terms)))];
      for (const base of bases) {
        const forms = [base, base + 's', base + 'es']; if (base.endsWith('us')) forms.push(base.slice(0, -2) + 'i');
        const tRe = new RegExp(`\\b(${forms.join('|')})\\b(?!\\s+effect)`, 'i');
        const neg = [], pos = [];
        for (const x of sentences) {
          const at = x.s.search(tRe); if (at < 0) continue;
          (NEG.test(x.s.slice(0, at)) ? neg : pos).push(x);
        }
        if (!neg.length || !pos.length) continue;
        let pair = null;
        for (const a of neg) { a.anat = a.anat || anatomyOf(a.s);
          for (const b of pos) { b.anat = b.anat || anatomyOf(b.s);
            // a statement without an organ ("No fractures") covers the whole study; otherwise the organ must match
            const la = a.levels, lb = b.levels;
            const otherLevel = la.size && lb.size && ![...la].some(x => lb.has(x));
            const side = x => (/\b(bilateral|both)\b/i.test(x) ? 'both' : /\b(left|lt)\b/i.test(x) ? (/\b(right|rt)\b/i.test(x) ? 'both' : 'L') : /\b(right|rt)\b/i.test(x) ? 'R' : '');
            const sa = side(a.s), sb = side(b.s);
            const otherSide = sa && sb && sa !== 'both' && sb !== 'both' && sa !== sb;
            // "no significant X" + "minimal X" agree with each other
            const graded = (/\bno\s+(significant|gross|definite|major|obvious|large|appreciable|marked)\b/i.test(a.s) && /\b(minimal|mild|small|tiny|subtle|trace|slight)\b/i.test(b.s))
              || /\bno\s+(additional|other|further|new|second|more)\b/i.test(a.s);   // "no other lesion" implies one exists
            const same = !otherLevel && !otherSide && !graded && (!a.anat.size || [...a.anat].some(x => b.anat.has(x)));
            if (same) { pair = [a, b]; break; } }
          if (pair) break; }
        if (!pair) continue;
        const [a, b] = pair;
        out.push({ level: 'info', code: 'contradiction', start: b.start, end: b.start + b.s.length,
          text: base, message: `عبارات قد تكون متناقضة حول "${base}": «${a.s.trim().slice(0, 60)}» و «${b.s.trim().slice(0, 60)}» — يرجى المراجعة` });
      }
      return out;
    }

    return E;
  }

  function textStats(text) {
    const t = String(text || '');
    const words = tokenize(t).length;
    const chars = t.replace(/\n/g, '').length;
    const charsNoSpace = t.replace(/\s/g, '').length;
    const paragraphs = t.split('\n').filter(x => x.trim()).length;
    return { words, chars, charsNoSpace, paragraphs };
  }

  /* ---------- DOM helpers: map editor text nodes <-> plain offsets ---------- */
  const BLOCK = /^(DIV|P|LI|H[1-6]|BLOCKQUOTE|TR|UL|OL|TABLE|PRE)$/;
  function buildTextMap(root) {
    const segs = []; let text = '';
    const walk = node => {
      for (let n = node.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 3) { segs.push({ node: n, start: text.length }); text += n.nodeValue; }
        else if (n.nodeType === 1) {
          if (n.tagName === 'BR') { text += '\n'; continue; }
          const block = BLOCK.test(n.tagName);
          if (block && text && !text.endsWith('\n')) text += '\n';
          walk(n);
          if (block && !text.endsWith('\n')) text += '\n';
        }
      }
    };
    walk(root);
    return {
      text,
      toRange(start, end) {
        const loc = off => {
          for (let i = segs.length - 1; i >= 0; i--) {
            const s = segs[i];
            if (off >= s.start && off <= s.start + s.node.nodeValue.length) return { node: s.node, offset: off - s.start };
          }
          return null;
        };
        const a = loc(start), b = loc(end);
        if (!a || !b) return null;
        const r = document.createRange();
        try { r.setStart(a.node, a.offset); r.setEnd(b.node, b.offset); } catch (e) { return null; }
        return r;
      },
    };
  }

  /* ---------- compressed word list loader ---------- */
  async function loadGeneralWords(b64) {
    if (!b64 || b64.length < 100) return new Set(); // placeholder not filled (dev build)
    try {
      const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      if (typeof DecompressionStream === 'undefined') return new Set();
      const stream = new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'));
      const txt = await new Response(stream).text();
      return new Set(txt.split('\n'));
    } catch (e) { console.warn('word list', e); return new Set(); }
  }

  window.RW_Spell = { createEngine, tokenize, htmlToText, editDistance, normalizeWord, normArabic, isArabic, langOf, textStats, buildTextMap, loadGeneralWords, EN_WORDS_B64: '@@DATA:enwords@@' };
})();

/* ==================== Dictionary database & learning engine ==================== */
(function () {
  'use strict';
  const { tokenize, htmlToText, normalizeWord, langOf, isArabic } = window.RW_Spell;
  const now = () => new Date().toISOString();

  function createDict(db) {
    const D = { db };

    D.wordsOf = html => {
      const set = new Set();
      for (const t of tokenize(htmlToText(html))) {
        const w = normalizeWord(t.word);
        if (w.length >= 2 && !/\d/.test(w)) set.add(w);
      }
      return set;
    };

    /** Seed bundled lexicon into medicalTerms (once) */
    D.seedMedicalTerms = async function () {
      const lex = window.RW_LEXICON;
      const existing = new Set((await db.all('medicalTerms')).map(t => t.TermID));
      const rows = [];
      for (const [w, cat] of Object.entries(lex.words)) {
        const id = `en:${w}`;
        if (!existing.has(id)) rows.push({ TermID: id, Term: w, AlternativeTerms: [], Language: 'en', MedicalCategory: cat, Description: '', Approved: true, Source: 'bundled', CreatedAt: now() });
      }
      const alts = { homogeneous: ['homogenous'], heterogeneous: ['heterogenous'], hemorrhage: ['haemorrhage'], tumor: ['tumour'], edema: ['oedema'], calyces: ['calices'], hemangioma: ['haemangioma'], ischemic: ['ischaemic'] };
      rows.forEach(r => { if (alts[r.Term]) r.AlternativeTerms = alts[r.Term]; });
      if (rows.length) await db.bulkPut('medicalTerms', rows);
      const corr = new Set((await db.all('dictionaryCorrections')).map(c => c.CorrectionID));
      const crow = [];
      for (const [inc, cor] of Object.entries(lex.corrections)) {
        const id = `en:${inc}>${cor}`;
        if (!corr.has(id)) crow.push({ CorrectionID: id, IncorrectWord: inc, CorrectWord: cor, Language: 'en', Occurrences: 0, Approved: true, ApprovedBy: 'system', Source: 'bundled', CreatedAt: now() });
      }
      if (crow.length) await db.bulkPut('dictionaryCorrections', crow);
      return { terms: rows.length, corrections: crow.length };
    };

    /** Load everything the engine needs for a given user */
    D.loadInto = async function (engine, userId) {
      const [terms, words, corrs, userDict, stats] = await Promise.all([
        db.all('medicalTerms'), db.all('dictionaryWords'), db.all('dictionaryCorrections'), db.all('userDictionary'), db.all('learningStatistics'),
      ]);
      engine.medical = new Map();
      engine.alternatives = [];
      terms.forEach(t => {
        if (t.Approved === false) return;
        engine.medical.set(normalizeWord(t.Term), t.MedicalCategory || 'medical');
        (t.AlternativeTerms || []).forEach(a => { engine.medical.set(normalizeWord(a), t.MedicalCategory || 'medical'); engine.alternatives.push([normalizeWord(t.Term), normalizeWord(a)]); });
      });
      Object.keys(window.RW_LEXICON.words).forEach(w => { if (!engine.medical.has(w) && !terms.some(t => t.Term === w)) engine.medical.set(w, window.RW_LEXICON.words[w]); });
      engine.approved = new Map(); engine.learned = new Map();
      words.forEach(w => {
        if (w.Approved) engine.approved.set(w.NormalizedWord, w.Language);
        else if (w.Rejected) return;
        else engine.learned.set(w.NormalizedWord, w.Frequency || 0);
      });
      stats.forEach(s => { if (s.word && !engine.learned.has(s.word) && !engine.approved.has(s.word)) engine.learned.set(s.word, s.docs || 0); });
      engine.corrections = new Map();
      corrs.filter(c => c.Approved !== false).forEach(c => engine.corrections.set(normalizeWord(c.IncorrectWord), normalizeWord(c.CorrectWord)));
      engine.userWords = new Set(userDict.filter(u => u.UserID === userId).map(u => normalizeWord(u.Word)));
      engine.invalidate();
      return { terms: terms.length, words: words.length, corrections: corrs.length, user: engine.userWords.size };
    };

    /* ---- learning ---- */
    D.learnFromReports = async function (patients, engine) {
      const counts = new Map();
      let scanned = 0;
      for (const p of patients) {
        if (!p.RTXT) continue; scanned++;
        for (const w of D.wordsOf(p.RTXT)) counts.set(w, (counts.get(w) || 0) + 1);
      }
      const stamp = now();
      const statRows = [...counts].map(([word, docs]) => ({ key: `${langOf(word)}:${word}`, word, lang: langOf(word), docs, lastSeen: stamp }));
      // full re-learn replaces the statistics (approved vocabulary is untouched)
      for (const old of await db.all('learningStatistics')) {
        if (old.key !== '__meta' && !counts.has(old.word)) await db.del('learningStatistics', old.key);
      }
      await db.bulkPut('learningStatistics', statRows);
      await db.put('learningStatistics', { key: '__meta', lastFullLearn: stamp, reportsScanned: scanned, distinctWords: counts.size });
      // candidate vocabulary: words not known to the bundled lists, seen in >= 2 reports
      const existing = new Map((await db.all('dictionaryWords')).map(w => [w.WordID, w]));
      const rows = [];
      for (const [word, docs] of counts) {
        const known = engine && (engine.medical.has(word) || engine.general.has(word));
        const id = `${langOf(word)}:${word}`;
        const ex = existing.get(id);
        if (ex) { if (ex.Frequency !== docs) rows.push({ ...ex, Frequency: docs, UpdatedAt: stamp }); continue; }
        if (known || docs < 2) continue;
        rows.push({ WordID: id, Word: word, NormalizedWord: word, Language: langOf(word), Category: isArabic(word) ? 'arabic' : 'learned', Frequency: docs, Approved: false, Source: 'learned', CreatedAt: stamp, UpdatedAt: stamp });
      }
      if (rows.length) await db.bulkPut('dictionaryWords', rows);
      return { scanned, distinct: counts.size, candidates: rows.length };
    };

    /** Incremental learning when one report is saved: diff old vs new word sets */
    D.learnOnSave = async function (oldHtml, newHtml) {
      const a = D.wordsOf(oldHtml), b = D.wordsOf(newHtml);
      const changes = [];
      for (const w of b) if (!a.has(w)) changes.push([w, +1]);
      for (const w of a) if (!b.has(w)) changes.push([w, -1]);
      const stamp = now();
      for (const [w, d] of changes) {
        const key = `${langOf(w)}:${w}`;
        const cur = await db.get('learningStatistics', key);
        const docs = Math.max(0, ((cur && cur.docs) || 0) + d);
        await db.put('learningStatistics', { key, word: w, lang: langOf(w), docs, lastSeen: stamp });
      }
      return changes.length;
    };

    D.addWord = async function ({ word, language, category = 'manual', approved = true, source = 'manual', user }) {
      const n = normalizeWord(word); const lang = language || langOf(n);
      const id = `${lang}:${n}`; const ex = await db.get('dictionaryWords', id); const stamp = now();
      const rec = { ...(ex || { CreatedAt: stamp, Frequency: 0 }), WordID: id, Word: word.trim(), NormalizedWord: n, Language: lang, Category: category, Approved: !!approved, Rejected: false, Source: ex ? ex.Source : source, UpdatedAt: stamp, ApprovedBy: approved ? user : undefined };
      await db.put('dictionaryWords', rec); return rec;
    };
    D.addUserWord = async function (userId, word) {
      const n = normalizeWord(word); const lang = langOf(n);
      const rec = { id: `${userId}|${lang}|${n}`, UserID: userId, Word: n, Language: lang, AddedAt: now() };
      await db.put('userDictionary', rec); return rec;
    };
    D.approveWord = async function (id, user, approved = true) {
      const w = await db.get('dictionaryWords', id); if (!w) return null;
      Object.assign(w, { Approved: approved, Rejected: !approved, ApprovedBy: user, UpdatedAt: now() });
      await db.put('dictionaryWords', w); return w;
    };
    D.recordCorrection = async function (incorrect, correct, user) {
      const a = normalizeWord(incorrect), b = normalizeWord(correct);
      if (!a || !b || a === b) return null;
      const lang = langOf(a); const id = `${lang}:${a}>${b}`;
      const ex = await db.get('dictionaryCorrections', id); const stamp = now();
      const rec = ex ? { ...ex, Occurrences: (ex.Occurrences || 0) + 1, UpdatedAt: stamp, LastUsedBy: user }
        : { CorrectionID: id, IncorrectWord: a, CorrectWord: b, Language: lang, Occurrences: 1, Approved: true, ApprovedBy: user, Source: 'user', CreatedAt: stamp, UpdatedAt: stamp };
      await db.put('dictionaryCorrections', rec); return rec;
    };
    D.resetLearning = async function () {
      const stats = await db.all('learningStatistics');
      for (const s of stats) await db.del('learningStatistics', s.key);
      const words = await db.all('dictionaryWords');
      let removed = 0;
      for (const w of words) if (!w.Approved && w.Source === 'learned') { await db.del('dictionaryWords', w.WordID); removed++; }
      return { stats: stats.length, removed };
    };
    D.exportAll = async function () {
      const out = { app: 'report-writer-dictionary', version: 1, exported: now() };
      for (const s of ['dictionaryWords', 'dictionaryCorrections', 'medicalTerms', 'userDictionary']) out[s] = await db.all(s);
      return out;
    };
    D.importAll = async function (data) {
      const keys = { dictionaryWords: 'WordID', dictionaryCorrections: 'CorrectionID', medicalTerms: 'TermID', userDictionary: 'id' };
      const counts = {};
      for (const [s, k] of Object.entries(keys)) {
        if (!Array.isArray(data[s])) continue;
        const rows = data[s].filter(r => r && r[k]);
        await db.bulkPut(s, rows); counts[s] = rows.length;
      }
      return counts;
    };
    return D;
  }
  window.RW_Dict = { createDict };
})();
