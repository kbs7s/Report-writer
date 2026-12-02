
/* ==================== PDF export, local folder saving, sharing (offline, no libraries) ====================
 * Pages are rendered by the browser's own layout engine (HTML -> SVG foreignObject -> canvas), so Arabic
 * shaping and mixed RTL/LTR text look exactly like the on-screen preview. Pages are cut at blank rows,
 * the footer and page numbers are drawn on every page, and the JPEG pages are written into a small PDF.
 */
(function () {
  'use strict';
  const PX_PER_MM = 96 / 25.4;
  const PT_PER_MM = 72 / 25.4;

  const waitImages = root => Promise.all(Array.from(root.querySelectorAll('img')).map(img => (img.complete ? Promise.resolve() : new Promise(r => { img.onload = img.onerror = r; }))));

  /** render an HTML fragment at a given CSS width into a canvas (scale = device pixels per CSS px) */
  async function htmlToCanvas(html, widthPx, scale) {
    const host = document.createElement('div');
    host.style.cssText = `position:absolute;left:-20000px;top:0;width:${widthPx}px;background:#fff;color:#000`;
    host.innerHTML = html;
    document.body.appendChild(host);
    await waitImages(host);
    const heightPx = Math.ceil(host.scrollHeight) + 2;
    host.style.cssText = `width:${widthPx}px;background:#fff;color:#000`;   // back on-canvas before serialising
    const xhtml = new XMLSerializer().serializeToString(host);
    host.remove();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${widthPx}" height="${heightPx}"><foreignObject x="0" y="0" width="100%" height="100%">${xhtml}</foreignObject></svg>`;
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await img.decode();
    const c = document.createElement('canvas');
    c.width = Math.round(widthPx * scale); c.height = Math.round(heightPx * scale);
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }

  /** choose a page break at a blank row (searching upwards from the ideal cut) */
  function findBreak(canvas, start, ideal, minSlice) {
    if (ideal >= canvas.height) return canvas.height;
    const g = canvas.getContext('2d');
    const from = Math.max(start + minSlice, ideal - Math.round((ideal - start) * 0.25));
    const data = g.getImageData(0, from, canvas.width, ideal - from).data;
    const w = canvas.width;
    for (let y = ideal - from - 1; y >= 0; y--) {
      let blank = true;
      for (let x = 0; x < w; x += 3) { const i = (y * w + x) * 4; if (data[i] < 245 || data[i + 1] < 245 || data[i + 2] < 245) { blank = false; break; } }
      if (blank) return from + y;
    }
    return ideal;
  }

  /**
   * opts: { paper:{w,h} mm, margin:{top,right,bottom,left} mm, footerHtml, pageNumbers, quality, scale }
   * returns [{ bytes: Uint8Array (jpeg), width, height }]
   */
  async function renderPages(html, opts) {
    const scale = opts.scale || 2;
    const { w, h } = opts.paper, m = opts.margin;
    const contentW = (w - m.left - m.right) * PX_PER_MM;
    let body = await htmlToCanvas(html, contentW, scale);
    if (body.height > 30000) body = await htmlToCanvas(html, contentW, scale * 30000 / body.height); // canvas size limits
    const foot = opts.footerHtml ? await htmlToCanvas(opts.footerHtml, contentW, scale) : null;
    const pageW = Math.round(w * PX_PER_MM * scale), pageH = Math.round(h * PX_PER_MM * scale);
    const top = Math.round(m.top * PX_PER_MM * scale), left = Math.round(m.left * PX_PER_MM * scale), bottom = Math.round(m.bottom * PX_PER_MM * scale);
    const footH = foot ? foot.height + Math.round(2 * PX_PER_MM * scale) : 0;
    const avail = pageH - top - bottom - footH;
    const slices = [];
    for (let y = 0; y < body.height;) {
      const end = findBreak(body, y, Math.min(body.height, y + avail), Math.round(avail * 0.5));
      if (body.height - y < 4) break;
      slices.push([y, end]); y = end;
    }
    const pages = [];
    slices.forEach(([y0, y1], i) => {
      const c = document.createElement('canvas'); c.width = pageW; c.height = pageH;
      const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, pageW, pageH);
      g.drawImage(body, 0, y0, body.width, y1 - y0, left, top, body.width, y1 - y0);
      if (foot) g.drawImage(foot, left, pageH - bottom - foot.height);
      if (opts.pageNumbers && slices.length > 0) {
        g.fillStyle = '#555'; g.font = `${Math.round(9 * scale * 1.33)}px Tahoma, Arial, sans-serif`; g.textAlign = 'center';
        g.fillText(`${i + 1} / ${slices.length}`, pageW / 2, pageH - Math.max(4 * scale, bottom / 2 - 4 * scale));
      }
      const url = c.toDataURL('image/jpeg', opts.quality || 0.88);
      pages.push({ bytes: Uint8Array.from(atob(url.split(',')[1]), ch => ch.charCodeAt(0)), width: pageW, height: pageH });
    });
    return pages;
  }

  /** minimal PDF 1.4 writer: one full-page JPEG per page */
  function buildPdf(pages, paper, meta = {}) {
    const enc = new TextEncoder();
    const parts = []; const offsets = []; let len = 0;
    const push = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
    const obj = (n, body) => { offsets[n] = len; push(`${n} 0 obj\n`); body(); push('\nendobj\n'); };
    const W = (paper.w * PT_PER_MM).toFixed(2), H = (paper.h * PT_PER_MM).toFixed(2);
    const n = pages.length;
    const kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => push(`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`));
    pages.forEach((pg, i) => {
      const pn = 3 + i * 3, cn = pn + 1, im = pn + 2;
      const content = `q ${W} 0 0 ${H} 0 0 cm /Im${i} Do Q`;
      obj(pn, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im${i} ${im} 0 R >> >> /Contents ${cn} 0 R >>`));
      obj(cn, () => { push(`<< /Length ${content.length} >>\nstream\n`); push(content); push('\nendstream'); });
      obj(im, () => { push(`<< /Type /XObject /Subtype /Image /Width ${pg.width} /Height ${pg.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.bytes.length} >>\nstream\n`); push(pg.bytes); push('\nendstream'); });
    });
    const infoN = 3 + n * 3;
    const pdfStr = s => '(' + String(s || '').replace(/[^\x20-\x7e]/g, '').replace(/([()\\])/g, '\\$1') + ')';
    obj(infoN, () => push(`<< /Producer (Report Writer) /Title ${pdfStr(meta.title)} /CreationDate (D:${new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)}) >>`));
    const xref = len;
    let x = `xref\n0 ${infoN + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= infoN; i++) x += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    push(x + `trailer\n<< /Size ${infoN + 1} /Root 1 0 R /Info ${infoN} 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  }

  async function htmlToPdf(html, opts) {
    const pages = await renderPages(html, opts);
    return { blob: buildPdf(pages, opts.paper, { title: opts.title }), pages: pages.length };
  }

  /* ---------- saving into a folder on the computer (File System Access API, Chrome/Edge desktop) ---------- */
  const canPickFolder = () => typeof window.showDirectoryPicker === 'function';
  const safeName = s => String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);

  /** folder handle persisted in IndexedDB via the provided get/set functions */
  async function pickFolder(store) {
    const h = await window.showDirectoryPicker({ id: 'rw-reports', mode: 'readwrite' });
    await store.set(h);
    return h.name;
  }
  async function ensurePermission(h) {
    if (!h || !h.queryPermission) return false;
    if ((await h.queryPermission({ mode: 'readwrite' })) === 'granted') return true;
    return (await h.requestPermission({ mode: 'readwrite' })) === 'granted';
  }
  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  /** save blob as name into folder/sub (created). Returns 'folder' or 'download'. Call ensurePermission() first inside the click. */
  async function save(blob, name, { handle, sub } = {}) {
    if (handle) {
      try {
        let dir = handle;
        if (sub) dir = await handle.getDirectoryHandle(safeName(sub), { create: true });
        const fh = await dir.getFileHandle(safeName(name), { create: true });
        const wr = await fh.createWritable(); await wr.write(blob); await wr.close();
        return 'folder';
      } catch (e) { console.warn('folder save failed, downloading instead', e); }
    }
    download(blob, safeName(name));
    return 'download';
  }

  /* ---------- sending to the patient ---------- */
  function intlPhone(phone, cc = '964') {
    let d = String(phone || '').replace(/\D/g, '');
    if (!d) return '';
    if (d.startsWith('00')) d = d.slice(2);
    if (d.startsWith(cc)) return d;
    if (d.startsWith('0')) d = d.slice(1);
    return cc + d;
  }
  /** share the PDF file (system share sheet: WhatsApp, Telegram, e-mail…) */
  async function shareFile(blob, name, text) {
    const file = new File([blob], safeName(name), { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: name, text }); return 'shared'; }
      catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    }
    return 'unsupported';
  }
  const whatsappUrl = (phone, text) => `https://wa.me/${intlPhone(phone)}?text=${encodeURIComponent(text)}`;

  window.RW_PDF = { renderPages, buildPdf, htmlToPdf, canPickFolder, pickFolder, ensurePermission, save, download, safeName, intlPhone, shareFile, whatsappUrl, PX_PER_MM };
})();
