/* Shared page chrome and helpers. No external dependencies. */
(function () {
  const BASE = document.currentScript.dataset.base || "";
  const page = document.body.dataset.page || "";
  /* the first six are always visible on a wide screen; the rest sit under "More" */
  const NAV = [
    ["lookup", "index.html", "Lookup"],
    ["key", "key.html", "Identify"],
    ["check", "check.html", "Documents"],
    ["compare", "compare.html", "Compare"],
    ["map", "map.html", "Map"],
    ["record", "record.html", "Records"],
    ["field", "field.html", "Field procedure"],
    ["delta", "delta.html", "DELTA keys"],
    ["identify", "identify/index.html", "Photo ID (trial)"],
    ["course", "course/index.html", "Training course"],
    ["trainer", "trainer.html", "Lens trainer"],
    ["about", "about.html", "Sources"],
  ], MAIN = 6;
  const mark = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="13" cy="13" r="10.5" fill="none" stroke="#fff" stroke-width="2.4"/><circle cx="13" cy="13" r="6.2" fill="none" stroke="#9fd0c6" stroke-width="1.6"/><circle cx="13" cy="13" r="2.4" fill="#9fd0c6"/><path d="M21 21l8 8" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg>';
  const link = n => '<a href="' + BASE + n[1] + '"' + (n[0] === page ? ' aria-current="page"' : "") + ">" + n[2] + "</a>";
  const top = document.createElement("div");
  top.innerHTML =
    '<a class="skip" href="#main">Skip to content</a>' +
    '<header class="top"><div class="wrap"><a class="mark" href="' + BASE + 'index.html">' + mark +
    '<span>CITES Timber ID<small>Field reference for enforcement officers</small></span></a><nav class="nav" aria-label="Sections">' +
    NAV.slice(0, MAIN).map(link).join("") +
    '<div class="navmore"><button type="button" id="navmore" aria-expanded="false" aria-controls="navmenu"' + (NAV.slice(MAIN).some(n => n[0] === page) ? ' class="cur"' : "") + '>More<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div id="navmenu">' + NAV.slice(1, MAIN).map(n => link(n).replace("<a ", '<a class="fold" ')).join("") + NAV.slice(MAIN).map(link).join("") + "</div></div>" +
    "</nav>" +
    '<div class="tops"><label class="langsel" title="Language"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg><b id="langnow" translate="no"></b><select id="langsel" aria-label="Language" translate="no"><option value="en">English</option><option value="fr">Fran\u00e7ais</option><option value="es">Espa\u00f1ol</option></select></label>' +
    '<button type="button" id="night" aria-pressed="false" aria-label="Night mode" title="Night mode"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="moon" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/><g class="sun"><circle cx="12" cy="12" r="4.200"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300l1.800 1.800M16.900 16.900l1.800 1.800M5.300 18.700l1.800-1.800M16.900 7.100l1.800-1.800"/></g></svg></button></div>' +
    "</div></header>" +
    '<div class="status"><div class="wrap"><b>Screening aid, not evidence of species.</b> A hand lens usually reaches genus or group. ' +
    'Confirm with a laboratory and the live listing on <a href="https://speciesplus.net" target="_blank" rel="noopener">Species+</a> before enforcement action.</div></div>';
  document.body.prepend(...top.childNodes);
  const nm = document.querySelector("#navmore"), openNav = on => { nm.parentNode.classList.toggle("on", on); nm.setAttribute("aria-expanded", on); };
  nm.onclick = () => openNav(nm.getAttribute("aria-expanded") !== "true");
  document.addEventListener("click", e => { if (!nm.parentNode.contains(e.target)) openNav(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && nm.getAttribute("aria-expanded") === "true") { openNav(false); nm.focus(); } });
  /* night mode and language, kept on this device */
  const root = document.documentElement, keep = (k, v) => { try { localStorage.setItem("timberid-" + k, v); } catch (e) {} };
  const nightBtn = document.querySelector("#night"), tint = document.querySelector('meta[name="theme-color"]');
  const showNight = () => { const on = root.dataset.theme === "night"; nightBtn.setAttribute("aria-pressed", on); if (tint) tint.content = on ? "#050d0b" : "#0a322e"; };
  nightBtn.onclick = () => { if (root.dataset.theme === "night") delete root.dataset.theme; else root.dataset.theme = "night"; keep("theme", root.dataset.theme || "day"); showNight(); };
  showNight();
  const langSel = document.querySelector("#langsel"), langNow = document.querySelector("#langnow");
  const showLang = () => { langSel.value = I18N.lang; langNow.textContent = I18N.lang.toUpperCase(); requestAnimationFrame(fit); };
  langSel.onchange = async () => { if (!(await I18N.set(langSel.value))) showLang(); };
  /* sections that do not fit on the bar move into "More" */
  const barLinks = [...document.querySelectorAll(".nav>a")], folds = [...document.querySelectorAll("#navmenu .fold")], wrap = document.querySelector(".top .wrap");
  function fit() {
    if (innerWidth <= 640) return;
    barLinks.forEach(a => (a.hidden = false)); folds.forEach(a => (a.hidden = true)); wrap.parentNode.classList.remove("tight");
    if (wrap.scrollWidth > wrap.clientWidth) wrap.parentNode.classList.add("tight");
    for (let i = barLinks.length - 1; i >= 1 && wrap.scrollWidth > wrap.clientWidth; i--) { barLinks[i].hidden = true; folds[i - 1].hidden = false; }
  }
  addEventListener("resize", fit); addEventListener("timberid-lang", showLang); showLang();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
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
  window.TID = { BASE, fit, t: I18N.t, esc, fold, chip, DOCS, loadTimber, thumb, isMicro, lensPhotos, names, listing, $: s => document.querySelector(s) };
  if ("serviceWorker" in navigator && window.isSecureContext) navigator.serviceWorker.register(BASE + "sw.js").catch(() => {});
  const app = document.createElement("script"); app.src = BASE + "assets/pwa.js"; document.body.append(app);
})();
