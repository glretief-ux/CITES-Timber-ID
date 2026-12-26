/* Minimal PDF writer for the inspection record: A4, Helvetica text and JPEG photographs. No libraries. */
(function () {
  const W = { r: [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,0,556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500], b: [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,0,556,0,278,556,500,1000,556,556,333,1000,667,333,1000,0,611,0,0,278,278,500,500,350,556,1000,333,1000,556,333,944,0,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556] };
  const CP = {}; "\u20ac \u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152 \u017d  \u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153 \u017e\u0178".split("").forEach((c, i) => { if (c !== " ") CP[c] = 128 + i; });
  const PW = 595.28, PH = 841.89, M = 48, CW = PW - 2 * M, BOTTOM = 62;
  window.TIDpdf = function () {
    const pages = [], images = []; let ops, y, lost = 0;
    const known = c => { const n = c.charCodeAt(0); return (n >= 32 && n <= 126) || (n >= 160 && n <= 255) ? n : CP[c]; };
    // Characters outside the PDF's Latin set lose their accent, or become "?" and are counted.
    const codes = s => { const out = []; for (const c of String(s).normalize("NFC")) { let n = c.length === 1 ? known(c) : undefined; if (n === undefined) { const plain = c.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); n = plain.length === 1 ? known(plain) : undefined; lost++; if (n === undefined) n = 63; } out.push(n); } return out; };
    const width = (a, size, f) => a.reduce((t, n) => t + (W[f][n - 32] || 500), 0) * size / 1000;
    function wrap(s, size, f, max) {
      const lines = [];
      String(s).replace(/\r/g, "").replace(/\t/g, " ").split("\n").forEach(par => {
        let line = [];
        par.split(" ").forEach(word => {
          let w = codes(word);
          const next = line.length ? line.concat(32, w) : w;
          if (width(next, size, f) <= max) { line = next; return; }
          if (line.length) lines.push(line);
          while (width(w, size, f) > max) { let k = w.length - 1; while (k > 1 && width(w.slice(0, k), size, f) > max) k--; lines.push(w.slice(0, k)); w = w.slice(k); }
          line = w;
        });
        lines.push(line);
      });
      return lines;
    }
    const hex = a => a.map(n => n.toString(16).padStart(2, "0")).join("");
    const draw = (a, x, yy, size, f, grey) => ops.push("BT /" + (f === "b" ? "F2" : "F1") + " " + size + " Tf " + (grey || 0) + " g " + x.toFixed(2) + " " + yy.toFixed(2) + " Td <" + hex(a) + "> Tj ET");
    const page = () => { ops = []; pages.push(ops); y = PH - M; };
    const need = h => { if (y - h < BOTTOM) page(); };
    page();
    function text(s, o) {
      o = o || {}; const size = o.size || 10, f = o.bold ? "b" : "r", x = M + (o.indent || 0);
      wrap(s, size, f, CW - (o.indent || 0)).forEach(l => { need(size * 1.4); y -= size * 1.4; draw(l, x, y + size * 0.3, size, f, o.grey); });
      y -= o.after || 0;
    }
    return {
      text,
      title: s => text(s, { size: 18, bold: true, after: 2 }),
      heading(s, room) { need(room || 60); y -= 12; text(s, { size: 12.5, bold: true }); ops.push("0.6 G 0.8 w " + M + " " + (y - 1).toFixed(2) + " m " + (PW - M).toFixed(2) + " " + (y - 1).toFixed(2) + " l S"); y -= 7; },
      field(label, value) {
        const size = 10, col = 150, a = wrap(label, size, "b", col - 8), b = wrap(value, size, "r", CW - col), n = Math.max(a.length, b.length);
        if (n <= 6) need(n * size * 1.4); // keep short entries on one page
        for (let i = 0; i < n; i++) { need(size * 1.4); y -= size * 1.4; if (a[i]) draw(a[i], M, y + 3, size, "b", 0.25); if (b[i]) draw(b[i], M + col, y + 3, size, "r"); }
        y -= 2;
      },
      image(bytes, w, h, caption) {
        const s = Math.min(CW / w, 292 / h), dw = w * s, dh = h * s;
        need(dh + 36); y -= dh;
        images.push({ bytes, w, h });
        ops.push("q " + dw.toFixed(2) + " 0 0 " + dh.toFixed(2) + " " + M + " " + y.toFixed(2) + " cm /Im" + images.length + " Do Q");
        y -= 3; text(caption, { size: 9, grey: 0.25, after: 10 });
      },
      get lost() { return lost; },
      finish(title, footer, pg) {
        const lostBody = lost;
        pages.forEach((p, i) => { ops = p; wrap(footer, 7.5, "r", CW - 70).slice(0, 3).forEach((l, k) => draw(l, M, 40 - k * 10, 7.5, "r", 0.35)); const n = codes((pg || "Page # of #").replace("#", i + 1).replace("#", pages.length)); draw(n, PW - M - width(n, 8, "r"), 40, 8, "r", 0.35); });
        const enc = s => { const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; };
        const chunks = [], offs = []; let len = 0;
        const put = c => { const a = typeof c === "string" ? enc(c) : c; chunks.push(a); len += a.length; };
        const obj = (n, body, stream) => { offs[n] = len; put(n + " 0 obj\n" + body + "\n"); if (stream) { put("stream\n"); put(stream); put("\nendstream\n"); } put("endobj\n"); };
        const F = 3, IM = 5, PG = IM + images.length, info = PG + pages.length * 2;
        put("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n");
        obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
        obj(2, "<< /Type /Pages /Count " + pages.length + " /Kids [" + pages.map((p, i) => (PG + i * 2) + " 0 R").join(" ") + "] >>");
        obj(F, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
        obj(F + 1, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
        images.forEach((m, i) => obj(IM + i, "<< /Type /XObject /Subtype /Image /Width " + m.w + " /Height " + m.h + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + m.bytes.length + " >>", m.bytes));
        const res = "<< /Font << /F1 3 0 R /F2 4 0 R >> /XObject << " + images.map((m, i) => "/Im" + (i + 1) + " " + (IM + i) + " 0 R").join(" ") + " >> >>";
        pages.forEach((p, i) => { const s = p.join("\n"); obj(PG + i * 2, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + PW + " " + PH + "] /Resources " + res + " /Contents " + (PG + i * 2 + 1) + " 0 R >>"); obj(PG + i * 2 + 1, "<< /Length " + s.length + " >>", enc(s)); });
        const u16 = "feff" + [...String(title)].map(c => { let h = ""; for (let i = 0; i < c.length; i++) h += c.charCodeAt(i).toString(16).padStart(4, "0"); return h; }).join("");
        obj(info, "<< /Title <" + u16 + "> /Producer (CITES Timber ID) >>");
        const xref = len;
        put("xref\n0 " + (info + 1) + "\n0000000000 65535 f \n");
        for (let n = 1; n <= info; n++) put(String(offs[n]).padStart(10, "0") + " 00000 n \n");
        put("trailer\n<< /Size " + (info + 1) + " /Root 1 0 R /Info " + info + " 0 R >>\nstartxref\n" + xref + "\n%%EOF\n");
        const out = new Uint8Array(len); let p = 0; chunks.forEach(c => { out.set(c, p); p += c.length; });
        return { bytes: out, pages: pages.length, lost: lostBody };
      },
    };
  };
})();
