/* Runs in <head>, before anything is drawn: night mode and language chosen earlier on this device. */
(function () {
  var d = document.documentElement, get = function (k) { try { return localStorage.getItem("timberid-" + k); } catch (e) { return null; } };
  if (get("theme") === "night") d.setAttribute("data-theme", "night");
  var l = get("lang") || (navigator.language || "en").slice(0, 2).toLowerCase();
  d.lang = /^(fr|es)$/.test(l) ? l : "en";
  // Hold the first paint until the words are ready, but never for long.
  if (d.lang !== "en") { d.className += " i18n-wait"; setTimeout(function () { d.classList.remove("i18n-wait"); }, 2500); }
})();
