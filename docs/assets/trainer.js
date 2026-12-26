/* Lens trainer: name the timber from a real end-grain photograph. Scores stay on this device. */
(function () {
  const { esc, chip, loadTimber, lensPhotos, thumb, BASE, $ } = TID, N = 10;
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const gen = s => (s.match(/[A-Z][a-z]{3,}/g) || []);
  const short = t => t.scientific_name.split("(")[0].trim();
  let D, POOL, qs = [], at = 0, marks = [], reg = "", lev = "easy";
  const best = v => { try { if (v === undefined) return JSON.parse(localStorage.getItem("timberid-trainer") || "{}"); localStorage.setItem("timberid-trainer", JSON.stringify(v)); } catch (e) {} return {}; };
  function showBest() { const b = best(), v = b[reg + "|" + lev]; $("#tbest").textContent = v ? "Your best score with these settings: " + v + " out of " + N : ""; }
  /* a photograph with arrows or letters on it, or of an unlisted look-alike, would give a wrong or easy question */
  const usable = t => lensPhotos(t).filter(p => p.listed !== false && !/arrow|BAP/i.test(p.optics || ""));
  function choices(t) {
    const own = new Set(t.species.map(s => s.name.split(" ")[0]).concat(gen(short(t)))), sisters = o => gen(short(o)).some(g => own.has(g));
    const alike = o => gen(t.lookalikes.join(" ")).some(g => o.species.some(s => s.name.split(" ")[0] === g)) || gen(o.lookalikes.join(" ")).some(g => own.has(g));
    const all = mix(D.taxa.filter(o => o !== t && !sisters(o)));              // one genus cannot be split with a lens, so never offer it twice
    const near = all.filter(alike), other = all.filter(o => !alike(o)), pick = lev === "hard" ? near.slice(0, 2) : [];
    for (const o of other) {
      if (pick.length === 3) break;
      if (pick.some(x => gen(short(x)).some(g => gen(short(o)).includes(g)))) continue;
      if (o.wood_type === "softwood" && (t.wood_type === "softwood" ? lev === "easy" : pick.some(x => x.wood_type === "softwood"))) continue;
      pick.push(o);
    }
    return mix([t].concat(pick));
  }
  function bar() {
    $("#tbar").innerHTML = qs.map((x, i) => '<i class="' + (marks[i] === true ? "ok" : marks[i] === false ? "no" : i === at ? "now" : "") + '"></i>').join("") + "<b>Question " + (at + 1) + " of " + qs.length + "</b>";
  }
  function ask() {
    const x = qs[at]; bar();
    $("#tlens").classList.remove("big"); $("#timg").src = BASE + "photos/" + x.p.file; $("#tcred").textContent = "Tap the photo to enlarge it."; $("#tfb").innerHTML = "";
    $("#tans").innerHTML = x.c.map((t, i) => '<button type="button" data-i="' + i + '"><b class="sci">' + esc(short(t)) + '</b><small translate="no">' + esc(t.common_names.slice(0, 2).join(", ")) + "</small></button>").join("");
    const nx = qs[at + 1]; if (nx) new Image().src = BASE + "photos/" + nx.p.file;
  }
  function answer(i) {
    const x = qs[at]; if (marks[at] !== undefined) return;
    const ok = x.c[i] === x.t; marks[at] = ok; bar();
    $("#tans").querySelectorAll("button").forEach((b, k) => { b.disabled = true; if (x.c[k] === x.t) b.className = "ok"; else if (k === i) b.className = "no"; });
    $("#tcred").innerHTML = "<span>Photo:</span> <span class=\"sci\">" + esc(x.p.species) + '</span>, <span translate="no">' + esc(x.p.source + ", " + x.p.licence) + "</span>. <span>" + esc(x.p.optics || "") + "</span>";
    $("#tfb").innerHTML = '<div class="alert' + (ok ? " blue" : " red") + '"><p><b>' + (ok ? "Correct." : "Not this one.") + '</b> <span class="sci">' + esc(short(x.t)) + "</span> " + chip(x.t.appendix) + "</p><p><b>What to look for.</b> " + esc(x.t.key_diagnostic) + '</p></div><div class="actions"><button type="button" class="btn go" id="tnext">' + (at + 1 < qs.length ? "Next question" : "See your score") + '</button><a class="btn ghost" href="index.html#t/' + x.t.id + '">Open profile</a></div>';
    $("#tnext").onclick = () => { at++; if (at < qs.length) { ask(); $("#tq").focus({ preventScroll: true }); $("#tplay").scrollIntoView({ block: "start" }); } else end(); };
    $("#tnext").focus({ preventScroll: true }); $("#tfb").scrollIntoView({ block: "nearest" });
  }
  function end() {
    const n = marks.filter(Boolean).length, b = best(), k = reg + "|" + lev, top = n > (b[k] || 0); if (top) { b[k] = n; best(b); }
    const miss = [...new Set(qs.filter((x, i) => !marks[i]).map(x => x.t))];
    $("#tplay").hidden = true; const e = $("#tend"); e.hidden = false;
    e.innerHTML = '<h2>Your score</h2><p class="tscore">' + n + " / " + qs.length + "</p>" + (top && n ? "<p>That is your best score with these settings.</p>" : "") +
      '<div class="actions"><button type="button" class="btn go" id="tagain">Another 10 questions</button><button type="button" class="btn ghost" id="tchange">Change settings</button></div>' +
      (miss.length ? '<div class="sect"><h3>Look at these again</h3><div class="tmiss">' + miss.map(t => '<a class="tcard" href="index.html#t/' + t.id + '">' + thumb(t) + '<span><b class="sci">' + esc(short(t)) + '</b><span class="cn clamp">' + esc(t.key_diagnostic) + "</span>" + chip(t.appendix) + "</span></a>").join("") + "</div></div>" : "");
    $("#tagain").onclick = start; $("#tchange").onclick = () => { e.hidden = true; $("#tset").hidden = false; showBest(); scrollTo(0, 0); };
    scrollTo(0, 0);
  }
  function start() {
    const from = POOL.filter(t => !reg || (t.regions || []).includes(reg)); let L = [];
    while (L.length < N) L = L.concat(mix(from)); // few timbers in a region: they come back with another photograph
    const used = new Set();
    qs = L.slice(0, N).map(t => { const ph = mix(usable(t)), p = ph.find(x => !used.has(x.file)) || ph[0]; used.add(p.file); return { t, p, c: choices(t) }; });
    at = 0; marks = []; $("#tset").hidden = true; $("#tend").hidden = true; $("#tplay").hidden = false; ask(); $("#tplay").scrollIntoView({ block: "start" });
  }
  $("#tans").onclick = e => { const b = e.target.closest("button"); if (b && !b.disabled) answer(+b.dataset.i); };
  $("#tlens").onclick = () => $("#tlens").classList.toggle("big");
  const form = $("#tset"), read = () => { reg = form.elements.reg.value; lev = form.elements.lev.value; showBest(); };
  form.addEventListener("change", read); form.addEventListener("submit", e => { e.preventDefault(); read(); if (D) start(); });
  loadTimber().then(d => { D = d; POOL = d.taxa.filter(t => usable(t).length); read(); }).catch(() => { form.innerHTML = '<div class="alert red">The data could not be loaded. Connect once, then try again.</div>'; });
})();
