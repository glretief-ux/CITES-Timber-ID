/* Small schematic drawings for the options in the 10x key. Drawings, not photographs.
   End grain is shown with the rays vertical and the bark side up. */
(function () {
  const WOOD = "#b98f62", PALE = "#f1e0bb", PORE = "#3b2618", RAY = "#8a6440", LINE = "#6f4c2d";
  let seed = 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const jit = a => (rnd() - 0.5) * a;
  const el = (tag, a) => "<" + tag + Object.keys(a).map(k => " " + k + '="' + a[k] + '"').join("") + "/>";
  const dot = (x, y, r, fill, extra) => el("ellipse", Object.assign({ cx: x.toFixed(1), cy: y.toFixed(1), rx: (r * 0.9).toFixed(1), ry: r.toFixed(1), fill: fill || PORE }, extra));
  const path = (d, stroke, w, extra) => el("path", Object.assign({ d, stroke, "stroke-width": w, fill: "none", "stroke-linecap": "round" }, extra));
  const rays = (step, w, col) => { let s = ""; for (let x = step / 2; x < 96; x += step) s += path("M" + (x + jit(1.5)).toFixed(1) + " 0Q" + (x + jit(3)).toFixed(1) + " 48 " + (x + jit(1.5)).toFixed(1) + " 96", col || RAY, w); return s; };
  const ring = (y, w) => path("M0 " + y + "Q48 " + (y - 3) + " 96 " + y, LINE, w || 2.4);
  const spots = (n, gap) => { const p = []; for (let k = 0; p.length < n && k < 3000; k++) { const x = 6 + rnd() * 84, y = 6 + rnd() * 84; if (p.every(q => Math.hypot(q[0] - x, q[1] - y) > gap)) p.push([x, y]); } return p; };
  const pores = (n, r, gap, fill) => spots(n, gap).map(p => dot(p[0], p[1], r + jit(r * 0.25), fill)).join("");
  const fixed = [[24, 26], [66, 22], [45, 52], [20, 74], [72, 70]];
  const five = (r, fill) => fixed.map(p => dot(p[0], p[1], r, fill)).join("");
  const cells = () => { let s = ""; for (let y = 4; y < 96; y += 6) for (let x = 3; x < 96; x += 6) s += dot(x + jit(1.5), y + jit(1.5), 1.1, "#8d6843"); return s; };
  const late = () => el("path", { d: "M0 22Q48 18 96 22V36Q48 32 0 36Z", fill: "#8a5f3b" });
  const tangential = storied => {
    let s = "";
    if (storied) for (let y = 8; y < 96; y += 11) for (let x = 5; x < 96; x += 7) s += el("ellipse", { cx: (x + jit(1.5)).toFixed(1), cy: (y + jit(1)).toFixed(1), rx: 1.4, ry: 4, fill: LINE });
    else spots(95, 7).forEach(p => (s += el("ellipse", { cx: p[0].toFixed(1), cy: p[1].toFixed(1), rx: 1.4, ry: (3 + rnd() * 3).toFixed(1), fill: LINE })));
    return s;
  };
  const swatch = (base, streak) => () => { let s = el("rect", { width: 96, height: 96, fill: base }); for (let x = 5; x < 96; x += 9) s += path("M" + x + " 0C" + (x + jit(14)) + " 30 " + (x + jit(14)) + " 65 " + (x + jit(8)) + " 96", streak, (1 + rnd() * 3).toFixed(1), { opacity: 0.75 }); return s; };
  const bowl = sunk => el("rect", { width: 96, height: 96, fill: "#eef3f5" }) + el("rect", { x: 14, y: 30, width: 68, height: 52, fill: "#bcdbe8" }) + path("M14 16V82H82V16", "#41606e", 3) +
    el("rect", sunk ? { x: 33, y: 64, width: 30, height: 16, rx: 2, fill: "#6e3b24" } : { x: 33, y: 22, width: 30, height: 16, rx: 2, fill: "#c9a271" });
  const chip = () => el("rect", { width: 96, height: 96, fill: "#eef3f5" }) + el("rect", { x: 20, y: 56, width: 56, height: 24, rx: 3, fill: "#c9a271" }) + path("M28 64H68M26 72H70", "#8a6440", 2);
  const halo = (x, y, rx, ry) => el("ellipse", { cx: x, cy: y, rx, ry, fill: PALE });
  const wing = (x, y, w) => el("path", { d: "M" + (x - w) + " " + y + "Q" + (x - 8) + " " + (y - 4) + " " + x + " " + (y - 11) + "Q" + (x + 8) + " " + (y - 4) + " " + (x + w) + " " + y + "Q" + (x + 8) + " " + (y + 4) + " " + x + " " + (y + 11) + "Q" + (x - 8) + " " + (y + 4) + " " + (x - w) + " " + y + "Z", fill: PALE });
  const D = {
    wood: {
      hardwood: () => rays(12, 0.9) + pores(16, 5, 17) + ring(84),
      softwood: () => cells() + late() + rays(16, 0.7) + ring(22),
      vesselless: () => cells() + rays(24, 5, "#7d5633") + ring(78),
    },
    porosity: {
      diffuse: () => rays(12, 0.8) + pores(24, 4, 14) + ring(88),
      "semi-ring": () => { let s = rays(12, 0.8) + ring(88); [[78, 6, 6], [64, 4.8, 6], [49, 3.7, 7], [33, 2.7, 8], [17, 1.9, 9]].forEach(r => { for (let k = 0; k < r[2]; k++) s += dot((k + 0.5) * 96 / r[2] + jit(5), r[0] + jit(6), r[1]); }); return s; },
      ring: () => { let s = rays(12, 0.8) + ring(90); for (let k = 0; k < 6; k++) s += dot(8 + k * 16 + jit(3), 77 + jit(5), 7.5); for (let k = 0; k < 32; k++) s += dot(5 + (k % 8) * 12 + jit(6), 10 + Math.floor(k / 8) * 15 + jit(7), 1.6); return s; },
    },
    pore_size: { small: () => rays(12, 0.8) + pores(30, 1.6, 11), medium: () => rays(12, 0.8) + pores(18, 3.8, 15), large: () => rays(12, 0.8) + pores(8, 8.5, 25) },
    pore_density: { few: () => rays(12, 0.8) + pores(5, 4, 30), moderate: () => rays(12, 0.8) + pores(16, 4, 17), many: () => rays(12, 0.8) + pores(52, 3.4, 9.5) },
    deposits: {
      yellow: () => rays(12, 0.8) + fixed.map(p => dot(p[0], p[1], 10, PORE) + dot(p[0], p[1], 7.5, "#f2cf2e")).join(""),
      white: () => rays(12, 0.8) + fixed.map(p => dot(p[0], p[1], 10, PORE) + dot(p[0], p[1], 7.5, "#fbfaf4")).join(""),
      dark: () => rays(12, 0.8) + fixed.map(p => dot(p[0], p[1], 10, "#d9bd91") + dot(p[0], p[1], 8, "#4a0f0b")).join(""),
      tyloses: () => rays(12, 0.8) + fixed.map(p => dot(p[0], p[1], 11, PORE) + [[-4, -4], [4, -3], [0, 1], [-4, 5], [4, 5]].map(q => dot(p[0] + q[0], p[1] + q[1], 3.6, "#efe6cf", { stroke: "#a8946c", "stroke-width": 0.7 })).join("")).join(""),
    },
    parenchyma: {
      vasicentric: () => rays(12, 0.8) + fixed.map(p => halo(p[0], p[1], 10.5, 11)).join("") + five(5.5),
      aliform: () => rays(12, 0.8) + fixed.map(p => wing(p[0], p[1], 21)).join("") + five(5.5),
      confluent: () => rays(12, 0.8) + [[[14, 30], [40, 27], [66, 31]], [[30, 68], [58, 71], [82, 66]]].map(g => path("M" + (g[0][0] - 12) + " " + g[0][1] + "L" + g[1][0] + " " + g[1][1] + "L" + (g[2][0] + 12) + " " + g[2][1], PALE, 9) + g.map(p => wing(p[0], p[1], 17) + dot(p[0], p[1], 5.5)).join("")).join(""),
      banded: () => rays(12, 0.8) + [16, 40, 64, 86].map(y => path("M0 " + y + "Q16 " + (y - 7) + " 32 " + y + "T64 " + y + "T96 " + y, PALE, 5)).join("") + dot(22, 28, 5) + dot(70, 52, 5) + dot(40, 75, 5) + dot(80, 27, 5),
      marginal: () => rays(12, 0.8) + [[16, 16], [44, 28], [76, 14], [24, 40], [66, 38], [18, 76], [50, 80], [80, 72]].map(p => dot(p[0], p[1], 4.5)).join("") + path("M0 58Q48 54 96 58", PALE, 5),
      reticulate: () => { let s = rays(9, 1.1, "#e3cb9f"); for (let y = 5; y < 96; y += 9) s += path("M0 " + y + "Q48 " + (y - 3) + " 96 " + y, "#e3cb9f", 1.1); return s + five(4.5); },
      none: () => rays(12, 0.8) + five(5.5),
    },
    rays: { fine: () => rays(8, 0.6) + pores(10, 4, 20), medium: () => rays(14, 1.8, "#e0c595") + pores(10, 4, 20), broad: () => pores(10, 4, 20) + rays(32, 7, "#e8d2a5") },
    ripple: { yes: () => tangential(true), no: () => tangential(false) },
    canals: {
      yes: () => cells() + late() + rays(16, 0.7) + ring(22) + [[18, 29], [52, 26], [80, 30], [40, 64]].map(p => dot(p[0], p[1], 5, "#f6ead0", { stroke: PORE, "stroke-width": 2 })).join(""),
      no: () => cells() + late() + rays(16, 0.7) + ring(22),
    },
    colour: { pale: swatch("#ead9ae", "#d6bd86"), brown: swatch("#8a5a34", "#6b4224"), red: swatch("#b4512f", "#8e3320"), purple: swatch("#6d3a55", "#4b2340"), black: swatch("#4a3226", "#140d0a"), olive: swatch("#8c8248", "#6a6232") },
    weight: { heavy: () => bowl(true), light: () => bowl(false) },
    scent: { yes: () => chip() + [30, 48, 66].map(x => path("M" + x + " 46C" + (x - 12) + " 36 " + (x + 12) + " 24 " + x + " 12", "#a0481f", 3.5)).join(""), no: () => chip() },
  };
  window.TIDfeature = (group, value) => {
    const f = D[group] && D[group][value]; if (!f) return "";
    seed = 7 + [...(group + value)].reduce((a, c) => a + c.charCodeAt(0), 0);
    return '<svg class="fpic" viewBox="0 0 96 96" aria-hidden="true" focusable="false"><rect width="96" height="96" fill="' + WOOD + '"/>' + f() + "</svg>";
  };
})();
