/* Photo compare: the officer's own end-grain photo beside the reference photos. A visual aid, not identification. */
(function () {
  const { esc, chip, loadTimber, lensPhotos, BASE, $ } = TID;
  /* a pane with pinch, drag, wheel and button zoom, and rotation */
  function viewer(pane) {
    const stage = pane.querySelector(".stage"), img = stage.querySelector("img"), pts = new Map();
    let s = 1, x = 0, y = 0, r = 0;
    const apply = () => { const m = stage.clientWidth * s / 2; x = Math.max(-m, Math.min(m, x)); y = Math.max(-m, Math.min(m, y)); img.style.transform = "translate(" + x + "px," + y + "px) scale(" + s + ") rotate(" + r + "deg)"; };
    const zoom = (f, cx, cy) => { const n = Math.max(1, Math.min(12, s * f)), k = n / s; x = (cx || 0) - ((cx || 0) - x) * k; y = (cy || 0) - ((cy || 0) - y) * k; s = n; if (s === 1) x = y = 0; apply(); };
    const rel = e => { const b = stage.getBoundingClientRect(); return [e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2]; };
    const mid = () => { const [a, b] = [...pts.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])]; };
    stage.addEventListener("pointerdown", e => { if (img.hidden) return; try { stage.setPointerCapture(e.pointerId); } catch (err) {} pts.set(e.pointerId, rel(e)); });
    stage.addEventListener("pointermove", e => {
      const old = pts.get(e.pointerId); if (!old) return;
      if (pts.size === 2) { const a = mid(); pts.set(e.pointerId, rel(e)); const b = mid(); x += b[0] - a[0]; y += b[1] - a[1]; zoom(a[2] ? b[2] / a[2] : 1, b[0], b[1]); }
      else { const n = rel(e); x += n[0] - old[0]; y += n[1] - old[1]; pts.set(e.pointerId, n); apply(); }
    });
    ["pointerup", "pointercancel"].forEach(t => stage.addEventListener(t, e => pts.delete(e.pointerId)));
    stage.addEventListener("wheel", e => { if (img.hidden) return; e.preventDefault(); const p = rel(e); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, p[0], p[1]); }, { passive: false });
    pane.querySelector(".tools").addEventListener("click", e => {
      const a = (e.target.closest("button") || {}).dataset; if (!a || !a.act) return;
      if (a.act === "in") zoom(1.4); else if (a.act === "out") zoom(1 / 1.4); else if (a.act === "left") { r -= 15; apply(); } else if (a.act === "right") { r += 15; apply(); } else { s = 1; x = y = r = 0; apply(); }
    });
    return { img, reset() { s = 1; x = y = r = 0; apply(); } };
  }
  const mine = viewer($("#pmine")), ref = viewer($("#pref"));
  let photo = null, url = null;
  function pick(input) {
    const f = input.files && input.files[0]; input.value = ""; if (!f) return;
    $("#mymsg").textContent = "Opening photo...";
    TIDstore.shrink(f).then(p => {
      photo = p; if (url) URL.revokeObjectURL(url); url = TIDstore.urlOf(p);
      mine.img.src = url; mine.img.hidden = false; mine.reset(); $("#myempty").hidden = true; $("#keep").disabled = false; $("#mymsg").textContent = "";
    }).catch(e => ($("#mymsg").textContent = e.message));
  }
  $("#cam").onchange = e => pick(e.target); $("#lib").onchange = e => pick(e.target);

  loadTimber().then(D => {
    const sel = $("#ctax");
    const list = D.taxa.map((t, i) => ({ t, i })).sort((a, b) => a.t.scientific_name.localeCompare(b.t.scientific_name));
    sel.innerHTML = list.map(o => '<option value="' + o.t.id + '">' + esc(o.t.scientific_name.split("(")[0].trim() + " (" + o.t.common_names.slice(0, 2).join(", ") + ")") + "</option>").join("");
    let t, shots = [], n = 0;
    function show() {
      const p = shots[n];
      ref.img.src = BASE + (p ? "photos/" + p.file : t.schematic); ref.img.alt = p ? "Reference end grain of " + p.species : "Drawing of the end grain of " + t.scientific_name; ref.img.hidden = false; ref.reset();
      $("#rcount").textContent = p ? "Photo " + (n + 1) + " of " + shots.length : "Drawing";
      $("#rprev").disabled = $("#rnext").disabled = shots.length < 2;
      $("#rcap").innerHTML = p ? "<b class='sci'>" + esc(p.species) + "</b>" + (p.listed === false ? ' <span class="chip nl">Look-alike, not CITES-listed</span>' : "") + "<br>" + esc(p.optics || "") +
        '<br><span class="muted">' + esc(p.credit || p.source) + ', <a href="' + esc(p.licence_url || p.source_url) + '" target="_blank" rel="noopener">' + esc(p.licence) + "</a></span>"
        : "<b>This is a drawing, not a photograph.</b> No 10x photo that may legally be copied here has been found for this timber." + (t.photo_links.length ? ' <a href="' + esc(t.photo_links[0].url) + '" target="_blank" rel="noopener">See the published photo on DELTA</a> (needs a connection).' : "");
    }
    function choose(id) {
      t = D.byId[id] || list[0].t; sel.value = t.id; n = 0;
      shots = lensPhotos(t).sort((a, b) => (a.listed === false) - (b.listed === false));
      const e = t.endgrain;
      $("#cinfo").innerHTML = '<h2 class="sci">' + esc(t.scientific_name) + "</h2><p>" + chip(t.appendix) + "</p><p><b>What to look for:</b> " + esc(t.key_diagnostic) + "</p><ul class='tight'>" +
        [["Porosity", e.porosity], ["Pore size", e.pore_size], ["Pore contents", e.deposits], ["Parenchyma", (e.parenchyma || []).join(", ")], ["Rays", e.rays], ["Ripple marks", e.ripple_marks], ["Heartwood", t.heartwood]]
          .filter(r => r[1]).map(r => "<li><b>" + r[0] + ":</b> " + esc(r[1]) + "</li>").join("") + "</ul>" +
        (t.lookalikes.length ? "<p><b>Look-alikes to rule out:</b> " + esc(t.lookalikes.join(", ")) + "</p>" : "") +
        '<p class="actions"><a class="btn sm" href="index.html#t/' + t.id + '">Open full profile</a> <a class="btn ghost sm" href="record.html#new">Start inspection record</a></p>';
      show();
    }
    $("#rprev").onclick = () => { n = (n + shots.length - 1) % shots.length; show(); };
    $("#rnext").onclick = () => { n = (n + 1) % shots.length; show(); };
    sel.onchange = () => { history.replaceState(null, "", "#" + sel.value); choose(sel.value); };
    window.addEventListener("hashchange", () => choose(location.hash.slice(1)));
    choose(location.hash.slice(1));
  });
  const carry = href => TIDstore.setPending(Object.assign({}, photo, { compared: $("#ctax").value })).then(() => (location.href = href))
    .catch(() => ($("#mymsg").textContent = "This browser will not store the photo (private browsing?)."));
  $("#keep").onclick = () => { if (photo) carry("record.html"); };
  // "Start inspection record" takes the photo along too
  $("#cinfo").addEventListener("click", e => { const a = e.target.closest('a[href^="record.html"]'); if (a && photo) { e.preventDefault(); carry(a.getAttribute("href")); } });
})();
