/* Inspection records: species, document checks, photos and notes, kept on this device, exported as a PDF. */
(function () {
  const { esc, chip, DOCS, loadTimber, names, listing, $ } = TID;
  const S = TIDstore, root = $("#rec");
  /* [key, label, type] */
  const GROUPS = [
    ["Inspection", [["ref", "Case or reference number"], ["when", "Date and time", "datetime-local"], ["place", "Place"], ["officer", "Officer"], ["agency", "Agency or unit"]]],
    ["Consignment as declared", [["declared", "Name on the documents"], ["hs", "HS code declared"], ["quantity", "Quantity and units"], ["origin", "Country of origin declared"], ["exporter", "Exporter"], ["importer", "Importer or consignee"], ["transport", "Container, vehicle and seal numbers", "area"]]],
  ];
  const PERMIT = [["permitNo", "Permit or certificate number"], ["permitFrom", "Issuing country"], ["permitIssued", "Date issued", "date"], ["permitExpires", "Date of expiry", "date"]];
  const CHECKS = [
    ["original", "Original document, or a copy clearly marked as a copy where a copy is allowed"],
    ["authority", "Issuing Management Authority is real: name, stamp, security stamp and control number"],
    ["date", "Issued within the last six months and not expired (import permits: up to twelve months)"],
    ["species", "Scientific name and Appendix match the goods and the customs declaration"],
    ["quantity", "Quantity and units match the load"],
    ["parties", "Country of origin, exporter and consignee match the transport documents"],
    ["codes", "Source and purpose codes are plausible for the goods"],
    ["form", "Product description matches a form the annotation covers"],
    ["unused", "Permit not already used or cancelled"],
    ["altered", "No unstamped alterations or erasures"],
    ["verified", "Electronic permit verified with the issuing country"],
    ["quota", "Any export quota for the species and year not exceeded"],
  ];
  const RESULT = ["Not checked", "OK", "Problem", "Not applicable"];
  const ACTIONS = ["", "Released", "Held pending verification", "Samples sent to a laboratory", "Referred for investigation", "Seized or detained"];
  const VERDICT = { Y: "CITES documents required", N: "Not controlled by CITES in this form", P: "Depends on the conditions" };

  let D, opts, rec = null, dirty = false, timer = 0, mem = new Map(), broken = false, urls = [], pdfUrl = null;
  const keep = {
    all: () => (broken ? Promise.resolve([...mem.values()]) : S.all()),
    get: id => (broken ? Promise.resolve(mem.get(id)) : S.get(id)),
    put: r => (broken ? Promise.resolve(mem.set(r.id, r)) : S.put(r)),
    del: id => (broken ? Promise.resolve(mem.delete(id)) : S.del(id)),
  };
  const pad = n => String(n).padStart(2, "0");
  const local = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());
  const nice = v => (v || "").replace("T", " ");
  const status = m => { const e = $("#saved"); if (e) e.textContent = m; };
  function save() {
    clearTimeout(timer); timer = 0;
    if (!rec || !dirty) return Promise.resolve();
    dirty = false; rec.updated = new Date().toISOString();
    return keep.put(rec).then(() => status(broken ? "Not saved: create the PDF before you leave this page." : "Saved on this device at " + local(new Date()).slice(11)))
      .catch(() => { dirty = true; status("Could not save. The device may be out of space. Create the PDF now."); });
  }
  function changed(now) {
    dirty = true; $("#pdfout") && ($("#pdfout").innerHTML = "");
    clearTimeout(timer); if (now) save(); else timer = setTimeout(save, 400);
  }
  addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });

  /* what the listing says for the suspected name and product form */
  function verdict(r) {
    const name = (r.suspect || "").trim(); if (!name) return null;
    const o = opts.get(name.toLowerCase()); if (!o) return { unknown: true, name };
    const l = listing(o.t, o.sp), out = { name: o.sp ? o.sp.name : o.t.scientific_name, t: o.t, app: l.app, codes: l.codes, extra: l.extra };
    const pi = D.products.findIndex(p => p.id === r.product);
    if (pi >= 0 && l.codes.length === 1) { const cv = D.coverage[l.codes[0]]; out.s = cv.cells[pi]; out.note = cv.note; out.product = D.products[pi]; }
    return out;
  }
  const annText = c => c.map(x => (x === "none" ? "No annotation" : x)).join(", ");
  function drawVerdict() {
    const v = verdict(rec), box = $("#rverdict");
    if (!v) { box.innerHTML = '<p class="small muted">Enter a species and a product form to see what the listing controls.</p>'; return; }
    if (v.unknown) { box.innerHTML = '<div class="alert grey">Not a listed timber name in this reference. Choose a name from the list, or <a href="index.html">look it up</a>. It is still recorded as typed.</div>'; return; }
    let h = "<p>" + chip(v.app) + ' <span class="chip ann">' + esc(annText(v.codes)) + '</span> <a href="index.html#t/' + v.t.id + '">Open profile</a></p>';
    if (v.s) h += '<div class="verdict ' + v.s + '"><div class="big">' + VERDICT[v.s] + "</div><p>" + esc(v.note.replace(/^No annotation: e/, "E")) + "</p>" + (v.extra ? "<p>" + v.extra + "</p>" : "") + (v.s !== "N" ? "<p><b>Ask for:</b> " + DOCS[v.app] + "</p>" : "") + "<p><b>Population covered:</b> " + esc(v.t.population_scope) + "</p></div>";
    else h += '<p class="small muted">' + (v.codes.length > 1 ? "This entry carries more than one annotation. Choose the exact species." : "Now choose the product form.") + "</p>";
    box.innerHTML = h;
  }

  function input(f) {
    const id = "f-" + f[0], v = esc(rec[f[0]] || "");
    return '<div><label class="flab" for="' + id + '">' + f[1] + "</label>" + (f[2] === "area" ? '<textarea class="inp" id="' + id + '" data-k="' + f[0] + '">' + v + "</textarea>"
      : '<input class="inp" id="' + id + '" data-k="' + f[0] + '" type="' + (f[2] || "text") + '" value="' + v + '" autocomplete="off">') + "</div>";
  }
  const options = (list, sel) => list.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return '<option value="' + esc(v) + '"' + (v === (sel || "") ? " selected" : "") + ">" + esc(l) + "</option>"; }).join("");
  const card = (title, body) => '<section class="card block"><h2 style="margin-bottom:12px">' + title + "</h2>" + body + "</section>";

  function drawPhotos() {
    urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
    $("#shots").innerHTML = rec.photos.map((p, i) => { const u = S.urlOf(p); urls.push(u); return '<figure><img src="' + u + '" alt="Photo ' + (i + 1) + '"><input class="inp" data-cap="' + i + '" placeholder="Caption: what and where" aria-label="Caption for photo ' + (i + 1) + '" value="' + esc(p.caption || "") + '"><button type="button" class="btn ghost sm" data-drop="' + i + '">Remove photo ' + (i + 1) + "</button></figure>"; }).join("");
  }

  function edit() {
    let h = '<div class="savebar noprint"><a class="btn ghost sm" href="#">&#8592; All records</a><span class="small muted" id="saved" role="status">Saved on this device</span></div><div id="warn"></div><form id="rform" autocomplete="off">';
    h += GROUPS.map(g => card(g[0], '<div class="frow">' + g[1].map(input).join("") + "</div>")).join("");
    h += card("Species and CITES status", '<div class="frow"><div><label class="flab" for="f-suspect">Species suspected or confirmed</label><input class="inp" id="f-suspect" data-k="suspect" list="rtx" value="' + esc(rec.suspect || "") + '" placeholder="Start typing a scientific or trade name"><datalist id="rtx">' +
      [...opts.values()].map(o => '<option value="' + esc(o.label) + '">').join("") + '</datalist></div><div><label class="flab" for="f-product">Product form</label><select class="inp" id="f-product" data-k="product">' +
      options([["", "Choose..."]].concat(D.products.map(p => [p.id, p.label + " (" + p.hs + ")"])), rec.product) + '</select></div></div><div id="rverdict" aria-live="polite"></div><div class="frow">' +
      input(["features", "What you saw (end-grain features, colour, smell, weight)", "area"]) + "</div>");
    h += card("Document checks", '<div class="frow">' + PERMIT.map(input).join("") + "</div>" + CHECKS.map(c => '<div class="checkrow"><label for="c-' + c[0] + '">' + c[1] + '</label><select class="inp" id="c-' + c[0] + '" data-c="' + c[0] + '">' + options(RESULT, rec.checks[c[0]] || RESULT[0]) + "</select></div>").join("") +
      '<div class="frow" style="margin-top:12px">' + input(["docnotes", "Remarks on the documents", "area"]) + "</div>");
    h += card("Photographs", '<p class="small muted">The record keeps a reduced copy. Keep your original photos as evidence: photos taken from this button may not be saved in your photo library.</p><div class="actions"><label class="btn sm filebtn">Take photo<input type="file" id="pcam" accept="image/*" capture="environment"></label><label class="btn ghost sm filebtn">Choose photos<input type="file" id="plib" accept="image/*" multiple></label></div><p class="small" id="pmsg" role="status"></p><div class="shots" id="shots"></div>');
    h += card("Samples and action", '<div class="frow">' + input(["samples", "Samples taken (sample and seal numbers)", "area"]) + '<div><label class="flab" for="f-action">Action taken</label><select class="inp" id="f-action" data-k="action">' + options(ACTIONS.map(a => [a, a || "Choose..."]), rec.action) + "</select></div></div>" +
      '<div class="frow">' + input(["notes", "Notes", "area"]) + "</div>");
    h += "</form>" + card("Export", '<p class="small">The PDF holds everything above, with the photos. Check it before you send it, and follow your agency\'s rules for case information.</p><div class="actions"><button type="button" class="btn" id="mkpdf">Create PDF</button></div><div id="pdfout" role="status"></div>') +
      '<p><button type="button" class="btn ghost sm" id="rdel">Delete this record</button></p>';
    root.innerHTML = h; drawVerdict(); drawPhotos(); if (broken) warn();
    const form = $("#rform");
    form.addEventListener("submit", e => e.preventDefault());
    form.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.tagName === "INPUT") e.preventDefault(); });
    const take = e => {
      const el = e.target;
      if (el.dataset.k) { rec[el.dataset.k] = el.value; if (el.dataset.k === "suspect" || el.dataset.k === "product") drawVerdict(); }
      else if (el.dataset.c) { rec.checks[el.dataset.c] = el.value; mark(el); }
      else if (el.dataset.cap !== undefined) rec.photos[+el.dataset.cap].caption = el.value;
      else return;
      changed(e.type === "change");
    };
    form.addEventListener("input", take); form.addEventListener("change", take);
    form.querySelectorAll("[data-c]").forEach(mark);
    const add = el => {
      const files = [...el.files]; el.value = ""; if (!files.length) return;
      const target = rec; let bad = 0;
      $("#pmsg").textContent = "Adding " + files.length + (files.length === 1 ? " photo..." : " photos...");
      files.reduce((q, f) => q.then(() => S.shrink(f).then(p => { target.photos.push(p); }).catch(() => { bad++; })), Promise.resolve()).then(() => {
        if (rec !== target) return keep.put(target);
        $("#pmsg").textContent = bad ? bad + (bad === 1 ? " file" : " files") + " could not be read as a photo." : "";
        drawPhotos(); changed(true);
      });
    };
    $("#pcam").onchange = e => add(e.target); $("#plib").onchange = e => add(e.target);
    $("#shots").addEventListener("click", e => { const b = e.target.closest("[data-drop]"); if (b && confirm(TID.t("Remove this photo from the record?"))) { rec.photos.splice(+b.dataset.drop, 1); drawPhotos(); changed(true); } });
    $("#rdel").onclick = () => { if (!confirm(TID.t("Delete this record and its photos from this device? This cannot be undone."))) return; const id = rec.id; clearTimeout(timer); rec = null; keep.del(id).then(() => (location.hash = "")); };
    $("#mkpdf").onclick = makePdf;
  }
  function mark(el) { el.className = "inp" + (el.value === "Problem" ? " bad" : el.value === "OK" ? " good" : ""); }

  /* text of a fragment of page code, translated piece by piece */
  const words = html => { const d = document.createElement("template"); d.innerHTML = html; const w = document.createTreeWalker(d.content, 4); let n, o = ""; while ((n = w.nextNode())) o += n.parentNode.nodeName === "I" ? n.data : TID.t(n.data); return o; };
  function buildPdf(r) {
    const raw = TIDpdf(), tr = TID.t;
    const doc = { title: s => raw.title(tr(s)), heading: (s, h) => raw.heading(tr(s), h), text: (s, o) => raw.text(tr(s), o), field: (a, b) => raw.field(tr(a), b), image: raw.image, finish: raw.finish }, when = nice(local(new Date()));
    doc.title("Timber inspection record");
    doc.text("Made with CITES Timber ID on " + when + (r.ref ? "  |  Reference: " + r.ref : ""), { grey: 0.3, size: 9 });
    const fields = list => list.forEach(f => doc.field(f[1], (f[2] === "datetime-local" ? nice(r[f[0]]) : r[f[0]]) || "-"));
    GROUPS.forEach(g => { doc.heading(g[0]); fields(g[1]); });
    doc.heading("Species and CITES status");
    const v = verdict(r), product = D.products.find(p => p.id === r.product);
    doc.field("Species recorded", r.suspect ? r.suspect : "-");
    doc.field("Product form", product ? tr(product.label) + " (" + tr(product.hs) + ")" : "-");
    if (v && v.unknown) doc.field("Listing", tr("Name not matched to a listed timber in this reference."));
    else if (v) {
      doc.field("Listed taxon", v.name); doc.field("Appendix", v.app); doc.field("Annotation", tr(annText(v.codes)));
      if (v.s) { doc.field("Screening result", tr(VERDICT[v.s])); doc.field("Annotation note", tr(v.note.replace(/^No annotation: e/, "E")) + (v.extra ? " " + words(v.extra) : "")); if (v.s !== "N") doc.field("Documents to ask for", words(DOCS[v.app])); }
      doc.field("Population covered", tr(v.t.population_scope));
      doc.field("Listing data", tr("Checked " + D.checked + ". Confirm on speciesplus.net."));
    }
    doc.field("What was seen", r.features || "-");
    doc.heading("Document checks"); fields(PERMIT);
    CHECKS.forEach(c => doc.field(r.checks[c[0]] || RESULT[0], tr(c[1])));
    doc.field("Remarks", r.docnotes || "-");
    doc.heading("Samples and action"); doc.field("Samples", r.samples || "-"); doc.field("Action taken", tr(r.action || "-")); doc.field("Notes", r.notes || "-");
    if (r.photos.length) {
      const first = r.photos[0]; doc.heading("Photographs (" + r.photos.length + ")", Math.min(499 * first.h / first.w, 292) + 80);
      r.photos.forEach((p, i) => doc.image(new Uint8Array(p.data), p.w, p.h, tr("Photo " + (i + 1)) + (p.caption ? ": " + p.caption : "") + "  (" + tr("added") + " " + nice(local(new Date(p.added))) + (p.name ? ", " + tr("file") + " " + p.name : "") + ")"));
    }
    doc.heading("Signature"); doc.text(" ", { after: 14 }); doc.text("Officer: ______________________________     Date: ______________");
    return doc.finish(tr("Timber inspection record") + " " + (r.ref || ""), tr("Screening record, not evidence of species. A hand lens usually reaches genus or group. Confirm with a laboratory and the live CITES listing before enforcement action."), tr("Page") + " # " + tr("of") + " #");
  }
  function makePdf() {
    save();
    const out = $("#pdfout");
    try {
      const p = buildPdf(rec);
      const name = "inspection-" + ((rec.ref || "").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || (rec.when || "").slice(0, 10) || "record") + ".pdf";
      const blob = new Blob([p.bytes], { type: "application/pdf" });
      if (pdfUrl) URL.revokeObjectURL(pdfUrl); pdfUrl = URL.createObjectURL(blob);
      let file = null; try { file = new File([blob], name, { type: "application/pdf" }); } catch (e) {}
      const share = !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
      const app = navigator.standalone === true;
      out.innerHTML = '<p><b>PDF ready:</b> ' + esc(name) + " (" + p.pages + (p.pages === 1 ? " page, " : " pages, ") + Math.max(1, Math.round(p.bytes.length / 1024)) + " KB)</p>" +
        (p.lost ? '<div class="alert">' + p.lost + " character" + (p.lost === 1 ? "" : "s") + ' could not be written in full in the PDF (for example other alphabets or some accents). They appear without the accent or as "?". Check the PDF.</div>' : "") +
        '<div class="actions">' + (share ? '<button type="button" class="btn" id="share">Save or share PDF</button>' : "") +
        (share && app ? "" : '<a class="btn' + (share ? " ghost" : "") + '" id="dl" href="' + pdfUrl + '" download="' + esc(name) + '">Download PDF</a>') + "</div>";
      if (share) $("#share").onclick = () => navigator.share({ files: [file], title: name }).catch(e => { if (e.name !== "AbortError") $("#pdfout").insertAdjacentHTML("beforeend", '<p class="small">Sharing did not work on this device.' + (app ? " Open the page in your browser to download the PDF." : " Use Download PDF.") + "</p>"); });
    } catch (e) { out.innerHTML = '<div class="alert red">The PDF could not be made. ' + esc(e.message) + "</div>"; }
  }

  function warn() { const w = $("#warn"); if (w) w.innerHTML = '<div class="alert red">This browser will not store records (private browsing?). Create the PDF before you leave this page.</div>'; }

  function fresh(taxon, species) {
    const t = taxon && D.byId[taxon];
    let suspect = "";
    if (t) suspect = species && opts.has(species.toLowerCase()) ? species : t.species.length === 1 ? t.species[0].name : t.scientific_name.split("(")[0].trim();
    return { id: "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), created: new Date().toISOString(), when: local(new Date()), suspect, checks: {}, photos: [] };
  }
  function start(r) { return keep.put(r).catch(() => { broken = true; return keep.put(r); }).then(() => { history.replaceState(null, "", "#r/" + r.id); rec = r; dirty = false; edit(); scrollTo(0, 0); }); }

  function list() {
    Promise.all([keep.all(), broken ? null : S.getPending()]).then(([rows, pending]) => {
      rows.sort((a, b) => (b.when || "").localeCompare(a.when || ""));
      let h = broken ? '<div id="warn"></div>' : "";
      if (pending) h += '<div class="alert blue" id="pend"><b>A photo from Photo compare is waiting.</b> Open a record below to add it, or start a new record. <button type="button" class="btn ghost sm" id="pdrop">Discard photo</button></div>';
      h += '<div class="actions"><button type="button" class="btn" id="rnew">New inspection record</button></div>';
      h += rows.length ? '<div class="reclist">' + rows.map(r => '<a href="#r/' + esc(r.id) + '"><b>' + esc(r.ref || "No reference number") + "</b>" + esc(r.suspect || r.declared || "No species yet") + '<br><span class="small muted">' + esc([nice(r.when), r.place, r.photos.length + (r.photos.length === 1 ? " photo" : " photos"), r.action].filter(Boolean).join(" | ")) + "</span></a>").join("") + "</div>" : '<p class="muted">No records yet.</p>';
      h += '<div class="alert">Records are stored only in this browser on this device. They are not encrypted by this app or backed up, and clearing browser data deletes them. Export a PDF to keep a copy.</div>';
      if (rows.length) h += '<p><button type="button" class="btn ghost sm" id="rall">Delete all records</button></p>';
      root.innerHTML = h; if (broken) warn();
      $("#rnew").onclick = () => { const r = fresh(); attach(r, pending).then(() => start(r)); };
      if (pending) $("#pdrop").onclick = () => S.clearPending().then(list);
      if (rows.length) $("#rall").onclick = () => { if (confirm(TID.t("Delete all " + rows.length + " records and their photos from this device? This cannot be undone."))) (broken ? Promise.resolve(mem.clear()) : S.clear()).then(list); };
    }).catch(() => { broken = true; list(); });
  }
  /* move the waiting photo from Photo compare into a record */
  function attach(r, pending) {
    if (!pending) return Promise.resolve();
    const { compared, ...photo } = pending, t = D.byId[compared];
    photo.caption = photo.caption || (t ? "Compared with reference for " + t.scientific_name.split("(")[0].trim() : "");
    r.photos.push(photo);
    return keep.put(r).then(() => S.clearPending()).catch(() => {});
  }

  function route() {
    const parts = location.hash.slice(1).split("/");
    save().then(() => {
      rec = null;
      if (parts[0] === "new") { let sp = ""; try { sp = decodeURIComponent(parts[2] || ""); } catch (e) {} const r = fresh(parts[1], sp); return (broken ? Promise.resolve(null) : S.getPending().catch(() => null)).then(p => attach(r, p)).then(() => start(r)); }
      if (parts[0] === "r" && parts[1]) return keep.get(parts[1]).then(r => {
        if (!r) return list();
        return (broken ? Promise.resolve(null) : S.getPending()).then(p => attach(r, p)).then(() => { rec = r; edit(); scrollTo(0, 0); });
      });
      list();
    }).catch(() => { broken = true; list(); });
  }

  loadTimber().then(d => {
    D = d; opts = names(D);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    const ready = window.indexedDB ? S.all() : Promise.reject();
    ready.catch(() => { broken = true; }).then(() => { addEventListener("hashchange", route); route(); });
  }).catch(() => (root.innerHTML = '<div class="alert red">The listing data could not be loaded. Connect to the internet once, then try again.</div>'));
})();
