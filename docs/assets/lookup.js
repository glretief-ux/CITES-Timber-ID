/* Lookup page: timber profiles + the full CITES plant and animal checklist. */
(function () {
  const { esc, fold, chip, DOCS, loadTimber, thumb, isMicro, lensPhotos, $, BASE } = TID;
  const out = $("#out"), q = $("#q"), sugg = $("#sugg");
  let DATA, INDEX = [], LISTED = new Set(), GENERA = new Map(), scope = "timber", active = -1, cur = [], LOOK = [];
  const spLink = n => "https://speciesplus.net/species#/taxon_concepts?taxonomy=cites_eu&taxon_concept_query=" + encodeURIComponent(n);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const PH = { timber: "Any name, e.g. kosso or bubinga", flora: "Any plant, e.g. Aloe ferox or orchid", fauna: "Any animal, e.g. Varanus or pangolin" };

  /* ---------------- favourites and recently viewed (kept on this device only) ---------------- */
  const store = {
    get(k) { try { const v = JSON.parse(localStorage.getItem("timberid-" + k)); return Array.isArray(v) ? v.filter(x => x && typeof x.h === "string" && x.h.charAt(0) === "#" && x.n) : []; } catch (e) { return []; } },
    set(k, v) { try { localStorage.setItem("timberid-" + k, JSON.stringify(v)); } catch (e) {} },
  };
  let viewed = null;
  function drawMine() {
    const fav = store.get("fav"), rec = store.get("recent").filter(r => !fav.some(x => x.h === r.h));
    const row = L => '<div class="row">' + L.map(x => '<a href="' + esc(x.h) + '"><span class="sci">' + esc(x.n) + "</span>" + chips(String(x.a)) + "</a>").join("") + "</div>";
    $("#mine").innerHTML = (fav.length ? "<h3>\u2605 Favourites</h3>" + row(fav) : "") + (rec.length ? '<h3>Recently viewed <button type="button" id="clearrec">Clear</button></h3>' + row(rec) : "");
    const c = $("#clearrec"); if (c) c.onclick = () => { store.set("recent", []); drawMine(); };
  }
  function seen(h, n, a) {
    viewed = { h, n, a };
    store.set("recent", [viewed].concat(store.get("recent").filter(x => x.h !== h)).slice(0, 8));
    drawMine();
  }
  const isFav = h => store.get("fav").some(x => x.h === h);
  const favButton = h => '<button type="button" class="btn ghost sm favb" data-h="' + esc(h) + '" aria-pressed="' + isFav(h) + '">' + (isFav(h) ? "\u2605 Saved" : "\u2606 Add to favourites") + "</button>";
  out.addEventListener("click", ev => {
    const b = ev.target.closest(".favb"); if (!b || !viewed) return;
    const on = !isFav(b.dataset.h), rest = store.get("fav").filter(x => x.h !== b.dataset.h);
    store.set("fav", on ? [viewed].concat(rest) : rest);
    b.setAttribute("aria-pressed", on); b.textContent = on ? "\u2605 Saved" : "\u2606 Add to favourites"; drawMine();
  });

  /* ---------------- timber index ---------------- */
  function expand(str) {
    const g = str.trim().split(/\s+/)[0], res = [];
    str.replace(/\(.*?\)/g, "").split(/,| and /).forEach(n => {
      n = n.trim(); if (!n) return;
      if (/^[A-Z]\.\s/.test(n)) n = g + " " + n.replace(/^[A-Z]\.\s*/, "");
      res.push(n);
    });
    return res;
  }
  function buildIndex() {
    const add = (label, ti, kind, extra) => { const key = fold(label); if (key) INDEX.push(Object.assign({ label, key, ti, kind }, extra)); };
    DATA.taxa.forEach((t, ti) => {
      expand(t.scientific_name).forEach(n => add(n, ti, "entry"));
      const syn = (t.scientific_name.match(/syn\.\s*([^)]+)/) || [])[1];
      if (syn) add(syn.trim(), ti, "syn", { acc: t.scientific_name.split("(")[0].trim() });
      t.species.forEach(s => { add(s.name, ti, "species", { sp: s.name }); LISTED.add(s.name.toLowerCase()); GENERA.set(s.name.split(" ")[0].toLowerCase(), ti); (s.trade || "").split(/,|\//).forEach(c => c.trim() && add(c.trim(), ti, "trade", { sp: s.name })); });
      t.synonyms.forEach(s => add(cap(s[0]), ti, "syn", { sp: cap(s[1]), acc: cap(s[1]) }));
      t.common_names.forEach(c => add(c, ti, "trade"));
      t.common.forEach(c => add(c[0], ti, "trade", { sp: c[2].replace(/ spp\.$/, ""), lang: c[1] }));
      (t.species_included || []).forEach(s => (s.trade || "").split(/,|\//).forEach(c => c.trim() && add(c.trim(), ti, "trade")));
    });
    DATA.taxa.forEach((t, ti) => t.lookalikes.forEach(l => {
      const m = l.match(/^([A-Z][a-z]+ [a-z-]+)/);
      if (m && !LISTED.has(m[1].toLowerCase())) {
        INDEX.push({ label: m[1], key: fold(m[1]), ti, kind: "look", full: l });
        const tr = (l.match(/\(([^)]+)\)/) || [])[1];
        if (tr) tr.split(/\/|,| - /).forEach(x => { x = x.trim(); if (x && x.length < 30 && !/not |listed|also|genus|asian|spruce/i.test(x)) INDEX.push({ label: x, key: fold(x), ti, kind: "look", full: l }); });
      }
    }));
    (DATA.other_woody || []).forEach(o => [o.name].concat(o.common).forEach(n => add(n, -1, "other", { sp: o.name, app: o.app })));
    const seen = new Set();
    INDEX = INDEX.filter(e => { const k = e.key + "|" + e.ti + "|" + e.kind; if (seen.has(k)) return false; seen.add(k); return true; });
  }
  function suggestTimber(v) {
    const n = fold(v); if (n.length < 2) return [];
    const res = [];
    for (const e of INDEX) {
      let s = 0;
      if (e.key === n) s = 100; else if (e.key.startsWith(n)) s = 80; else if (e.key.split(" ").some(w => w.startsWith(n))) s = 60; else if (n.length > 3 && e.key.includes(n)) s = 40;
      if (!s) continue;
      if (e.kind === "entry") s += 8; else if (e.kind === "species") s += 5; else if (e.kind === "look") s -= 3; else if (e.kind === "other") s -= 1;
      res.push({ e, s });
    }
    res.sort((a, b) => b.s - a.s || a.e.label.length - b.e.label.length);
    const o = [], seen = new Set();
    for (const r of res) { const k = r.e.label.toLowerCase() + (r.e.kind === "look" ? "L" : r.e.kind === "other" ? "O" + r.e.sp : r.e.ti); if (seen.has(k)) continue; seen.add(k); o.push(r); if (o.length >= 12) break; }
    return o;
  }
  const kindLabel = e => e.kind === "other" ? "Appendix " + e.app + ", no timber profile" + (e.label === e.sp ? "" : ", " + e.sp) : e.kind === "look" ? "look-alike, not listed" : e.kind === "syn" ? "old name of " + e.acc : e.kind === "trade" ? "trade name" + (e.sp ? ", " + e.sp : "") : "Appendix " + DATA.taxa[e.ti].appendix;

  /* ---------------- timber profile ---------------- */
  function deltaFor(t, name) { // CITESwoodID (DELTA) description page for one species of this entry
    const L = t.photo_links || []; if (!L.length) return null;
    const g = name.split(" ")[0];
    return L.find(l => expand(l.taxon).some(n => n.toLowerCase() === name.toLowerCase())) || L.find(l => new RegExp("^" + g + " spp", "i").test(l.taxon) || new RegExp("(^|, )" + g + " spp", "i").test(l.taxon)) || (L.length === 1 ? L[0] : null);
  }
  function deltaBlock(t, fsp) {
    const L = t.photo_links || [], hit = fsp && deltaFor(t, fsp.name);
    let h = '<div class="delta"><b>DELTA key (CITESwoodID)</b> ';
    if (hit) h += '<a class="btn sm" target="_blank" rel="noopener" href="' + esc(hit.url) + '">Open <span class="sci">' + esc(fsp.name) + "</span> on DELTA</a> ";
    else if (L.length === 1) h += '<a class="btn sm" target="_blank" rel="noopener" href="' + esc(L[0].url) + '">Open <span class="sci">' + esc(L[0].taxon) + "</span> on DELTA</a> ";
    if (L.length > 1) h += '<div class="pills" style="margin:8px 0 2px">' + L.map(l => '<a class="sci" target="_blank" rel="noopener" href="' + esc(l.url) + '">' + esc(l.taxon) + "</a>").join("") + "</div>";
    if (!L.length) h += '<span class="small">CITESwoodID has no description page for this timber. </span>';
    return h + '<a class="btn ghost sm" target="_blank" rel="noopener" href="' + DATA.delta.key + '">Interactive key</a> <a class="btn ghost sm" target="_blank" rel="noopener" href="' + DATA.delta.index + '">All DELTA descriptions</a>' +
      '<p class="tiny muted" style="margin:6px 0 0">Description, macroscopic images and identification key by the Th\u00fcnen Institute (Richter, Gembruch and Koch). Opens on delta-intkey.com.</p></div>';
  }
  function coverage(codes) {
    return codes.map(c => {
      const cv = DATA.coverage[c]; if (!cv) return "";
      return '<p class="small"><b>' + (c === "none" ? "No annotation" : "Annotation " + c) + ":</b> " + esc(cv.note) + '</p><div class="cov">' +
        DATA.products.map((p, i) => { const s = cv.cells[i]; return '<div class="' + s + '"><b>' + (s === "Y" ? "Controlled" : s === "N" ? "Not controlled" : "Depends") + "</b>" + esc(p.label) + '<br><span class="tiny muted">' + esc(p.hs) + "</span></div>"; }).join("") + "</div>";
    }).join("");
  }
  function gallery(t) {
    const lens = lensPhotos(t), micro = t.photos.filter(isMicro);
    cur = lens.concat(micro); // the order the enlarged view steps through
    const shot = (p, i) => '<button class="shot' + (p.listed === false ? " nl" : "") + '" data-i="' + i + '"><img loading="lazy" src="' + BASE + "photos/" + p.thumb + '" alt="End grain of ' + esc(p.species) + '">' +
      "<span><em>" + esc(p.species) + "</em>" + (p.listed === false ? '<br><b>Look-alike, not CITES-listed</b>' : "") + '<br><span class="muted">' + esc(p.optics || "") + "</span></span></button>";
    const sources = list => '<span translate="no">' + esc([...new Set(list.map(p => p.source + ", " + p.licence))].join("; ")) + "</span>";
    let h = "";
    if (!lens.some(p => p.listed !== false)) h += '<div class="alert grey">' + (t.photo_links.length ? '<a class="btn" style="float:right;margin:0 0 6px 10px" target="_blank" rel="noopener" href="' + esc(t.photo_links[0].url) + '">See the 10x end-grain photo on DELTA</a>' : "") +
      '<b>No 10x photo of this timber in the app yet.</b> None that may legally be copied here has been found. ' + (t.photo_links.length ? "The published 10x photograph is one tap away on DELTA (needs a connection). " : "") +
      'If you hold a verified reference specimen, <a href="field.html#photos">add your own photo</a>.</div>';
    if (lens.length) h += '<div class="gallery' + (lens.length < 4 ? " few" : "") + '">' + lens.map(shot).join("") + "</div>" +
      '<p class="tiny muted">Tap a photo to enlarge and zoom. Photos show the transverse (end-grain) surface. ' + sources(lens) + '. <a href="about.html#credits">Full credits</a></p>';
    if (micro.length) h += '<details class="more"><summary>Microscope sections (' + micro.length + "): far more magnified than a 10x lens</summary><div>" +
      '<p class="small">For specialists. Do not compare these with what you see through a hand lens.</p><div class="gallery">' + micro.map((p, i) => shot(p, lens.length + i)).join("") + "</div>" +
      '<p class="tiny muted">' + sources(micro) + '. <a href="about.html#credits">Full credits</a></p></div></details>';
    return h;
  }
  function drawing(t) {
    const fig = '<figure style="margin:0"><img src="' + BASE + t.schematic + '" alt="Schematic drawing of the end grain" style="width:100%;max-width:340px;border:1px solid var(--line);border-radius:6px"><figcaption class="tiny muted">Schematic drawing built from the features below. Not a photograph.</figcaption></figure>';
    return lensPhotos(t).some(p => p.listed !== false) ? '<div><details class="more"><summary>Show the schematic drawing</summary><div>' + fig + "</div></details></div>" : fig;
  }
  function profile(ti, focus, note) {
    const t = DATA.taxa[ti], e = t.endgrain;
    const fsp = focus && t.species.find(s => s.name.toLowerCase() === focus.toLowerCase());
    const rows = [["Wood type", t.wood_type], ["Porosity", e.porosity], ["Pore size", e.pore_size], ["Pore frequency", e.pore_density], ["Pore arrangement", e.grouping],
      ["Pore contents", e.deposits || "none noted"], ["Axial parenchyma", (e.parenchyma || []).join(", ") || "not visible"], ["Rays", e.rays], ["Ripple marks (side face)", e.ripple_marks], ["Resin canals", e.resin_canals]]
      .filter(r => r[1]);
    const sl = t.species, big = sl.length > 12;
    const langs = { E: "English", S: "Spanish", F: "French" };
    const byLang = {}; t.common.forEach(c => (byLang[c[1]] = byLang[c[1]] || new Set()).add(c[0]));
    const here = "#t/" + t.id + (fsp ? "/" + encodeURIComponent(fsp.name) : "");
    let h = '<article class="card" id="profile">';
    if (note) h += '<div class="alert blue">' + note + "</div>";
    h += '<div class="phead">' + thumb(t) + '<div style="flex:1;min-width:240px"><h2 class="sci">' + esc(t.scientific_name) + "</h2>" +
      '<div class="names">' + esc(t.common_names.join(", ")) + " &nbsp;|&nbsp; " + esc(t.family) + "</div>" +
      chip(t.appendix) + " " + t.ann_codes.map(c => '<span class="chip ann">' + (c === "none" ? "No annotation: all parts" : "Annotation " + c) + "</span>").join(" ") +
      ' <span class="chip ann">' + sl.length + " listed " + (sl.length === 1 ? "taxon" : "taxa") + "</span>" +
      '<div class="actions">' + favButton(here) + '<a class="btn sm" href="check.html#' + t.id + '">Check a consignment</a><a class="btn ghost sm" href="compare.html#' + t.id + '">Compare my photo</a><a class="btn ghost sm" href="record.html#new/' + t.id + (fsp ? "/" + encodeURIComponent(fsp.name) : "") + '">Start inspection record</a><button class="btn ghost sm" id="bprint">Print this sheet</button><button class="btn ghost sm" id="bcopy">Copy link</button>' +
      '<a class="btn ghost sm" target="_blank" rel="noopener" href="' + spLink((fsp || {}).name || t.scientific_name.split(/[,(]/)[0].replace("spp.", "").trim()) + '">Live listing on Species+</a></div></div></div>';
    if (fsp) h += '<div class="alert blue"><b class="sci">' + esc(fsp.name) + "</b> is covered by this entry: Appendix " + fsp.app + ", " + (fsp.ann === "none" ? "no annotation" : "annotation " + fsp.ann) +
      "." + (fsp.note ? " <span>" + esc(fsp.note.replace(/\.$/, "")) + "</span>." : "") + (fsp.dist ? " <span>Native to</span> <span>" + esc(fsp.dist.replace(/,/g, ", ")) + "</span>." : "") + "</div>";
    h += '<div class="alert' + (t.appendix === "I" ? " red" : "") + '"><b>Population covered:</b> ' + esc(t.population_scope) + "</div>";
    h += '<div class="sect"><h3>What is controlled</h3>' + coverage(t.ann_codes) + (t.ann_codes.length > 1 ? '<p class="small">Listing text: ' + esc(t.annotation) + "</p>" : "") + "</div>";
    h += '<div class="sect"><h3>Documents the consignment needs</h3><p>' + DOCS[t.appendix] + '</p><p class="small"><a href="check.html#documents">How to check a permit</a></p></div>';
    h += '<div class="sect"><h3>End grain under the lens</h3>' + gallery(t) + deltaBlock(t, fsp) +
      '<div class="grid2" style="margin-top:12px"><div><p><b>What to look for.</b> ' + esc(t.key_diagnostic) + "</p>" +
      (e.special && e.special.length ? '<ul class="tight">' + e.special.map(x => "<li>" + esc(x) + "</li>").join("") + "</ul>" : "") +
      "</div>" + drawing(t) + "</div></div>";
    h += '<div class="sect grid2"><div><h3 style="margin-bottom:8px">Features at 10x</h3><table class="kv">' + rows.map(r => "<tr><th>" + r[0] + "</th><td>" + esc(r[1]) + "</td></tr>").join("") + "</table></div>" +
      '<div><h3 style="margin-bottom:8px">In the hand</h3><table class="kv"><tr><th>Heartwood</th><td>' + esc(t.heartwood) + "</td></tr><tr><th>Sapwood</th><td>" + esc(t.sapwood) + "</td></tr><tr><th>Density</th><td>" + esc(t.density) +
      "</td></tr><tr><th>Smell</th><td>" + esc(t.odour) + "</td></tr><tr><th>Native range</th><td>" + esc(t.range) + "</td></tr><tr><th>Listed since</th><td>" + esc(t.listed_since) + "</td></tr></table></div></div>";
    const mine = lensPhotos(t).find(p => p.listed !== false);
    LOOK = t.lookalikes.map(x => {
      const m = x.match(/^([A-Z][a-z]+)(?: (spp\.?|[a-z-]+))?/), r = { text: x };
      if (!m) return r;
      const nm = m[2] && !/^spp/.test(m[2]) ? m[1] + " " + m[2] : "";
      if (nm) { const e = INDEX.find(i => (i.kind === "species" || i.kind === "entry") && i.key === fold(nm)); if (e) { r.ti = e.ti; r.sp = nm; } else { const own = lensPhotos(t).find(p => p.listed === false && p.species === nm); if (own) r.photo = own; r.name = nm; } }
      else if (GENERA.has(m[1].toLowerCase())) r.ti = GENERA.get(m[1].toLowerCase());
      if (r.ti !== undefined) { const o = DATA.taxa[r.ti]; r.photo = lensPhotos(o).find(p => p.species === r.sp) || lensPhotos(o).find(p => p.listed !== false); r.o = o; }
      return r;
    });
    h += '<div class="sect"><h3>Look-alikes to rule out</h3><ul class="look">' + LOOK.map((r, i) => {
      const img = r.photo ? '<span class="lens sm ' + (r.o ? r.o.appendix : "") + '"><img loading="lazy" alt="" src="' + BASE + "photos/" + r.photo.thumb + '"></span>' : r.o ? '<span class="lens sm draw ' + r.o.appendix + '"><img loading="lazy" alt="" src="' + BASE + r.o.schematic + '"></span>' : '<span class="lens sm none"></span>';
      const label = r.o ? '<a href="#t/' + r.o.id + (r.sp ? "/" + encodeURIComponent(r.sp) : "") + '">' + esc(r.text) + "</a> " + chip(r.o.appendix) + ((d => d ? ' <a class="small" target="_blank" rel="noopener" href="' + esc(d.url) + '">DELTA key</a>' : "")(r.sp ? deltaFor(r.o, r.sp) : (r.o.photo_links || [])[0]))
        : esc(r.text) + ' <span class="chip nl">Not CITES-listed</span>' + ((k => k ? ' <a class="small" target="_blank" rel="noopener" href="' + DATA.delta.lookalikes[k] + '">DELTA key</a>' : "")(Object.keys(DATA.delta.lookalikes).sort((x, y) => y.length - x.length).find(k => r.text.indexOf(k) === 0))) + (r.name ? ' <a class="small" target="_blank" rel="noopener" href="https://www.wood-database.com/?s=' + encodeURIComponent(r.name) + '">photos on The Wood Database</a>' : "");
      return "<li>" + img + "<span>" + label + (r.photo && mine ? ' <button class="btn ghost sm cmpb" data-i="' + i + '">Compare end grain</button>' : "") + "</span></li>";
    }).join("") + '</ul><div id="cmp"></div><p><b>Beyond the hand lens:</b> ' + esc(t.lab_methods) + "</p></div>";
    const srow = s => "<tr" + (fsp && s === fsp ? ' style="background:var(--a3b)"' : "") + '><td><a class="sci" href="#t/' + t.id + "/" + encodeURIComponent(s.name) + '">' + esc(s.name) + "</a></td><td>" + s.app + "</td><td>" + esc(s.ann === "none" ? "none" : s.ann) + "</td><td>" + esc(s.trade || "") + "</td><td>" + esc((s.dist || "").replace(/,/g, ", ")) + "</td><td>" + ((d => d ? '<a target="_blank" rel="noopener" href="' + esc(d.url) + '">DELTA</a>' : "")(deltaFor(t, s.name))) + "</td></tr>";
    const stable = '<div class="scroll"><table><thead><tr><th>Listed taxon</th><th>App.</th><th>Annot.</th><th>Trade name</th><th>Native distribution</th><th>Key</th></tr></thead><tbody id="sprows">' + sl.map(srow).join("") + "</tbody></table></div>";
    h += '<div class="sect"><h3>Every listed species under this entry (' + sl.length + ")</h3>" +
      (big ? '<details class="more"' + (fsp ? " open" : "") + "><summary>Show all " + sl.length + ' names with native distribution</summary><div><input id="spf" placeholder="Filter this list" style="font:inherit;padding:8px 10px;border:1px solid var(--line);border-radius:6px;width:100%;max-width:320px;margin-bottom:8px">' + stable + "</div></details>" : stable) +
      '<p class="tiny muted">From the Species+ export of ' + esc(DATA.checklist.date) + ". Genus-wide listings cover every species of the genus within the stated populations, including names not shown here.</p></div>";
    if (t.synonyms.length || t.common.length) {
      h += '<div class="sect"><h3>Other names used on documents</h3>';
      Object.keys(langs).forEach(L => { if (byLang[L]) h += '<p class="small" style="margin-bottom:4px"><b>' + langs[L] + ':</b></p><div class="pills">' + [...byLang[L]].slice(0, 60).map(x => "<span>" + esc(x) + "</span>").join("") + "</div>"; });
      if (t.synonyms.length) h += '<details class="more"><summary>' + t.synonyms.length + ' old scientific names (synonyms)</summary><div class="small">' + t.synonyms.map(s => '<span class="sci">' + esc(cap(s[0])) + "</span> = " + '<span class="sci">' + esc(cap(s[1])) + "</span>").join("; ") + "</div></details>";
      h += "</div>";
    }
    h += '<div class="sect noprint"><h3>Published reference photographs and sources</h3><ul class="tight">' +
      t.photo_links.map(p => '<li><a target="_blank" rel="noopener" href="' + esc(p.url) + '"><span class="sci">' + esc(p.taxon) + "</span>: DELTA description, " + esc(p.source) + "</a></li>").join("") +
      t.references.map(r => '<li><a target="_blank" rel="noopener" href="' + esc(r.url) + '">' + esc(r.title) + "</a></li>").join("") + "</ul></div></article>";
    out.innerHTML = h;
    seen(here, fsp ? fsp.name : t.scientific_name.split("(")[0].trim(), fsp ? fsp.app : t.appendix);
    document.title = t.scientific_name.split("(")[0].trim() + " | CITES Timber ID";
    $("#bprint").onclick = () => { out.querySelectorAll("details").forEach(d => d.open = true); print(); };
    $("#bcopy").onclick = ev => { navigator.clipboard && navigator.clipboard.writeText(location.href); ev.target.textContent = "Link copied"; };
    const f = $("#spf"); if (f) f.oninput = () => { const v = f.value.toLowerCase(); $("#sprows").innerHTML = sl.filter(s => (s.name + " " + s.dist + " " + s.trade).toLowerCase().includes(v)).map(srow).join(""); };
    out.querySelectorAll(".shot").forEach(b => b.onclick = () => openLB(+b.dataset.i));
    out.querySelectorAll(".cmpb").forEach(b => b.onclick = () => {
      const r = LOOK[+b.dataset.i], fig = (p, title, note) => '<figure><a href="' + BASE + "photos/" + p.file + '" target="_blank"><img src="' + BASE + "photos/" + p.file + '" alt="End grain of ' + esc(p.species) + '"></a><figcaption><b>' + title + '</b><br><span class="sci">' + esc(p.species) + "</span>" + note + '<br><span class="tiny muted"><span>' + esc(p.optics || "") + '</span>. <span translate="no">' + esc(p.source) + ", " + esc(p.licence) + "</span></span></figcaption></figure>";
      $("#cmp").innerHTML = '<div class="cmp">' + fig(mine, "This timber", "") + fig(r.photo, "Look-alike", r.o ? ", Appendix " + r.o.appendix : ", not CITES-listed") + '</div><p class="tiny muted">Tap a photo to open it full size. Magnification can differ between photos: compare the pattern of pores, pale tissue and rays, not their size.</p>';
      $("#cmp").scrollIntoView({ block: "nearest" });
    });
  }
  function openPlant(name) { setScope("flora"); q.value = name; history.replaceState(null, "", "#flora/" + encodeURIComponent(name)); lookupWL("flora", name); out.scrollIntoView({ block: "start" }); }
  function showTimber(e) {
    if (e.kind === "other") return openPlant(e.sp);
    if (e.kind === "look") {
      const tis = [...new Set(INDEX.filter(x => x.kind === "look" && x.key === e.key).map(x => x.ti))];
      out.innerHTML = '<article class="card"><h2><span class="sci">' + esc(e.label) + '</span> <span class="chip nl">Not found in the CITES timber listings</span></h2>' +
        '<div class="alert"><b>Known look-alike.</b> This name is often declared for, or confused with, the listed timbers below. If the wood in front of you does not match the declared name, treat it as possible mis-declaration and check the end grain.</div>' +
        '<div class="cards">' + tis.map(ti => card(DATA.taxa[ti])).join("") + '</div><p class="small muted" style="margin-top:12px">Listings change. Confirm on <a target="_blank" rel="noopener" href="' + spLink(e.label) + '">Species+</a>.</p></article>';
      history.replaceState(null, "", "#timber"); out.scrollIntoView({ block: "start" }); return;
    }
    const sp = e.sp || (e.kind === "species" ? e.label : "");
    history.replaceState(null, "", "#t/" + DATA.taxa[e.ti].id + (sp ? "/" + encodeURIComponent(sp) : ""));
    profile(e.ti, sp, e.kind === "syn" ? "<b class='sci'>" + esc(e.label) + "</b> is an old name. The accepted name is <b class='sci'>" + esc(e.acc) + "</b>." :
      e.kind === "trade" ? "<b>" + esc(e.label) + "</b> is a trade or common name used for this timber" + (e.sp ? " (<span class='sci'>" + esc(e.sp) + "</span>)" : "") + ". Trade names are not reliable: several woods share one name." : "");
    out.scrollIntoView({ block: "start" });
  }
  function lookupTimber(v) {
    const genus = (DATA.other_woody || []).find(o => fold(o.name.split(" ")[0]) === fold(v));
    if (genus) return openPlant(genus.name.split(" ")[0]);
    const s = suggestTimber(v);
    if (s.length && s[0].s >= 60) return showTimber(s[0].e);
    const g = fold(v).split(" ")[0];
    if (GENERA.has(g)) { const ti = GENERA.get(g); history.replaceState(null, "", "#t/" + DATA.taxa[ti].id); profile(ti, "", "<b class='sci'>" + esc(v) + "</b> is not a name in the Species+ export, but the genus is listed. Check the population limits below and confirm the name on Species+."); return out.scrollIntoView(); }
    out.innerHTML = '<article class="card"><h2>No timber listing found for "' + esc(v) + '"</h2><p>The name is not among the ' + DATA.counts.species + ' listed tree taxa, their old names or trade names in this reference. That does not prove the wood is unlisted: the name may be misspelt, local, or deliberately wrong.</p>' +
      '<div class="actions"><button class="btn" id="tryflora">Search all CITES plants</button><a class="btn ghost" target="_blank" rel="noopener" href="' + spLink(v) + '">Search Species+</a><a class="btn ghost" href="key.html">Identify from the end grain</a></div></article>';
    $("#tryflora").onclick = () => { setScope("flora"); q.value = v; lookupWL("flora", v); };
  }

  /* ---------------- browse grid ---------------- */
  const card = t => '<a class="tcard" href="#t/' + t.id + '">' + thumb(t) + '<span><b class="sci">' + esc(t.scientific_name.split("(")[0].replace(/, /g, ", ")) + '</b><span class="cn">' + esc(t.common_names.slice(0, 3).join(", ")) + "</span>" + chip(t.appendix) + ' <span class="chip ann">' + esc(t.ann_codes.join(" ").replace("none", "all parts")) + "</span></span></a>";
  let appSel = "";
  function appKeys() { // Appendix filter keys with the number of entries behind each
    const n = a => DATA.taxa.filter(t => !a || t.appendix === a).length;
    $("#fapp").innerHTML = [["", "All"], ["I", "Appendix I"], ["II", "Appendix II"], ["III", "Appendix III"]].map(x => '<button type="button" data-a="' + x[0] + '" aria-pressed="' + (x[0] === appSel) + '">' + x[1] + " <span>" + n(x[0]) + "</span></button>").join("");
    $("#fapp").onclick = e => { const b = e.target.closest("button"); if (!b) return; appSel = b.dataset.a; $("#fapp").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); grid(); };
  }
  function grid() {
    const a = appSel, r = $("#freg").value, w = $("#fwood").value, p = $("#fphoto").value;
    const list = DATA.taxa.filter(t => (!a || t.appendix === a) && (!r || (t.regions || []).includes(r)) && (!w || t.wood_type === w) && (!p || (p === "y") === (lensPhotos(t).length > 0)))
      .sort((x, y) => x.scientific_name.localeCompare(y.scientific_name));
    $("#cards").innerHTML = list.map(card).join("") || '<p class="muted">No entry matches these filters.</p>';
    $("#count").textContent = list.length + " of " + DATA.taxa.length + " entries";
  }

  function otherList() {
    const L = DATA.other_woody || []; if (!L.length) return;
    const groups = [...new Set(L.map(o => o.group))];
    $("#other").innerHTML = '<h2 style="margin:26px 0 6px">Other listed trees and woody plants</h2><p class="small muted" style="margin:0 0 10px"><b>' + L.length + "</b> listed taxa that are not normally traded as timber. They have no end-grain profile: tap a name for the listing, annotation and documents.</p>" +
      groups.map(g => { const r = L.filter(o => o.group === g); return '<details class="more"><summary>' + esc(g) + " (" + r.length + ')</summary><div class="scroll"><table><thead><tr><th>Taxon</th><th>App.</th><th>Annot.</th><th>Native distribution</th></tr></thead><tbody>' +
        r.map(o => '<tr><td><a class="sci" href="#flora/' + encodeURIComponent(o.name) + '">' + esc(o.name) + "</a>" + (o.common.length ? '<br><span class="tiny muted">' + esc(o.common.slice(0, 3).join(", ")) + "</span>" : "") + "</td><td>" + chips(o.app) + "</td><td>" + esc(o.ann) + "</td><td>" + esc(o.dist.replace(/,/g, ", ")) + "</td></tr>").join("") + "</tbody></table></div></details>"; }).join("") +
      '<p class="small">Large listed groups with some tree-like members: <a href="#flora/Cyatheaceae">tree ferns (Cyatheaceae)</a>, <a href="#flora/Dicksonia">Dicksonia</a>, <a href="#flora/Cibotium">Cibotium</a>, <a href="#flora/Cactaceae">cacti</a>, <a href="#flora/Cycadaceae">Cycas</a>, <a href="#flora/Zamiaceae">other cycads (Zamiaceae)</a>, <a href="#flora/Euphorbia">succulent Euphorbia</a>, <a href="#flora/Pachypodium">Pachypodium</a>.</p>';
  }

  /* ---------------- all CITES wood species, genus by genus (plants tab) ---------------- */
  function genera() {
    const M = new Map();
    const add = (name, row) => { const g = name.split(" ")[0]; let x = M.get(g); if (!x) M.set(g, x = { g, rows: [], ids: new Set(), fam: "", timber: false }); x.rows.push(row); return x; };
    DATA.taxa.forEach(t => t.species.forEach(s => { const x = add(s.name, Object.assign({ id: t.id }, s)); x.ids.add(t.id); x.timber = true; if (!x.fam) x.fam = t.family; }));
    (DATA.other_woody || []).forEach(o => { add(o.name, o).group = o.group; });
    return [...M.values()].sort((a, b) => a.g.localeCompare(b.g));
  }
  const uniq = L => [...new Set(L.filter(Boolean))];
  function scopeText(x) {
    const k = (DATA.genus_scope || {})[x.g];
    if (k === "family") return ["Whole family listing", "Covered through a family listing. Check the listing note for the genera included."];
    if (k !== "genus") return ["Named species only", "Only the species named here are listed through this entry. Other species of the genus are not covered by it."];
    const lim = uniq([...x.ids].map(id => DATA.byId[id].population_scope));
    const all = !lim.length || lim.every(l => l === "All populations");
    return [all ? "Whole genus" : "Whole genus, with limits", "Every species of the genus is covered, including newly described names that may not appear below." + (all ? "" : " <b>Limits:</b> " + lim.filter(l => l !== "All populations").map(l => "<span>" + esc(l) + "</span>").join(" | "))];
  }
  function genusBlock(x) {
    const apps = uniq(x.rows.flatMap(r => String(r.app).split("/"))).sort(), anns = uniq(x.rows.map(r => r.ann)), sc = scopeText(x);
    const rows = x.rows.slice().sort((a, b) => a.name.localeCompare(b.name)).map(r => '<tr data-n="' + esc(fold(r.name)) + '"><td><a class="sci" href="' + (r.id ? "#t/" + r.id + "/" : "#flora/") + encodeURIComponent(r.name) + '">' + esc(r.name) + "</a></td><td>" + chips(r.app) + "</td><td>" + esc(r.ann === "none" ? "all parts" : r.ann) + "</td><td>" + esc((r.dist || "").replace(/,/g, ", ")) + "</td></tr>").join("");
    return '<details class="more gen" data-g="' + esc(fold(x.g)) + '" data-s="' + ((DATA.genus_scope || {})[x.g] || "species") + '" data-a="' + apps.join(" ") + '"><summary><span class="sci">' + esc(x.g) + "</span> (" + x.rows.length + ") " + apps.map(chip).join(" ") + ' <span class="chip ann">' + sc[0] + "</span></summary><div>" +
      '<p class="small">' + sc[1] + " <b>Annotation:</b> " + esc(anns.map(a => a === "none" ? "none (all parts)" : a).join(", ")) + ".</p>" +
      (x.ids.size ? '<p class="small">Timber profile: ' + [...x.ids].map(id => '<a class="sci" href="#t/' + id + '">' + esc(DATA.byId[id].scientific_name.split("(")[0].trim()) + "</a>").join("; ") + "</p>" : '<p class="small muted">' + "<span>" + esc(x.group || "") + "</span>: <span>not normally traded as timber, no end-grain profile.</span></p>") +
      '<div class="scroll"><table><thead><tr><th>Species</th><th>App.</th><th>Annot.</th><th>Native distribution</th></tr></thead><tbody>' + rows + "</tbody></table></div></div></details>";
  }
  function woodList() {
    const G = genera(), n = L => L.reduce((s, x) => s + x.rows.length, 0), T = G.filter(x => x.timber), O = G.filter(x => !x.timber);
    return '<article class="card" id="wood"><h2>All CITES wood species, genus by genus</h2><p><b>' + n(T) + "</b> listed timber tree taxa in <b>" + T.length + "</b> genera, plus <b>" + n(O) + "</b> other listed trees and woody plants in <b>" + O.length + '</b> genera. Tap a genus to open every species.</p>' +
      '<div class="filters"><input id="gq" type="search" placeholder="Filter by genus or species" aria-label="Filter by genus or species"><select id="ga" aria-label="Appendix"><option value="">Any Appendix</option><option value="I">Appendix I</option><option value="II">Appendix II</option><option value="III">Appendix III</option></select><select id="gs" aria-label="Listing type"><option value="">Any listing type</option><option value="genus">Whole genus listings</option><option value="family">Family listings</option><option value="species">Named species only</option></select><span class="count" id="gc"></span></div>' +
      '<div id="glist"><h3>Timber genera</h3>' + T.map(genusBlock).join("") + "<h3>Other listed trees and woody plants</h3>" + O.map(genusBlock).join("") + "</div>" +
      '<p class="small muted">Names from the Species+ export of ' + esc(DATA.checklist.date) + ". Tree ferns, cycads, cacti and succulent plants are not counted as wood here: search them above. " + '<a href="data/listed_species.csv" download>Download the timber species list (CSV)</a></p></article>';
  }
  function wireWood() {
    const q2 = $("#gq"); if (!q2) return;
    const f = () => {
      const v = fold(q2.value), a = $("#ga").value, s = $("#gs").value; let g = 0, c = 0;
      out.querySelectorAll("details.gen").forEach(d => {
        const whole = !v || d.dataset.g.startsWith(v); let hit = 0;
        d.querySelectorAll("tr[data-n]").forEach(r => { const ok = whole || r.dataset.n.includes(v); r.hidden = !ok; if (ok) hit++; });
        const show = hit > 0 && (!a || d.dataset.a.split(" ").includes(a)) && (!s || d.dataset.s === s);
        d.hidden = !show; d.open = show && v.length > 2; if (show) { g++; c += hit; }
      });
      $("#gc").textContent = c + " taxa in " + g + (g === 1 ? " genus" : " genera");
    };
    q2.oninput = f; $("#ga").onchange = $("#gs").onchange = f; f();
  }

  /* ---------------- lightbox ---------------- */
  const lb = $("#lb"); let li = 0;
  function openLB(i) {
    li = (i + cur.length) % cur.length; const p = cur[li];
    lb.classList.add("on"); $("#lbstage").classList.remove("zoom");
    $("#lbimg").src = BASE + "photos/" + p.file; $("#lbimg").alt = "End grain of " + p.species;
    $("#lbcap").innerHTML = "<b class='sci'>" + esc(p.species) + "</b>" + (p.listed === false ? " (look-alike, not CITES-listed)" : "") + ". <span>" + esc(p.surface || "") + "</span>, <span>" + esc(p.optics || "") + "</span>.<br>" +
      esc(p.credit || p.source) + ". " + (p.licence_url ? '<a target="_blank" rel="noopener" href="' + p.licence_url + '">' + esc(p.licence) + "</a>" : esc(p.licence || "")) + ". <span>Resized from the original.</span> " + (li + 1) + " / " + cur.length;
  }
  $("#lbclose").onclick = () => lb.classList.remove("on");
  $("#lbprev").onclick = () => openLB(li - 1); $("#lbnext").onclick = () => openLB(li + 1);
  $("#lbzoom").onclick = $("#lbimg").onclick = () => $("#lbstage").classList.toggle("zoom");
  document.addEventListener("keydown", e => { if (!lb.classList.contains("on")) return; if (e.key === "Escape") lb.classList.remove("on"); if (e.key === "ArrowLeft") openLB(li - 1); if (e.key === "ArrowRight") openLB(li + 1); });

  /* ---------------- full checklist (plants, animals) ---------------- */
  const WL = { flora: {}, fauna: {} };
  function loadWL(kind) {
    const w = WL[kind]; if (w.p) return w.p;
    out.innerHTML = '<div class="card muted">Loading the full CITES ' + (kind === "flora" ? "plant" : "animal") + " checklist...</div>";
    return w.p = Promise.all([fetch(BASE + "checklist-" + kind + ".json").then(r => r.json()), fetch(BASE + "names-" + kind + ".json").then(r => r.json()).catch(() => ({ c: [], s: {} })), fetch(BASE + "wildlife.json").then(r => r.json()).catch(() => ({}))])
      .then(([d, n, g]) => {
        const S = d.S, m = () => new Map(), ix = { name: m(), genus: m(), fam: m(), ord: m(), cls: m() };
        const add = (mp, k, i) => { k = (k || "").toLowerCase(); if (!k) return; let a = mp.get(k); if (!a) mp.set(k, a = []); a.push(i); };
        d.T.forEach((t, i) => { const nm = t[0].toLowerCase(); add(ix.name, nm, i); add(ix.genus, nm.split(" ")[0], i); add(ix.fam, S[t[2]], i); add(ix.ord, S[t[3]], i); add(ix.cls, S[t[4]], i); });
        const cm = new Map(); n.c.forEach((e, i) => { const ks = new Set([fold(e[0])]); const mm = e[0].match(/^([^,]+),\s*(.+)$/); if (mm) ks.add(fold(mm[2] + " " + mm[1])); ks.forEach(k => { if (!k) return; let a = cm.get(k); if (!a) cm.set(k, a = []); a.push(i); }); });
        Object.assign(w, { d, n, ix, cm, ckeys: [...cm.keys()].sort(), groups: (g[kind] || []) });
        return w;
      }).catch(() => { w.p = null; out.innerHTML = '<div class="card">The checklist could not be loaded. Check the connection and try again.</div>'; throw 0; });
  }
  const tx = (w, i) => { const t = w.d.T[i], S = w.d.S; return { i, name: t[0], rank: ["species", "subspecies", "variety"][t[1]] || "species", fam: S[t[2]], ord: S[t[3]], cls: S[t[4]], app: t[5], party: S[t[6]], notes: t[8].map(x => w.d.N[x]), ann: t[9].map(x => w.d.A[x]), dist: w.d.D[t[10]] || "", grp: S[t[11]] }; };
  const chips = L => L.split("/").map(chip).join(" ");
  const fmt = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>Appendix $1:</b>").replace(/\n/g, "<br>");
  function suggestWL(kind, v) {
    const w = WL[kind]; if (!w.d) return [];
    const n = fold(v); if (n.length < 2) return [];
    const o = [], seen = new Set(), push = (label, small, go) => { if (seen.has(label) || o.length >= 12) return; seen.add(label); o.push({ label, small, go }); };
    for (const [mp, lab] of [[w.ix.cls, "class"], [w.ix.ord, "order"], [w.ix.fam, "family"], [w.ix.genus, "genus"]]) for (const k of mp.keys()) if (k.startsWith(n)) push(cap(k), lab + ", " + mp.get(k).length + " taxa", cap(k));
    const T = w.d.T; let lo = 0, hi = T.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (T[m][0].toLowerCase() < n) lo = m + 1; else hi = m; }
    for (let i = lo; i < T.length && T[i][0].toLowerCase().startsWith(n) && o.length < 9; i++) push(T[i][0], "Appendix " + T[i][5], T[i][0]);
    for (const k of w.ckeys) { if (o.length >= 12) break; if (k.startsWith(n) || (n.length > 3 && k.includes(" " + n))) { const c = w.n.c[w.cm.get(k)[0]]; push(c[0], "common name, " + c[2], c[0]); } }
    return o;
  }
  function taxonCard(kind, w, i, note) {
    const t = tx(w, i), iso = w.d.ISO || {};
    const g = w.groups.find(x => x.id === t.grp);
    const ti = kind === "flora" && DATA && GENERA.get(t.name.split(" ")[0].toLowerCase());
    const here = "#" + kind + "/" + encodeURIComponent(t.name);
    seen(here, t.name, t.app);
    let h = '<article class="card">' + (note ? '<div class="alert blue">' + note + "</div>" : "") + '<h2 class="sci">' + esc(t.name) + "</h2><p class='muted' style='margin:4px 0 10px'>" + esc([t.rank, t.fam, t.ord, t.cls].filter(Boolean).join(" | ")) + "</p>" + chips(t.app) +
      (t.party ? ' <span class="chip ann">Listed by ' + esc(t.party.split(",").map(c => iso[c] || c).join(", ")) + "</span>" : "") +
      '<div class="actions">' + favButton(here) + (ti !== undefined && ti !== false ? '<a class="btn sm" href="#t/' + DATA.taxa[ti].id + "/" + encodeURIComponent(t.name) + '">Open the timber profile</a>' : "") + '<a class="btn ghost sm" target="_blank" rel="noopener" href="' + spLink(t.name) + '">Live listing on Species+</a></div>';
    if (I18N.lang !== "en") h += '<p class="small muted" translate="no" style="margin-top:14px">' + (I18N.lang === "fr" ? "Les notes et conseils officiels ci-dessous sont affich\u00e9s en anglais, comme dans Species+." : "Las notas y consejos siguientes se muestran en ingl\u00e9s, como en Species+.") + "</p>";
    if (t.notes.length) h += '<div class="sect"><h3>Listing notes</h3>' + t.notes.map(x => "<p>" + fmt(x) + "</p>").join("") + "</div>";
    h += '<div class="sect"><h3>What is controlled</h3>' + (t.ann.length ? t.ann.map(x => "<p>" + fmt(x) + "</p>").join("") : "<p>No annotation: every specimen, part and derivative is controlled" + (kind === "fauna" ? ", alive or dead" : "") + ".</p>") + "</div>";
    h += '<div class="sect"><h3>Documents the consignment needs</h3>' + t.app.split("/").map(a => "<p><b>Appendix " + a + ":</b> " + DOCS[a] + "</p>").join("") + "</div>";
    if (t.dist) h += '<div class="sect"><h3>Native distribution</h3><p>' + esc(t.dist.replace(/,/g, ", ")) + "</p></div>";
    if (g) h += '<div class="sect"><h3>' + esc(g.name) + ": what to check</h3><p>" + esc(g.summary || "") + "</p>" + (g.products ? "<p><b>Traded as:</b> " + esc(g.products.join(", ")) + "</p>" : "") + (g.checks ? '<ul class="tight">' + g.checks.map(c => "<li>" + esc(c) + "</li>").join("") + "</ul>" : "") + "</div>";
    return h + "</article>";
  }
  function listCard(kind, w, title, idxs, note) {
    const apps = {}; idxs.forEach(i => { const a = w.d.T[i][5]; apps[a] = (apps[a] || 0) + 1; });
    const lim = 400, rows = idxs.slice(0, lim).map(i => { const t = tx(w, i); return '<tr><td><a href="#' + kind + "/" + encodeURIComponent(t.name) + '" class="sci">' + esc(t.name) + "</a></td><td>" + chips(t.app) + "</td><td>" + esc(t.fam) + "</td><td>" + esc(t.dist.split(",").slice(0, 6).join(", ")) + (t.dist.split(",").length > 6 ? " ..." : "") + "</td></tr>"; }).join("");
    return '<article class="card">' + (note || "") + "<h2>" + title + '</h2><p class="muted"><span>' + idxs.length.toLocaleString("en") + " listed taxa</span>: " + Object.keys(apps).sort().map(a => "<span>" + apps[a] + " in Appendix " + a + "</span>").join(", ") + '.</p><div class="scroll"><table><thead><tr><th>Taxon</th><th>Appendix</th><th>Family</th><th>Native distribution</th></tr></thead><tbody>' + rows + "</tbody></table></div>" +
      (idxs.length > lim ? '<p class="small muted">Showing the first ' + lim + ". Type more of the name to narrow the list.</p>" : "") + "</article>";
  }
  function lookupWL(kind, v) {
    loadWL(kind).then(w => {
      history.replaceState(null, "", "#" + kind + (v ? "/" + encodeURIComponent(v) : ""));
      const what = kind === "flora" ? "plant" : "animal";
      if (!v) { out.innerHTML = (kind === "flora" && DATA ? woodList() : "") + '<div class="card"><h2>All CITES-listed ' + what + "s</h2><p>" + w.d.count.toLocaleString("en") + " listed taxa from the Species+ export of " + esc(w.d.meta.date) + ". Search by scientific name, genus, family, order, old name, or a common name in English, Spanish or French.</p>" +
        '<div class="pills">' + w.groups.map(g => '<a href="#' + kind + "/" + encodeURIComponent(g.names[0] || g.name) + '">' + esc(g.name) + "</a>").join("") + "</div>" + (kind === "flora" ? '<p class="small" style="margin-top:12px">Timber has full profiles with end-grain photos: switch to <a href="#timber">Timber</a>.</p>' : "") + "</div>"; wireWood(); return; }
      const n = v.trim().toLowerCase(), f = fold(v), ix = w.ix; let h = "";
      const grp = w.groups.find(g => g.names.concat(g.common, [g.name]).some(x => fold(x) === f));
      const gcard = grp ? '<div class="alert blue"><b>' + esc(grp.name) + ".</b> " + esc(grp.summary || "") + (grp.checks ? '<ul class="tight">' + grp.checks.map(c => "<li>" + esc(c) + "</li>").join("") + "</ul>" : "") + "</div>" : "";
      if (ix.name.has(n)) h = taxonCard(kind, w, ix.name.get(n)[0]);
      else if (w.n.s[n] && ix.name.has(w.n.s[n])) h = taxonCard(kind, w, ix.name.get(w.n.s[n])[0], "<b class='sci'>" + esc(cap(n)) + "</b> is an old name. The accepted name is <b class='sci'>" + esc(cap(w.n.s[n])) + "</b>.");
      else if (ix.genus.has(n)) h = listCard(kind, w, 'Genus <span class="sci">' + esc(cap(n)) + "</span>", ix.genus.get(n), gcard);
      else if (ix.fam.has(n)) h = listCard(kind, w, "Family " + esc(cap(n)), ix.fam.get(n), gcard);
      else if (ix.ord.has(n)) h = listCard(kind, w, "Order " + esc(cap(n)), ix.ord.get(n), gcard);
      else if (ix.cls.has(n)) h = listCard(kind, w, "Class " + esc(cap(n)), ix.cls.get(n), gcard);
      else {
        let hits = w.cm.get(f) || []; if (!hits.length) for (const k of w.ckeys) { if (k.startsWith(f) || k.includes(" " + f)) hits = hits.concat(w.cm.get(k)); if (hits.length > 60) break; }
        const targets = [...new Set(hits.map(i => w.n.c[i][2].split(" / ")[0].replace(/\s+spp?\.?$/i, "").trim()))];
        let idxs = []; targets.forEach(tg => { const k = tg.toLowerCase(); idxs = idxs.concat(ix.name.get(k) || ix.genus.get(k) || ix.fam.get(k) || ix.ord.get(k) || []); });
        idxs = [...new Set(idxs)];
        if (idxs.length === 1) h = taxonCard(kind, w, idxs[0], "<b>" + esc(v) + "</b> is a common name for this taxon. Common names are not reliable: check the scientific name on the documents.");
        else if (idxs.length) h = listCard(kind, w, 'Taxa called "' + esc(v) + '"', idxs, gcard);
        else if (grp) { let gi = []; grp.names.forEach(x => { const k = x.toLowerCase(); gi = gi.concat(ix.genus.get(k) || ix.fam.get(k) || ix.ord.get(k) || ix.name.get(k) || []); }); h = gi.length ? listCard(kind, w, esc(grp.name), [...new Set(gi)], gcard) : '<article class="card">' + gcard + "</article>"; }
        else {
          const pre = []; for (const [k, a] of ix.name) { if (k.startsWith(n) || k.includes(" " + n)) pre.push(a[0]); if (pre.length > 400) break; }
          h = pre.length ? listCard(kind, w, 'Names containing "' + esc(v) + '"', pre) :
            '<article class="card"><h2>No CITES-listed ' + what + ' found for "' + esc(v) + '"</h2><p>Not in the Species+ export of ' + esc(w.d.meta.date) + " under that scientific name, old name or common name. Check the spelling, try the genus alone, or search the live database.</p>" +
            '<div class="actions"><a class="btn ghost" target="_blank" rel="noopener" href="' + spLink(v) + '">Search Species+</a></div></article>';
        }
      }
      out.innerHTML = h;
    }).catch(() => {});
  }

  /* ---------------- search box wiring ---------------- */
  function setScope(s) {
    scope = s; document.querySelectorAll(".scope button").forEach(b => b.setAttribute("aria-selected", b.dataset.scope === s));
    q.placeholder = PH[s]; $("#browse").style.display = s === "timber" ? "" : "none"; $("#keys").style.display = s === "timber" ? "" : "none"; $("#try").style.display = s === "timber" ? "" : "none";
    sugg.style.display = "none"; const hb = $("#heard"); if (hb) hb.innerHTML = "";
  }
  function showSugg() {
    const v = q.value; active = -1;
    const list = scope === "timber" ? suggestTimber(v).map(r => ({ label: r.e.label, small: kindLabel(r.e), e: r.e, it: r.e.kind !== "trade" })) : suggestWL(scope, v).map(r => Object.assign(r, { it: !/common|class|order|family/.test(r.small) }));
    if (!list.length) { sugg.style.display = "none"; return; }
    sugg.innerHTML = list.map((r, i) => '<div role="option" data-i="' + i + '"><span' + (r.it ? ' class="sci"' : "") + ">" + esc(r.label) + "</span><small>" + esc(r.small) + "</small></div>").join("");
    sugg.style.display = "block";
    sugg.querySelectorAll("div").forEach(d => d.onmousedown = ev => { ev.preventDefault(); pick(list[+d.dataset.i]); });
    sugg._list = list;
  }
  function pick(r) { sugg.style.display = "none"; q.value = r.label; if (scope === "timber") showTimber(r.e); else lookupWL(scope, r.go); }
  function go() { const v = q.value.trim(); sugg.style.display = "none"; if (!v) { if (scope !== "timber") lookupWL(scope, ""); return; } if (scope === "timber") lookupTimber(v); else lookupWL(scope, v); }
  q.addEventListener("input", showSugg);
  q.addEventListener("keydown", e => {
    const items = sugg.querySelectorAll("div");
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (!items.length) return; e.preventDefault(); active = (active + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length; items.forEach((d, i) => d.setAttribute("aria-selected", i === active)); items[active].scrollIntoView({ block: "nearest" }); }
    else if (e.key === "Enter") { e.preventDefault(); if (active >= 0 && sugg._list) pick(sugg._list[active]); else go(); }
    else if (e.key === "Escape") sugg.style.display = "none";
  });
  q.addEventListener("blur", () => setTimeout(() => sugg.style.display = "none", 150));
  $("#go").onclick = go;
  document.querySelectorAll(".scope button").forEach(b => b.onclick = () => { setScope(b.dataset.scope); q.value = ""; if (b.dataset.scope === "timber") { out.innerHTML = ""; history.replaceState(null, "", "#timber"); } else lookupWL(b.dataset.scope, ""); q.focus(); });
  document.querySelectorAll("#try button").forEach(b => b.onclick = () => { q.value = b.textContent; go(); });

  /* ---------------- voice search: spoken wood names are matched by sound, not spelling ---------------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, mic = $("#mic"), heardBox = $("#heard");
  const sound = s => fold(s).replace(/ph/g, "f").replace(/ch|ck|qu|q|c|x/g, "k").replace(/gh|g/g, "g").replace(/y/g, "i").replace(/w/g, "v").replace(/z/g, "s").replace(/h/g, "").replace(/ou|oo/g, "u").replace(/ee|ea|ie/g, "i").replace(/ae|oe/g, "e").replace(/(.)\1+/g, "$1").replace(/ /g, "");
  function far(a, b, max) { // edit distance, abandoned once it passes max
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const r = [i]; let m = i; for (let j = 1; j <= b.length; j++) { r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (r[j] < m) m = r[j]; } if (m > max) return max + 1; p = r; }
    return p[b.length];
  }
  let SOUNDS = {};
  function pool() {
    if (SOUNDS[scope]) return SOUNDS[scope];
    const seenK = new Set(), L = [], put = (label, small, r) => { const k = sound(label); if (k.length < 3 || seenK.has(k + label)) return; seenK.add(k + label); L.push({ k, label, small, r }); };
    if (scope === "timber") INDEX.forEach(e => put(e.label, kindLabel(e), { label: e.label, e }));
    else { const w = WL[scope]; if (!w.d) return L; w.ckeys.forEach(c => { const n = w.n.c[w.cm.get(c)[0]]; put(c, "common name, " + n[2], { label: n[0], go: n[0] }); }); w.ix.genus.forEach((a, g) => put(cap(g), "genus, " + a.length + " taxa", { label: cap(g), go: cap(g) })); w.d.T.forEach(t => put(t[0], "Appendix " + t[5], { label: t[0], go: t[0] })); }
    return SOUNDS[scope] = L;
  }
  function soundsLike(said) { // said: what the phone thinks it heard, best guess first
    const best = new Map();
    said.forEach((s, rank) => {
      const k = sound(s); if (k.length < 3) return;
      const max = Math.max(1, Math.floor(k.length * 0.42));
      pool().forEach(e => { let d = far(k, e.k, max); if (d > max && k.length > 5 && e.k.includes(k)) d = max; if (d > max) return; const sc = d / Math.max(k.length, e.k.length) + rank * 0.03 + (e.r.e && e.r.e.kind === "look" ? 0.04 : 0); const o = best.get(e.label); if (!o || o.sc > sc) best.set(e.label, { e, sc, d }); });
    });
    return [...best.values()].sort((a, b) => a.sc - b.sc || a.e.label.length - b.e.label.length);
  }
  function heard(said) {
    const hits = soundsLike(said), top = hits[0];
    if (top && top.d === 0 && top.sc < 0.05) { heardBox.innerHTML = ""; pick(top.e.r); return; }
    q.value = said[0] || "";
    heardBox.innerHTML = '<p><span>I heard</span> <b translate="no">' + esc(said[0] || "") + "</b>. <span>" + (hits.length ? "Which name did you mean?" : "No listed name sounds like that. Try again, or type the name.") + "</span></p>" +
      (hits.length ? '<div class="pick">' + hits.slice(0, 6).map((x, i) => '<button type="button" class="btn ghost" data-i="' + i + '"><span translate="no">' + esc(cap(x.e.label)) + "</span><small>" + esc(x.e.small) + "</small></button>").join("") + "</div>" : "");
    heardBox.onclick = ev => { const b = ev.target.closest("[data-i]"); if (b) { heardBox.innerHTML = ""; pick(hits[+b.dataset.i].e.r); } };
  }
  const say = m => { heardBox.innerHTML = "<p>" + m + "</p>"; };
  if (SR) {
    mic.hidden = false; let rec = null;
    const TYPE = "You can also tap the search box and use the microphone key on the keyboard.";
    mic.onclick = () => {
      if (rec) { try { rec.stop(); } catch (e) {} return; }
      try { rec = new SR(); } catch (e) { rec = null; say("Voice search does not work here. " + TYPE); return; }
      let got = false, bad = false;
      rec.lang = I18N.voice; rec.interimResults = false; rec.continuous = false; rec.maxAlternatives = 5;
      rec.onstart = () => { mic.classList.add("on"); mic.setAttribute("aria-label", "Stop listening"); say("Listening. Say one wood name."); };
      rec.onresult = ev => { got = true; const r = ev.results[ev.results.length - 1]; heard([...r].map(a => a.transcript.trim()).filter(Boolean)); };
      rec.onerror = ev => { if (ev.error === "aborted" || got) return; bad = true; say(ev.error === "no-speech" ? "I did not hear anything. Tap the microphone and try again." : ev.error === "network" ? "Voice search needs a connection on this device. Type the name instead." : /not-allowed/.test(ev.error) ? "The microphone is blocked here. Allow it for this app in the device settings. " + TYPE : "Voice search does not work here. " + TYPE); };
      rec.onend = () => { rec = null; mic.classList.remove("on"); mic.setAttribute("aria-label", "Speak the name"); if (!got && !bad) say("I did not hear anything. Tap the microphone and try again."); };
      try { rec.start(); } catch (e) { rec = null; say("Voice search does not work here. " + TYPE); }
    };
  }
  q.addEventListener("input", () => { heardBox.innerHTML = ""; });
  window.TIDheard = heard;

  function route() {
    const h = decodeURIComponent(location.hash.slice(1)), p = h.split("/");
    if (p[0] === "t" && DATA.byId[p[1]]) { setScope("timber"); profile(DATA.taxa.indexOf(DATA.byId[p[1]]), p.slice(2).join("/")); out.scrollIntoView({ block: "start" }); }
    else if (p[0] === "flora" || p[0] === "fauna") { setScope(p[0]); const v = p.slice(1).join("/"); q.value = v; lookupWL(p[0], v); }
    else { setScope("timber"); if (h === "name" || h === "timber" || !h) out.innerHTML = ""; }
  }
  loadTimber().then(d => {
    DATA = d; buildIndex();
    $("#stat").innerHTML = "<b>" + d.counts.species + "</b> listed tree taxa in <b>" + d.counts.entries + "</b> identification entries, <b>" + d.counts.photos + "</b> end-grain photographs, plus <a href=\"#timber\" id=\"toother\">" + (d.other_woody || []).length + " other listed trees and woody plants</a> with no timber profile. " + esc(d.listing_basis);
    const jump = $("#toother"); if (jump) jump.onclick = ev => { ev.preventDefault(); $("#other").scrollIntoView(); };
    ["freg", "fwood", "fphoto"].forEach(id => $("#" + id).onchange = grid); appKeys(); grid(); otherList(); drawMine(); route();
    window.addEventListener("hashchange", route);
  }).catch(() => { out.innerHTML = '<div class="card">The data could not be loaded. Open this page through GitHub Pages or a local web server, not as a file.</div>'; });
})();
