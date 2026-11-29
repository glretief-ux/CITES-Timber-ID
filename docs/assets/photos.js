/* Photographs and inspection records. Everything stays in this browser on this device: nothing is uploaded. */
(function () {
  const MAX = 1800;
  /* Read a picked file, apply its orientation, and return a reduced JPEG. */
  function shrink(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      const fail = () => { URL.revokeObjectURL(url); rej(new Error("This file could not be read as a photo.")); };
      img.onload = () => {
        const s = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s));
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(b => { if (!b) return fail(); b.arrayBuffer().then(data => res({ data, w: c.width, h: c.height, name: file.name || "", added: new Date().toISOString() }), fail); }, "image/jpeg", 0.85);
      };
      img.onerror = fail; img.src = url;
    });
  }
  const urlOf = p => URL.createObjectURL(new Blob([p.data], { type: "image/jpeg" }));
  let dbp;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open("timberid-records", 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("records", { keyPath: "id" }); r.result.createObjectStore("pending"); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }).catch(e => { dbp = null; throw e; }));
  const run = (store, mode, fn) => open().then(db => new Promise((res, rej) => {
    const t = db.transaction(store, mode), q = fn(t.objectStore(store));
    t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error);
  }));
  window.TIDstore = {
    shrink, urlOf,
    all: () => run("records", "readonly", s => s.getAll()),
    get: id => run("records", "readonly", s => s.get(id)),
    put: r => run("records", "readwrite", s => s.put(r)),
    del: id => run("records", "readwrite", s => s.delete(id)),
    clear: () => run("records", "readwrite", s => s.clear()).then(() => run("pending", "readwrite", s => s.clear())),
    /* one photo on its way from Photo compare to a record */
    setPending: p => run("pending", "readwrite", s => s.put(p, "photo")),
    getPending: () => run("pending", "readonly", s => s.get("photo")),
    clearPending: () => run("pending", "readwrite", s => s.delete("photo")),
  };
})();
