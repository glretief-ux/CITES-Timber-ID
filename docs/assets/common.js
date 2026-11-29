/* Shared page chrome and helpers. No external dependencies. */
(function () {
  const BASE = document.currentScript.dataset.base || "";
  const page = document.body.dataset.page || "";
  const NAV = [
    ["lookup", "index.html", "Lookup"],
    ["map", "map.html", "Country map"],
    ["key", "key.html", "10x key"],
    ["delta", "delta.html", "DELTA keys"],
    ["check", "check.html", "Consignment check"],
    ["compare", "compare.html", "Photo compare"],
    ["record", "record.html", "Inspections"],
    ["field", "field.html", "Field procedure"],
    ["identify", "identify/index.html", "Photo ID (trial)"],
    ["about", "about.html", "Sources"],
  ];
  const mark = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="13" cy="13" r="10.5" fill="none" stroke="#fff" stroke-width="2.4"/><circle cx="13" cy="13" r="6.2" fill="none" stroke="#9fd0c6" stroke-width="1.6"/><circle cx="13" cy="13" r="2.4" fill="#9fd0c6"/><path d="M21 21l8 8" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg>';
  const top = document.createElement("div");
  top.innerHTML =
    '<a class="skip" href="#main">Skip to content</a>' +
    '<header class="top"><div class="wrap"><a class="mark" href="' + BASE + 'index.html">' + mark +
    '<span>CITES Timber ID<small>Field reference for enforcement officers</small></span></a><nav class="nav" aria-label="Sections">' +
    NAV.map(n => '<a href="' + BASE + n[1] + '"' + (n[0] === page ? ' aria-current="page"' : "") + ">" + n[2] + "</a>").join("") +
    "</nav></div></header>" +
    '<div class="status"><div class="wrap"><b>Screening aid, not evidence of species.</b> A hand lens usually reaches genus or group. ' +
    'Confirm with a laboratory and the live listing on <a href="https://speciesplus.net" target="_blank" rel="noopener">Species+</a> before enforcement action.</div></div>';
  document.body.prepend(...top.childNodes);
  /* bottom menu (phones): four main sections and "More" */
  const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>";
  const TABS = [
    ["lookup", "index.html", "Lookup", '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>'],
    ["key", "key.html", "Identify", '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.6"/>'],
    ["check", "check.html", "Documents", '<path d="M6 2.5h8.5L19 7v14.5H6z"/><path d="M9 14l2.2 2.2L15.5 12"/>'],
    ["map", "map.html", "Map", '<path d="M3 6l6-2.5 6 2.5 6-2.5v14.5L15 20.5 9 18l-6 2.5zM9 3.5V18M15 6v14.5"/>'],
  ];
  const cur = n => n === page ? ' aria-current="page"' : "";
  const sheet = document.createElement("div");
  sheet.className = "moresheet"; sheet.id = "moresheet";
  sheet.innerHTML = NAV.filter(n => !TABS.some(t => t[0] === n[0])).map(n => '<a href="' + BASE + n[1] + '"' + cur(n[0]) + ">" + n[2] + "</a>").join("");
  const bar = document.createElement("nav");
  bar.className = "tabbar"; bar.setAttribute("aria-label", "Main menu");
  bar.innerHTML = TABS.map(t => '<a href="' + BASE + t[1] + '"' + cur(t[0]) + ">" + svg(t[3]) + t[2] + "</a>").join("") +
    '<button type="button" id="morebtn" aria-expanded="false" aria-controls="moresheet">' + svg('<path d="M4 6.5h16M4 12h16M4 17.5h16"/>') + "More</button>";
  document.body.append(sheet, bar);
  const more = bar.querySelector("#morebtn");
  const openMore = on => { sheet.classList.toggle("on", on); more.setAttribute("aria-expanded", on); };
  more.onclick = () => openMore(!sheet.classList.contains("on"));
  document.addEventListener("click", e => { if (!bar.contains(e.target) && !sheet.contains(e.target)) openMore(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") openMore(false); });

  const foot = document.createElement("footer");
  foot.className = "foot";
  foot.innerHTML = '<div class="wrap"><span id="footver">CITES Timber ID</span> &nbsp;|&nbsp; <a href="' + BASE +
    'about.html">Sources, photo credits and licences</a> &nbsp;|&nbsp; <a href="https://github.com/glretief-ux/CITES-Timber-ID">Repository</a>' +
    " &nbsp;|&nbsp; Works offline after the first visit.</div>";
  document.body.append(foot);

  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fold = s => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\(.*?\)/g, " ")
    .replace(/\b(spp|sp|var|subsp|ssp|syn)\.?(?=\s|$)/g, " ").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const chip = a => '<span class="chip ' + a + '">Appendix ' + a + "</span>";
  const DOCS = {
    I: "Export permit (or re-export certificate) <b>and</b> an import permit issued first by the importing country. Trade for primarily commercial purposes is not allowed.",
    II: "Export permit from the exporting country, or a re-export certificate. CITES itself needs no import permit; many countries, including the EU, require one.",
    III: "From the country that listed it: export permit. From any other country: certificate of origin. Re-exports: re-export certificate.",
  };
  let timber;
  const loadTimber = () => timber || (timber = fetch(BASE + "data/timber.json").then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => {
    const f = document.getElementById("footver");
    if (f) f.textContent = "Listing data checked " + d.checked + " (Species+ export " + d.checklist.date + ")";
    d.byId = Object.fromEntries(d.taxa.map(t => [t.id, t]));
    return d;
  }));
  /* microscope sections are much more magnified than a 10x lens, so they never stand in for a lens photo */
  const isMicro = p => /microscope/i.test(p.optics || "");
  const lensPhotos = t => (t.photos || []).filter(p => !isMicro(p));
  const thumb = t => {
    const l = lensPhotos(t), p = l.find(x => x.listed !== false) || l[0];
    return p ? '<span class="lens ' + t.appendix + '"><img loading="lazy" alt="" src="' + BASE + "photos/" + p.thumb + '"></span>'
      : '<span class="lens draw ' + t.appendix + '"><img loading="lazy" alt="" src="' + BASE + t.schematic + '"></span>';
  };
  /* names an officer can pick, and the annotation rules that apply to a chosen one */
  function names(D) {
    const opts = new Map();
    const put = (label, t, sp) => { if (!opts.has(label.toLowerCase())) opts.set(label.toLowerCase(), { label, t, sp }); };
    D.taxa.forEach(t => t.species.forEach(s => put(s.name, t, s)));
    D.taxa.forEach(t => { put(t.scientific_name.split("(")[0].trim(), t); t.common_names.forEach(c => put(c + " (" + t.scientific_name.split("(")[0].trim() + ")", t)); });
    return opts;
  }
  function listing(t, sp) {
    let codes = sp ? [sp.ann] : t.ann_codes, extra = "";
    if (sp && sp.name === "Dalbergia cochinchinensis") { codes = ["#4"]; extra = "Annotation #15 sends <i>Dalbergia cochinchinensis</i> to annotation #4: all parts and derivatives. "; }
    if (t.id === "dalbergia-spp") extra += "<i>Dalbergia</i> originating in and exported from Mexico follows annotation #6 (logs, sawn wood, veneer, plywood only). ";
    return { codes, extra, app: sp ? sp.app : t.appendix };
  }
  window.TID = { BASE, esc, fold, chip, DOCS, loadTimber, thumb, isMicro, lensPhotos, names, listing, $: s => document.querySelector(s) };
  if ("serviceWorker" in navigator && window.isSecureContext) navigator.serviceWorker.register(BASE + "sw.js").catch(() => {});
  const app = document.createElement("script"); app.src = BASE + "assets/pwa.js"; document.body.append(app);
})();
