/* Home page: an end-grain photograph with a lens the officer can drag across it. Decorative teaching aid, not a measurement. */
(function () {
  const { esc, chip, loadTimber, BASE } = TID, $ = s => document.querySelector(s);
  const bench = $("#bench"), grain = $("#grain"), img = $("#grainimg"), loupe = $("#loupe"), glass = $("#glass"), cap = $("#benchcap");
  if (!bench) return;
  const SHOW = ["Dalbergia stevensonii", "Pericopsis elata", "Swietenia mahagoni", "Caryocar costaricense", "Dalbergia nigra", "Quercus mongolica"];
  const ZOOM = 1.9;
  let list = [], at = 0, x = .44, y = .36;
  function place() {
    const w = grain.clientWidth, h = grain.clientHeight, r = glass.clientWidth / 2;
    if (!w || !img.naturalWidth) return;
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * s, ih = img.naturalHeight * s; // same crop as object-fit: cover
    const px = x * w, py = y * h, ox = px + (iw - w) / 2, oy = py + (ih - h) / 2;
    loupe.style.transform = "translate(" + px + "px," + py + "px)";
    glass.style.backgroundSize = iw * ZOOM + "px " + ih * ZOOM + "px";
    glass.style.backgroundPosition = (r - ox * ZOOM) + "px " + (r - oy * ZOOM) + "px";
    loupe.setAttribute("aria-valuenow", Math.round(x * 100));
  }
  const lim = v => Math.min(.94, Math.max(.06, v));
  const moveTo = (cx, cy) => { const b = grain.getBoundingClientRect(); x = lim((cx - b.left) / b.width); y = lim((cy - b.top) / b.height); place(); };
  function show(i) {
    at = (i + list.length) % list.length;
    const { t, p, s } = list[at], src = BASE + "photos/" + p.file;
    img.onload = () => { glass.style.backgroundImage = 'url("' + src + '")'; bench.classList.add("ready"); place(); };
    img.src = src; img.alt = "End grain of " + p.species;
    cap.innerHTML = '<span class="plate"><b class="sci">' + esc(p.species) + "</b><span translate=\"no\">" + esc((s && s.trade) || t.common_names[0]) + "</span> " + chip(s ? s.app : t.appendix) + "</span>" +
      '<span class="acts"><a class="btn ghost sm" href="#t/' + t.id + (s ? "/" + encodeURIComponent(s.name) : "") + '">Open profile</a><button type="button" class="btn ghost sm" id="nextgrain">Next timber</button></span>' +
      '<span class="credit"><span>Drag the lens. Photo:</span> <span translate="no">' + esc(p.source) + ", " + esc(p.licence) + "</span>. <span>Enlarged, not to 10x scale.</span></span>";
    $("#nextgrain").onclick = () => { show(at + 1); $("#nextgrain").focus({ preventScroll: true }); };
  }
  let drag = null;
  loupe.addEventListener("pointerdown", e => { const b = loupe.getBoundingClientRect(); drag = [e.clientX - b.left, e.clientY - b.top]; loupe.setPointerCapture(e.pointerId); loupe.classList.add("held"); e.preventDefault(); });
  loupe.addEventListener("pointermove", e => { if (drag) moveTo(e.clientX - drag[0], e.clientY - drag[1]); });
  ["pointerup", "pointercancel"].forEach(n => loupe.addEventListener(n, () => { drag = null; loupe.classList.remove("held"); }));
  grain.addEventListener("click", e => moveTo(e.clientX, e.clientY));
  loupe.addEventListener("keydown", e => {
    const d = { ArrowLeft: [-.04, 0], ArrowRight: [.04, 0], ArrowUp: [0, -.04], ArrowDown: [0, .04] }[e.key];
    if (!d) return; e.preventDefault(); x = lim(x + d[0]); y = lim(y + d[1]); place();
  });
  new ResizeObserver(place).observe(grain);
  loadTimber().then(D => {
    SHOW.forEach(n => { for (const t of D.taxa) { const p = TID.lensPhotos(t).find(q => q.species === n && q.listed !== false); if (p) { list.push({ t, p, s: t.species.find(q => q.name === n) }); break; } } });
    if (list.length) show(0); else bench.remove();
  }).catch(() => bench.remove());
})();
