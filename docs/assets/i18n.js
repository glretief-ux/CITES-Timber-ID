/* French and Spanish. English is the source: every text on the page is looked up in assets/i18n/<lang>.json.
   Keys: the English text. "\u00a4" stands for a number, "{a}" for any words (themselves looked up).
   Scientific names (class "sci"), trade names and anything without a translation stay as they are. */
window.I18N = (function () {
  const root = document.documentElement, BASE = document.currentScript.dataset.base || "", ATTR = ["placeholder", "title", "aria-label", "alt"];
  let lang = root.lang || "en", D = null, L = null, P = [], cache = new Map();
  const dicts = {}, TXT = new WeakMap(), ATT = new WeakMap(), missed = new Set();
  const norm = s => s.replace(/\s+/g, " ").trim(), NUM = /\d+(?:[.,]\d+)*/g;
  const num = n => /^\d{1,3}(,\d{3})+$/.test(n) ? n.replace(/,/g, lang === "fr" ? "\u202f" : ".") : /^\d+\.\d+$/.test(n) && lang === "fr" ? n : n;
  function use(d) {
    D = new Map(Object.entries(d)); L = new Map(); P = []; cache = new Map();
    D.forEach((v, k) => {
      if (/\{[a-z]\}/.test(k)) {
        const names = []; const re = k.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\u00a4/g, "(?:\\d+(?:[.,]\\d+)*)").replace(/\{([a-z])\}/g, (m, n) => { names.push(n); return "(.+?)"; });
        P.push([new RegExp("^" + re + "$"), names, v, k]);
      } else { const lk = k.toLowerCase(); if (!L.has(lk)) L.set(lk, v); }
    });
    P.sort((a, b) => b[3].length - a[3].length);
  }
  const fillNum = (v, s) => { const n = s.match(NUM) || []; let i = 0; return v.replace(/\u00a4/g, () => num(n[i++] || "")); };
  function find(k) {
    if (D.has(k)) return D.get(k);
    const h = k.replace(NUM, "\u00a4");
    if (h !== k && D.has(h)) return fillNum(D.get(h), k);
    const low = k.toLowerCase();
    if (L.has(low)) { const v = L.get(low); return k.charAt(0) === low.charAt(0) ? v.charAt(0).toLowerCase() + v.slice(1) : v; }
    if (h !== k && L.has(h.toLowerCase())) return fillNum(L.get(h.toLowerCase()), k);
    for (const [re, names, v, key] of P) {
      const m = re.exec(k); if (!m) continue;
      const g = {}; names.forEach((n, i) => { const r = look(m[i + 1]); g[n] = r === null ? m[i + 1] : r; });
      let out = v; if (/\u00a4/.test(out)) { let rest = k; names.forEach((n, i) => { rest = rest.replace(m[i + 1], ""); }); out = fillNum(out, rest); }
      return out.replace(/\{([a-z])\}/g, (x, n) => g[n]);
    }
    if (k.includes(" | ")) { const parts = k.split(" | "), r = parts.map(look); if (r.some(x => x !== null)) return r.map((x, i) => x === null ? parts[i] : x).join(" | "); }
    if (k.includes(", ")) { const parts = k.split(", "), r = parts.map(p => { const e = p.replace(/\.$/, ""), x = /^(#?\d+|[IVX]+)$/.test(e) ? p : D.has(p) ? D.get(p) : D.has(e) ? D.get(e) + (e === p ? "" : ".") : null; return x; }); if (r.every(x => x !== null)) return r.join(", "); }
    return null;
  }
  function look(k) { if (cache.has(k)) return cache.get(k); const v = find(k); if (cache.size > 20000) cache.clear(); cache.set(k, v); return v; }
  function t(s) {
    if (!D || typeof s !== "string") return s;
    const k = norm(s); if (!/[A-Za-z]{2}/.test(k)) return s;
    const v = look(k); if (v === null) { if (window.I18N_LOG) missed.add(k); return s; }
    return s.match(/^\s*/)[0] + v + s.match(/\s*$/)[0];
  }
  const skip = e => !e || /^(SCRIPT|STYLE|TEXTAREA|CODE)$/.test(e.nodeName) || !!(e.closest && e.closest('.sci,[translate="no"],em'));
  function text(n) {
    const r = TXT.get(n), src = r && r.out === n.data ? r.src : n.data;
    if (!/[A-Za-z]{2}/.test(src) || skip(n.parentElement)) return;
    const out = D ? t(src) : src; TXT.set(n, { src, out }); if (n.data !== out) n.data = out;
  }
  function attrs(e) {
    for (const a of ATTR) {
      const cur = e.getAttribute(a); if (!cur) continue;
      let m = ATT.get(e); if (!m) ATT.set(e, m = {});
      const src = m[a] && m[a].out === cur ? m[a].src : cur, out = D ? t(src) : src; m[a] = { src, out }; if (out !== cur) e.setAttribute(a, out);
    }
  }
  function walk(n) {
    if (n.nodeType === 3) return text(n);
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(n.nodeName)) return;
    attrs(n); for (let c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  const obs = new MutationObserver(L => L.forEach(m => { if (m.type === "childList") m.addedNodes.forEach(walk); else if (m.type === "characterData") text(m.target); else attrs(m.target); }));
  const watch = () => obs.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  const load = l => dicts[l] || (dicts[l] = fetch(BASE + "assets/i18n/" + l + ".json").then(r => { if (!r.ok) throw 0; return r.json(); }).catch(e => { dicts[l] = null; throw e; }));
  async function set(l, first) {
    try { if (l === "en") D = null; else use(await load(l)); } catch (e) { root.classList.remove("i18n-wait"); return false; }
    lang = l; root.lang = l; if (!first) { try { localStorage.setItem("timberid-lang", l); } catch (e) {} }
    walk(root); if (l !== "en") watch(); else obs.disconnect();
    root.classList.remove("i18n-wait"); dispatchEvent(new Event("timberid-lang")); return true;
  }
  const ready = lang === "en" ? Promise.resolve(true) : set(lang, true);
  return { t, set, ready, get lang() { return lang; }, get voice() { return { en: "en-GB", fr: "fr-FR", es: "es-ES" }[lang]; }, missed };
})();
