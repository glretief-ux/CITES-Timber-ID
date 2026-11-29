/* App features: install help, offline library download, back button in the installed app. */
(function () {
  const BASE = (window.TID && TID.BASE) || "";
  const nav = document.querySelector(".nav");
  if (!nav || !("serviceWorker" in navigator) || !window.caches) return;
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const LIB = "timberid-library";
  let prompt = null;

  const css = document.createElement("style");
  css.textContent = ".nav button{font:600 15px/1 var(--head);padding:10px 12px;border-radius:4px;border:1px solid #9fd0c6;background:transparent;color:#fff;cursor:pointer;white-space:nowrap}" +
    ".appback{font:600 22px/1 var(--head);background:rgba(255,255,255,.12);color:#fff;border:0;border-radius:4px;min-width:44px;height:40px;cursor:pointer}" +
    "#appdlg{border:0;border-radius:10px;padding:0;width:min(520px,calc(100vw - 24px));color:var(--ink);box-shadow:0 16px 50px rgba(0,0,0,.35)}" +
    "#appdlg [hidden]{display:none}#appdlg::backdrop{background:rgba(8,14,18,.6)}#appdlg>div{padding:18px}#appdlg h2{margin:0 0 8px}#appdlg h3{margin:16px 0 4px}" +
    "#appdlg progress{width:100%;height:12px;margin-top:10px}@media print{#appdlg{display:none}}";
  // iPadOS fades the top of an installed web app under the status bar: keep the header clear of it.
  if (standalone && ios) css.textContent += "@media screen{.top{padding-top:28px}}";
  document.head.append(css);

  if (standalone) {
    const back = document.createElement("button");
    back.className = "appback"; back.type = "button"; back.textContent = "‹"; back.setAttribute("aria-label", "Back");
    back.onclick = () => history.length > 1 ? history.back() : location.assign(BASE + "index.html");
    document.querySelector(".top .wrap").prepend(back);
    addEventListener("hashchange", () => scrollTo(0, 0));
  }

  const btn = document.createElement("button");
  btn.type = "button"; btn.id = "appbtn"; btn.textContent = standalone ? "Offline copy" : "Get the app";
  nav.prepend(btn);
  const sheet = document.querySelector("#moresheet");
  if (sheet) {
    const m = document.createElement("button"); m.type = "button"; m.textContent = standalone ? "Offline copy" : "Get the app";
    m.onclick = () => { sheet.classList.remove("on"); document.querySelector("#morebtn").setAttribute("aria-expanded", "false"); btn.click(); };
    sheet.prepend(m);
  }

  const how = ios
    ? "<p>In Safari, tap <b>Share</b> (the square with an arrow), then <b>Add to Home Screen</b>, then <b>Add</b>. Open <b>Timber ID</b> from the new icon and save the offline copy there.</p>"
    : "<p>In Edge or Chrome, use the install icon in the address bar, or the browser menu, then <b>Install</b> (on Android: <b>Add to Home screen</b>).</p>";
  const dlg = document.createElement("dialog");
  dlg.id = "appdlg"; dlg.setAttribute("aria-label", "App and offline use");
  dlg.innerHTML = "<div><h2>CITES Timber ID app</h2>" +
    (standalone ? "" : '<h3>Install it</h3><button class="btn" id="appinstall" type="button" hidden>Install now</button><div id="apphow">' + how + "</div>") +
    "<h3>Use it without a connection</h3><p class=\"small\">Saves every profile photo, drawing and the full plant and animal checklists on this device (about <span id=\"appsize\">80</span> MB). Use Wi-Fi. " +
    "Links to Species+ and DELTA, and the Photo ID trial, still need a connection unless already opened.</p>" +
    '<button class="btn" id="appsave" type="button">Save offline copy</button> <button class="btn ghost" id="appdel" type="button">Remove it</button>' +
    '<progress id="appbar" max="1" value="0" hidden></progress><p class="small" id="appmsg" role="status"></p>' +
    '<div class="actions"><button class="btn ghost sm" id="appclose" type="button">Close</button></div></div>';
  document.body.append(dlg);
  const $ = s => dlg.querySelector(s), msg = t => { $("#appmsg").textContent = t; };

  async function wanted() {
    const D = await fetch(BASE + "data/timber.json").then(r => { if (!r.ok) throw new Error(); return r.json(); });
    const set = new Set(["checklist-flora.json", "checklist-fauna.json", "names-flora.json", "names-fauna.json", "wildlife.json"]);
    D.taxa.forEach(t => {
      if (t.schematic) set.add(t.schematic);
      (t.photos || []).forEach(p => { if (p.file) set.add("photos/" + p.file); if (p.thumb) set.add("photos/" + p.thumb); });
    });
    return [...set].map(u => new URL(BASE + u, location.href).href);
  }
  async function state() {
    try {
      const all = await wanted(), c = await caches.open(LIB), have = new Set((await c.keys()).map(r => r.url));
      const n = all.filter(u => have.has(u)).length;
      msg(n === all.length ? "Offline copy complete: " + n + " files saved." : n ? n + " of " + all.length + " files saved." : "Not saved yet.");
      $("#appsave").textContent = n === all.length ? "Check for new files" : n ? "Finish offline copy" : "Save offline copy";
    } catch (e) { msg("Connect once to prepare the offline copy."); }
  }
  let busy = false;
  async function save() {
    if (busy) return;
    busy = true; $("#appsave").disabled = $("#appdel").disabled = true;
    const bar = $("#appbar"); bar.hidden = false; bar.value = 0;
    try {
      navigator.storage && navigator.storage.persist && navigator.storage.persist();
      await navigator.serviceWorker.ready;
      const all = await wanted(), c = await caches.open(LIB);
      let done = 0, failed = 0, i = 0;
      const one = async () => {
        while (i < all.length) {
          const u = all[i++];
          try {
            // data files are refreshed every time; photos and drawings are kept once saved
            if (/\.json$/.test(u) || !(await c.match(u))) {
              const r = await fetch(u, { cache: "no-cache" });
              if (r.status !== 200) throw new Error();
              await c.put(u, r);
            }
          } catch (e) { failed++; }
          bar.value = ++done / all.length; msg("Saving " + done + " of " + all.length + "...");
        }
      };
      await Promise.all([one(), one(), one(), one()]);
      msg(failed ? failed + " files could not be saved. Check the connection and free space, then try again." : "Done. " + all.length + " files saved: the app now works without a connection.");
      $("#appsave").textContent = failed ? "Finish offline copy" : "Check for new files";
    } catch (e) { msg("Could not save. Check the connection and try again."); }
    busy = false; $("#appsave").disabled = $("#appdel").disabled = false; bar.hidden = true;
  }
  btn.onclick = () => { dlg.showModal(); if (!busy) state(); };
  $("#appclose").onclick = () => dlg.close();
  $("#appsave").onclick = save;
  $("#appdel").onclick = async () => { await caches.delete(LIB); await state(); };
  addEventListener("beforeinstallprompt", e => {
    e.preventDefault(); prompt = e;
    const b = $("#appinstall"); if (!b) return;
    b.hidden = false; $("#apphow").hidden = true;
    b.onclick = async () => { prompt.prompt(); await prompt.userChoice; prompt = null; b.hidden = true; $("#apphow").hidden = false; };
  });
  addEventListener("appinstalled", () => { if (!standalone) { btn.textContent = "Offline copy"; if (sheet) sheet.firstChild.textContent = "Offline copy"; dlg.close(); } });
})();
