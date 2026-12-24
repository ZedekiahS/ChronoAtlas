// Paints the plan of Luoyang and its southern outskirts used by the Gaoping Tombs council.
//   node scripts/paint-luoyang.mjs [output folder]
// Needs Playwright with Chromium, only to repaint. The app loads the finished files.
// It is a drawing in the manner of an old city plan, not a survey: see `spots` in GaopingMap.tsx.
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const out = process.argv[2] ?? "src/assets/luoyang";
const { chromium } = createRequire(import.meta.url)("playwright");

function paint() {
  const S = 3, W = 1200, H = 768;
  const ink = "#2e251a";
  let seed = 249;
  const rnd = (a = 1, b) => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const v = seed / 4294967296;
    return b === undefined ? v * a : a + v * (b - a);
  };
  const lattice = Array.from({ length: 4096 }, () => rnd());
  const at = (i, j) => lattice[((i & 63) << 6) | (j & 63)];
  const smooth = t => t * t * (3 - 2 * t);
  function noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  }
  const fbm = (x, y) => noise(x, y) * .5 + noise(x * 2.1, y * 2.1) * .27 + noise(x * 4.3, y * 4.3) * .15 + noise(x * 8.7, y * 8.7) * .08;

  let g;
  function sheet(x = 0, y = 0, w = W, h = H) {
    const canvas = document.createElement("canvas");
    canvas.width = w * S; canvas.height = h * S;
    g = canvas.getContext("2d");
    g.scale(S, S); g.translate(-x, -y);
    g.lineCap = g.lineJoin = "round";
    return canvas;
  }
  const poly = (points, close = true) => {
    g.beginPath();
    points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    if (close) g.closePath();
  };
  /** A brush stroke: the width swells and thins, and the hand is never quite straight. */
  function brush(points, width, color = ink, alpha = .85, wobble = .5) {
    g.fillStyle = color; g.globalAlpha = alpha;
    const phase = rnd(100);
    const left = [], right = [];
    const n = points.length;
    points.forEach(([x, y], i) => {
      const [px, py] = points[Math.max(0, i - 1)], [qx, qy] = points[Math.min(n - 1, i + 1)];
      const len = Math.hypot(qx - px, qy - py) || 1;
      const t = i / (n - 1 || 1);
      const w = width * (.35 + .65 * Math.sin(Math.PI * Math.min(1, t * 1.15 + .08))) * (.7 + .6 * noise(phase + i * .4, 3));
      const off = (noise(phase + i * .3, 9) - .5) * wobble;
      const nx = -(qy - py) / len, ny = (qx - px) / len;
      left.push([x + nx * (w / 2 + off), y + ny * (w / 2 + off)]);
      right.unshift([x - nx * (w / 2 - off), y - ny * (w / 2 - off)]);
    });
    poly([...left, ...right]); g.fill(); g.globalAlpha = 1;
  }
  const line = (x, y, u, v, width = 1, color = ink, alpha = .85) => {
    const n = Math.max(2, Math.ceil(Math.hypot(u - x, v - y) / 6));
    brush(Array.from({ length: n + 1 }, (_, i) => [x + (u - x) * i / n, y + (v - y) * i / n]), width, color, alpha);
  };
  function wash(x, y, r, color, alpha, ry = r) {
    g.save(); g.translate(x, y); g.scale(1, ry / r);
    const fill = g.createRadialGradient(0, 0, 0, 0, 0, r);
    fill.addColorStop(0, color); fill.addColorStop(1, color + "00");
    g.globalAlpha = alpha; g.fillStyle = fill;
    g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
  }
  const curve = (points, step = 5) => {
    const list = [];
    for (let i = 0; i < points.length - 1; i++) {
      const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
      const n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step);
      for (let k = 0; k < n; k++) {
        const t = k / n;
        list.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)));
      }
    }
    list.push(points.at(-1));
    return list;
  };

  // ---- pieces ----
  function roof(x, y, w, h, color = "#4b4a45") {
    // x, y is the middle of the eaves. The corners turn up.
    const lift = h * .22;
    g.beginPath();
    g.moveTo(x - w / 2, y - lift);
    g.quadraticCurveTo(x - w * .4, y - h * .2, x - w * .3, y - h);
    g.lineTo(x + w * .3, y - h);
    g.quadraticCurveTo(x + w * .4, y - h * .2, x + w / 2, y - lift);
    g.quadraticCurveTo(x, y + lift * .7, x - w / 2, y - lift);
    const fill = g.createLinearGradient(0, y - h, 0, y);
    fill.addColorStop(0, "#77756b"); fill.addColorStop(.35, color); fill.addColorStop(1, "#33322f");
    g.fillStyle = fill; g.fill(); g.strokeStyle = ink; g.lineWidth = .9; g.stroke();
    g.save(); g.clip(); g.strokeStyle = "#23221f"; g.lineWidth = .25; g.globalAlpha = .7;
    for (let k = -8; k <= 8; k++) { g.beginPath(); g.moveTo(x + k * w * .037, y - h); g.lineTo(x + k * w * .062, y + lift); g.stroke(); }
    g.restore();
    g.strokeStyle = "#1f1b15"; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x - w * .32, y - h); g.lineTo(x + w * .32, y - h); g.stroke();
  }
  function hall(x, y, w, tiers = 1, columns = "#8e3524") {
    // y is the ground line
    const body = w * .2, rise = w * .2;
    g.fillStyle = "#00000030"; g.beginPath(); g.ellipse(x + w * .06, y + 1, w * .6, w * .08, 0, 0, 7); g.fill();
    g.fillStyle = "#c9b88d"; g.strokeStyle = ink; g.lineWidth = .5;
    g.fillRect(x - w * .5, y - w * .07, w, w * .07); g.strokeRect(x - w * .5, y - w * .07, w, w * .07);
    let base = y - w * .07;
    for (let tier = 0; tier < tiers; tier++) {
      const s = 1 - tier * .28;
      g.fillStyle = "#e2cfa2"; g.fillRect(x - w * .38 * s, base - body * s, w * .76 * s, body * s);
      g.fillStyle = "#3b2a1c"; g.fillRect(x - w * .08 * s, base - body * s * .85, w * .16 * s, body * s * .85);
      g.fillStyle = columns;
      for (let k = 0; k <= 6; k++) g.fillRect(x - w * .38 * s + k * w * .76 * s / 6 - w * .012, base - body * s, w * .024, body * s);
      roof(x, base - body * s * .8, w * 1.08 * s, rise * s);
      base -= body * s * .8 + rise * s * .82;
    }
  }
  function house(x, y, w) {
    g.fillStyle = rnd() < .5 ? "#f0e2bd" : "#e4d2a3"; g.fillRect(x - w * .4, y - w * .28, w * .8, w * .28);
    g.strokeStyle = "#4a3826"; g.lineWidth = .35; g.strokeRect(x - w * .4, y - w * .28, w * .8, w * .28);
    g.fillStyle = "#4a3826"; g.fillRect(x - w * .08, y - w * .2, w * .14, w * .2);
    const thatch = rnd() < .35;
    g.beginPath(); g.moveTo(x - w * .55, y - w * .24); g.lineTo(x - w * .32, y - w * .55); g.lineTo(x + w * .32, y - w * .55); g.lineTo(x + w * .55, y - w * .24); g.closePath();
    g.fillStyle = thatch ? "#a38a57" : rnd() < .5 ? "#66645b" : "#58564f"; g.fill();
    g.strokeStyle = ink; g.lineWidth = .4; g.stroke();
  }
  function tree(x, y, h, pine = false) {
    line(x, y, x + rnd(-1, 1), y - h * .7, h * .09, "#3a2c1d", .9);
    if (pine) {
      for (let k = 0; k < 4; k++) {
        const w = h * (.5 - k * .09), yy = y - h * (.35 + k * .19);
        g.fillStyle = ["#3f4f3b", "#4a5b43", "#35452f"][k % 3]; g.globalAlpha = .88;
        g.beginPath(); g.ellipse(x + rnd(-1, 1), yy, w, h * .12, 0, 0, 7); g.fill(); g.globalAlpha = 1;
      }
    } else for (let k = 0; k < 9; k++) {
      // Bare in the first month.
      const a = -Math.PI / 2 + rnd(-1.1, 1.1), r = h * rnd(.3, .55), yy = y - h * rnd(.35, .7);
      line(x, yy, x + Math.cos(a) * r, yy + Math.sin(a) * r, .55, "#4a3926", .75);
    }
  }
  function ridge(x, y, w, h, tint, peaks, snow = 0) {
    const phase = rnd(60), top = [];
    const n = Math.ceil(w / 3);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      let v = 0;
      for (const [c, s, a] of peaks) v = Math.max(v, a * Math.max(0, 1 - Math.abs(t - c) / s) ** 1.25);
      top.push([x - w / 2 + t * w, y - h * v * (.86 + .28 * fbm(phase + t * 7, 1)) - (noise(phase + t * 40, 5) - .5) * h * .05 * Math.sin(Math.PI * t)]);
    }
    g.save();
    poly([...top, [x + w / 2, y + 4], [x - w / 2, y + 4]]); g.clip();
    // Solid at the crest, thinning to mist at the foot.
    let fill = g.createLinearGradient(0, y - h, 0, y);
    fill.addColorStop(0, "#d9c89f"); fill.addColorStop(.72, "#dccba3f0"); fill.addColorStop(1, "#dccba300");
    g.fillStyle = fill; g.fillRect(x - w / 2, y - h * 1.2, w, h * 1.3);
    fill = g.createLinearGradient(0, y - h, 0, y - h * .02);
    fill.addColorStop(0, tint); fill.addColorStop(.5, tint + "a8"); fill.addColorStop(1, tint + "00");
    g.fillStyle = fill; g.fillRect(x - w / 2, y - h * 1.2, w, h * 1.3);
    // Texture strokes run down from the crest, darker on the east side of each peak.
    for (let k = 0; k < w * h * .05; k++) {
      const i = Math.floor(rnd(1, n - 1)), [px, py] = top[i];
      const depth = (y - py) * rnd() ** 1.4, slope = Math.sign(top[i + 1][1] - top[i - 1][1]) || 1;
      const len = rnd(4, 13), sx = px + slope * depth * .33, sy = py + depth;
      const foot = Math.min(1, Math.max(0, (y - sy - len) / (h * .3)));
      if (foot) brush([[sx, sy], [sx + slope * len * .22, sy + len * .5], [sx + slope * len * .5, sy + len]], rnd(.5, 1.5), slope > 0 ? "#2f3a34" : "#5a5a48", (slope > 0 ? .36 : .18) * foot, 1);
    }
    if (snow) for (let k = 0; k < w * .8; k++) {
      const [px, py] = top[Math.floor(rnd(n))];
      if (y - py > h * .55) wash(px + rnd(-2, 2), py + rnd(1, 7), rnd(2, 5), "#fbf6e6", snow);
    }
    g.restore();
    brush(top.filter(([, py]) => y - py > h * .14), 1.7, "#2b2a22", .8, .8);
    for (let k = 0; k < w / 11; k++) {
      const [px, py] = top[Math.floor(rnd(n * .1, n * .9))];
      if (y - py > h * .15) for (let m = 0; m < 4; m++) { g.fillStyle = "#33402f"; g.globalAlpha = .7; g.beginPath(); g.ellipse(px + rnd(-4, 4), py + rnd(0, 6), rnd(1, 2.2), rnd(.8, 1.4), 0, 0, 7); g.fill(); }
      g.globalAlpha = 1;
    }
  }
  function river(mid, width) {
    const path = curve(mid);
    const n = path.length;
    const edge = side => path.map(([x, y], i) => {
      const [p, q] = [path[Math.max(0, i - 1)], path[Math.min(n - 1, i + 1)]];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const w = width(i / (n - 1)) / 2 * (.85 + .35 * noise(i * .13 + side * 40, 2));
      return [x - (q[1] - p[1]) / len * w * side, y + (q[0] - p[0]) / len * w * side];
    });
    const [north, south] = [edge(-1), edge(1)];
    const shape = [...north, ...[...south].reverse()];
    g.save(); g.shadowColor = "#6b5a34"; g.shadowBlur = 16; g.fillStyle = "#b8a878"; poly(shape); g.fill(); g.restore();
    g.save(); poly(shape); g.clip();
    g.fillStyle = "#7fa0a0"; g.fillRect(0, 0, W, H);
    for (const bank of [north, south]) { g.strokeStyle = "#3f6a74"; g.globalAlpha = .13; for (const w of [16, 11, 7, 3]) { g.lineWidth = w; poly(bank, false); g.stroke(); } }
    g.globalAlpha = 1;
    for (let k = 0; k < n * 3.2; k++) {
      const i = Math.floor(rnd(n)), t = rnd(.08, .92);
      const x = north[i][0] + (south[i][0] - north[i][0]) * t, y = north[i][1] + (south[i][1] - north[i][1]) * t;
      const [p, q] = [path[Math.max(0, i - 2)], path[Math.min(n - 1, i + 2)]], a = Math.atan2(q[1] - p[1], q[0] - p[0]);
      const len = rnd(5, 15);
      g.save(); g.translate(x, y); g.rotate(a);
      brush([[-len, 0], [-len / 2, -1.1], [0, .1], [len / 2, 1], [len, 0]], rnd(.4, .9), rnd() < .55 ? "#e9efdf" : "#315b66", rnd(.25, .6));
      g.restore();
    }
    g.restore();
    brush(north, 1.7, "#3a4a42", .8); brush(south, 1.3, "#3a4a42", .65);
  }
  function crenels(x, u, y, h, step = 4.4) {
    for (let k = x; k < u - step * .3; k += step) { g.fillStyle = "#b39a68"; g.fillRect(k, y - h, step * .58, h); g.strokeStyle = ink; g.lineWidth = .35; g.strokeRect(k, y - h, step * .58, h); }
  }
  function wallFace(x, u, y, h) {
    const fill = g.createLinearGradient(0, y - h, 0, y);
    fill.addColorStop(0, "#bda473"); fill.addColorStop(1, "#8c7449");
    g.fillStyle = fill; g.fillRect(x, y - h, u - x, h);
    // Rammed earth, in courses.
    for (let k = 1; k < h / 2.2; k++) line(x, y - k * 2.2, u, y - k * 2.2, .35, "#5b4626", .45);
    for (let k = 0; k < (u - x) / 9; k++) wash(rnd(x, u), y - rnd(h), rnd(3, 8), "#5b4626", .17);
    g.strokeStyle = ink; g.lineWidth = .8; g.strokeRect(x, y - h, u - x, h);
    crenels(x, u, y - h, 2.6);
  }
  function gateTower(x, y, w, h = 17) {
    g.fillStyle = "#00000028"; g.fillRect(x - w / 2 + 3, y - 1, w, 4);
    wallFace(x - w / 2, x + w / 2, y + 1.5, h);
    g.fillStyle = "#1f1710"; g.beginPath(); g.moveTo(x - 4.2, y + 1.5); g.lineTo(x - 4.2, y - 7); g.quadraticCurveTo(x, y - 12, x + 4.2, y - 7); g.lineTo(x + 4.2, y + 1.5); g.fill();
    g.fillStyle = "#c2a673"; g.beginPath(); g.moveTo(x - 2.6, y + 1.5); g.lineTo(x - 1.4, y - 6); g.lineTo(x + 1.4, y - 6); g.lineTo(x + 2.6, y + 1.5); g.fill();
    hall(x, y - h + 1.5, w * .86, 2);
  }
  function flag(x, y, h, color, w = h * .42) {
    g.strokeStyle = "#2b2014"; g.lineWidth = .7; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.stroke();
    g.beginPath(); g.moveTo(x, y - h); g.quadraticCurveTo(x + w * .5, y - h - 1.6, x + w, y - h + .8);
    g.lineTo(x + w * .82, y - h * .77); g.lineTo(x + w, y - h * .58); g.quadraticCurveTo(x + w * .5, y - h * .66, x, y - h * .56); g.closePath();
    g.fillStyle = color; g.fill(); g.strokeStyle = "#24180f"; g.lineWidth = .4; g.stroke();
  }
  function soldier(x, y, color, spear = true) {
    g.fillStyle = "#00000033"; g.beginPath(); g.ellipse(x + .6, y, 1.9, .6, 0, 0, 7); g.fill();
    g.fillStyle = "#33281d"; g.fillRect(x - 1, y - 2.2, .8, 2.2); g.fillRect(x + .3, y - 2.2, .8, 2.2);
    g.fillStyle = color; g.beginPath(); g.moveTo(x - 1.5, y - 1.8); g.lineTo(x - 1, y - 5); g.lineTo(x + 1.1, y - 5); g.lineTo(x + 1.6, y - 1.8); g.fill();
    g.strokeStyle = "#1f150d"; g.lineWidth = .3; g.stroke();
    g.fillStyle = "#d7b58a"; g.beginPath(); g.arc(x, y - 5.9, .95, 0, 7); g.fill();
    g.fillStyle = "#2a221b"; g.beginPath(); g.arc(x, y - 6.3, 1.05, Math.PI, 0); g.fill();
    if (spear) { g.strokeStyle = "#2a1e13"; g.lineWidth = .4; g.beginPath(); g.moveTo(x + 1.9, y); g.lineTo(x + 1.9, y - 10); g.stroke(); g.fillStyle = "#e9e4d2"; g.fillRect(x + 1.55, y - 11.4, .7, 1.7); }
  }
  function horse(x, y, color, dir = 1) {
    g.save(); g.translate(x, y); g.scale(dir, 1);
    g.fillStyle = "#00000033"; g.beginPath(); g.ellipse(0, 0, 5, .9, 0, 0, 7); g.fill();
    g.strokeStyle = "#3b2618"; g.lineWidth = .9;
    for (const [a, b] of [[-3, -4], [-2, -1.6], [2, 3.4], [3, 2.6]]) { g.beginPath(); g.moveTo(a, -3.6); g.lineTo(b, 0); g.stroke(); }
    g.fillStyle = "#5a3b26"; g.beginPath(); g.ellipse(0, -4.4, 4, 1.8, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(2.4, -5); g.lineTo(5, -8.8); g.lineTo(7.2, -7.6); g.lineTo(6.6, -6.7); g.lineTo(5.4, -7); g.lineTo(3.8, -3.6); g.fill();
    g.beginPath(); g.moveTo(-3.8, -5); g.quadraticCurveTo(-6, -4.4, -5.4, -2); g.lineTo(-4.6, -3); g.fill();
    g.fillStyle = color; g.beginPath(); g.moveTo(-1.6, -5); g.lineTo(-1, -9.4); g.lineTo(1.1, -9.4); g.lineTo(1.8, -5); g.fill();
    g.fillStyle = "#d7b58a"; g.beginPath(); g.arc(0, -10.4, 1.05, 0, 7); g.fill();
    g.fillStyle = "#2a221b"; g.beginPath(); g.arc(0, -10.8, 1.15, Math.PI, 0); g.fill();
    g.restore();
  }
  function tent(x, y, w, color, trim) {
    g.fillStyle = "#0000002e"; g.beginPath(); g.ellipse(x + 2, y, w * .62, w * .12, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w * .42, y - w * .3); g.quadraticCurveTo(x - w * .1, y - w * .45, x, y - w * .72); g.quadraticCurveTo(x + w * .1, y - w * .45, x + w * .42, y - w * .3); g.lineTo(x + w / 2, y); g.closePath();
    const fill = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    fill.addColorStop(0, "#fff4d6"); fill.addColorStop(.12, color); fill.addColorStop(1, "#7c6440");
    g.fillStyle = fill; g.fill(); g.strokeStyle = ink; g.lineWidth = .55; g.stroke();
    g.fillStyle = "#2a1d12"; g.beginPath(); g.moveTo(x - w * .1, y); g.lineTo(x, y - w * .34); g.lineTo(x + w * .1, y); g.fill();
    g.strokeStyle = trim; g.lineWidth = 1; g.beginPath(); g.moveTo(x - w * .42, y - w * .3); g.lineTo(x + w * .42, y - w * .3); g.stroke();
  }
  function fire(x, y) {
    wash(x, y - 2, 13, "#ffb84a", .5);
    g.fillStyle = "#d9531e"; g.beginPath(); g.moveTo(x - 2, y); g.quadraticCurveTo(x - 2.4, y - 3, x, y - 6.5); g.quadraticCurveTo(x + 2.4, y - 3, x + 2, y); g.fill();
    g.fillStyle = "#ffd76a"; g.beginPath(); g.ellipse(x, y - 1.6, 1, 1.9, 0, 0, 7); g.fill();
    line(x - 3, y + .4, x + 3, y - .4, 1, "#3b2618");
  }
  const [red, blue] = ["#b03a25", "#2d659a"];

  const files = {};
  const keep = (name, canvas, quality = .86) => { files[name] = canvas.toDataURL("image/webp", quality); };

  // ---- the ground ----
  const base = sheet();
  {
    const small = document.createElement("canvas");
    small.width = W; small.height = H;
    const c = small.getContext("2d"), data = c.createImageData(W, H);
    for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k += 4) {
      const a = fbm(x / 170, y / 170) - .5, b = fbm(x / 26 + 20, y / 26) - .5, fine = rnd(-4, 4), green = Math.max(0, fbm(x / 120 + 9, y / 90 + 4) - .48) * 150;
      data.data[k] = 224 + a * 44 + b * 17 + fine - green * .55;
      data.data[k + 1] = 207 + a * 48 + b * 17 + fine - green * .16;
      data.data[k + 2] = 165 + a * 52 + b * 17 + fine - green * .4;
      data.data[k + 3] = 255;
    }
    c.putImageData(data, 0, 0);
    g.drawImage(small, 0, 0, W, H);
    for (let k = 0; k < 700; k++) { const x = rnd(W), y = rnd(H); brush([[x, y], [x + rnd(-6, 6), y + rnd(-2, 2)], [x + rnd(-12, 12), y + rnd(-4, 4)]], .4, "#8a7040", .28); }
  }
  const luoCourse = [[-20, 470], [130, 452], [270, 428], [400, 446], [540, 440], [690, 428], [830, 452], [960, 470], [1090, 458], [1220, 474]];
  const yiCourse = curve([[322, 800], [368, 716], [420, 652], [505, 606], [610, 578], [730, 548], [850, 520], [940, 492], [985, 474]], 12);
  // 邙山 to the north.
  ridge(330, 78, 520, 62, "#7f9384", [[.2, .22, .6], [.42, .2, .85], [.68, .24, .7], [.86, .14, .45]]);
  ridge(890, 74, 560, 66, "#76907f", [[.14, .16, .5], [.34, .2, .8], [.6, .22, 1], [.84, .17, .6]]);
  ridge(600, 54, 700, 36, "#94a193", [[.15, .2, .8], [.38, .2, 1], [.62, .24, .8], [.86, .2, .9]]);


  // Roads first. The one to the tomb fords the 伊水.
  const road = (points, w) => { const p = curve(points); g.save(); g.globalAlpha = .55; g.strokeStyle = "#8a7143"; g.lineWidth = w + 1.6; poly(p, false); g.stroke(); g.globalAlpha = 1; g.strokeStyle = "#e6d5a9"; g.lineWidth = w; g.stroke(); g.restore(); };
  road([[540, 360], [540, 425]], 7);
  road([[540, 456], [543, 500], [570, 545], [602, 590], [660, 622], [730, 650], [800, 672]], 5);
  road([[602, 590], [700, 592], [820, 575], [960, 590], [1210, 640]], 4);
  road([[475, 360], [462, 395], [440, 420]], 3.4); road([[605, 360], [614, 390], [628, 414]], 3.4); road([[670, 360], [690, 395], [750, 415]], 3.4);
  road([[440, 210], [330, 214], [150, 262], [-10, 270]], 4.4); road([[700, 210], [820, 220], [990, 210], [1210, 226]], 4.4);
  // The 伊水 runs into the 洛水, which is painted over its mouth.
  river(yiCourse, t => 17 + t * 5);
  river(luoCourse, t => 30 + t * 12);

  // Fields and hamlets outside the wall.
  for (const [x, y, w, h] of [[170, 200, 120, 60], [300, 250, 95, 70], [160, 330, 130, 66], [330, 345, 70, 50], [820, 170, 120, 60], [930, 260, 130, 70], [800, 330, 110, 66], [1040, 370, 100, 50], [170, 560, 130, 70], [300, 530, 90, 48], [720, 495, 80, 26], [1050, 560, 100, 50], [80, 660, 110, 50]]) {
    g.save(); g.translate(x, y); g.rotate(rnd(-.12, .12)); g.transform(1, 0, -.25, 1, 0, 0);
    const [cols, rows] = [3, 2];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      if (rnd() < .16) continue;
      const [fx, fy, fw, fh] = [-w / 2 + i * w / cols, -h / 2 + j * h / rows, w / cols - 2.5, h / rows - 2.5];
      g.globalAlpha = .42; g.fillStyle = ["#a99b5b", "#8f955f", "#b79c62", "#9c8a55"][Math.floor(rnd(4))]; g.fillRect(fx, fy, fw, fh); g.globalAlpha = 1;
      for (let k = fy + 2.5; k < fy + fh - 1; k += 3) line(fx + 1.5, k, fx + fw - 1.5, k, .4, "#5b4c26", .4);
      line(fx, fy, fx + fw, fy, .7, "#5b4626", .6); line(fx, fy + fh, fx + fw, fy + fh, .7, "#5b4626", .6);
    }
    g.restore();
  }
  for (let k = 0; k < 36; k++) {
    const [x, y] = [[250, 300], [120, 260], [380, 240], [770, 250], [890, 215], [1010, 320], [250, 590], [140, 500], [1070, 610], [870, 395], [330, 400], [760, 390]][k % 12];
    house(x + rnd(-24, 24), y + rnd(-9, 9), rnd(9, 13));
  }
  const clear = (x, y) => !(x > 425 && x < 715 && y < 375) && !(x > 505 && x < 690 && y > 365 && y < 690) && Math.abs(y - 445) > 34
    && Math.min(...yiCourse.map(([u, v]) => Math.hypot(u - x, v - y))) > 26;
  for (let k = 0; k < 230; k++) {
    const x = rnd(20, 1180), y = rnd(100, 740);
    if (clear(x, y) && noise(x / 60, y / 60) > .5) tree(x, y, rnd(9, 17), rnd() < .25);
  }
  for (let k = 0; k < 70; k++) { const x = rnd(1200); if (Math.abs(x - 540) > 32) { const bank = curve(luoCourse, 20).reduce((a, b) => Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a); tree(x, bank[1] - rnd(21, 30), rnd(8, 14)); } }

  // ---- the city ----
  {
    const [x0, x1, y0, y1] = [440, 700, 88, 360];
    g.fillStyle = "#0000002e"; g.fillRect(x0 + 8, y0 + 8, x1 - x0 + 4, y1 - y0 + 4);
    g.fillStyle = "#d8c290"; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let k = 0; k < 60; k++) wash(rnd(x0, x1), rnd(y0, y1), rnd(10, 26), rnd() < .5 ? "#a98d58" : "#efe0b6", .22);
    // North wall seen from behind the roofs, then the two sides as wall walks.
    wallFace(x0, x1, y0 + 4, 9);
    for (const x of [x0 - 5, x1 - 5]) {
      g.fillStyle = "#a58c5a"; g.fillRect(x, y0, 10, y1 - y0); g.fillStyle = "#c9b17c"; g.fillRect(x + 2.6, y0, 4.8, y1 - y0);
      for (let y = y0; y < y1; y += 5) { g.fillStyle = "#6e5732"; g.fillRect(x, y, 1.9, 2.6); g.fillRect(x + 8.1, y, 1.9, 2.6); }
      g.strokeStyle = ink; g.lineWidth = .9; g.strokeRect(x, y0, 10, y1 - y0);
    }
    // Avenues.
    g.fillStyle = "#e8d8ae";
    g.fillRect(535, 196, 11, 160); g.fillRect(x0 + 6, 206, x1 - x0 - 12, 8); g.fillRect(472, 206, 6, 150); g.fillRect(602, 206, 6, 150); g.fillRect(x0 + 6, 292, x1 - x0 - 12, 6);
    // Wards: walled blocks of roofs, drawn from back to front.
    const ward = (x, y, u, v) => {
      g.strokeStyle = "#6e5732"; g.lineWidth = 1; g.fillStyle = "#cfb882"; g.fillRect(x, y, u - x, v - y); g.strokeRect(x, y, u - x, v - y);
      for (let yy = y + 9; yy < v - .5; yy += 7.6) for (let xx = x + 6.5; xx < u - 4; xx += 10.4) if (rnd() < .92) house(xx + rnd(-.6, .6), yy + rnd(-.5, .5), rnd(9, 11));
    };
    for (const [y, v] of [[97, 145], [150, 200], [220, 286], [303, 342]]) ward(450, y, 468, v);
    ward(482, 262, 530, 286); ward(482, 303, 530, 342); ward(552, 262, 597, 286); ward(552, 303, 597, 342);
    ward(613, 258, 690, 286); ward(613, 303, 690, 342); ward(640, 97, 690, 104);
    ward(613, 220, 628, 250); ward(634, 220, 690, 250);
    // The palace, with its own wall and a gate on the avenue.
    g.fillStyle = "#c8a56d"; g.fillRect(480, 100, 124, 98); g.strokeStyle = "#7c2f20"; g.lineWidth = 3; g.strokeRect(480, 100, 124, 98); g.strokeStyle = ink; g.lineWidth = .6; g.strokeRect(478.4, 98.4, 127.2, 101.2); g.strokeRect(481.6, 101.6, 120.8, 94.8);
    for (const x of [497, 520, 562, 586]) for (const y of [118, 140, 162, 183]) hall(x, y, rnd(15, 18));
    hall(541, 132, 32, 2); hall(541, 166, 44, 2);
    for (const x of [522, 560]) { hall(x, 204, 11, 2); }
    hall(541, 204, 24, 2);
    // The arsenal: long sheds in a walled yard.
    g.fillStyle = "#b8a071"; g.fillRect(638, 112, 52, 42); g.strokeStyle = ink; g.lineWidth = 1.6; g.strokeRect(638, 112, 52, 42);
    for (const y of [127, 139, 151]) { roof(664, y - 3, 44, 7, "#5a564b"); g.fillStyle = "#4a3826"; g.fillRect(646, y - 3, 36, 2.6); }
    // The house of Cao Shuang, south of it.
    g.fillStyle = "#cba97a"; g.fillRect(638, 166, 52, 40); g.strokeStyle = "#7c2f20"; g.lineWidth = 1.8; g.strokeRect(638, 166, 52, 40);
    hall(664, 184, 27, 2); hall(649, 200, 15); hall(679, 200, 15); hall(664, 206, 12);
    tree(646, 181, 9, true); tree(684, 181, 9, true);
    // The southern wall stands in front of the roofs.
    wallFace(x0 - 5, x1 + 5, y1, 13);
    for (const x of [x0, x1]) { gateTower(x, y0 + 8, 17, 12); gateTower(x, y1 + 1, 19, 16); }
    for (const x of [475, 540, 605, 670]) gateTower(x, y1 + 1, x === 540 ? 29 : 23);
    // Gates to the east, west and north.
    for (const [x, y] of [[440, 215], [700, 215], [440, 296], [700, 296], [500, 90], [640, 90]]) gateTower(x, y, 17, 10);
  }

  // The floating bridge: boats side by side under a plank road.
  for (let y = 421; y <= 461; y += 6.6) {
    g.fillStyle = "#00000030"; g.beginPath(); g.ellipse(541, y + 2, 15, 3, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(524, y - 1.6); g.quadraticCurveTo(540, y + 5.4, 556, y - 1.6); g.lineTo(552, y + 1.6); g.quadraticCurveTo(540, y + 4.6, 528, y + 1.6); g.closePath();
    g.fillStyle = "#6b4a2b"; g.fill(); g.strokeStyle = ink; g.lineWidth = .6; g.stroke();
  }
  g.fillStyle = "#c39e63"; g.fillRect(534.5, 415, 11, 53); g.strokeStyle = ink; g.lineWidth = .8; g.strokeRect(534.5, 415, 11, 53);
  for (let y = 417; y < 468; y += 2.6) line(534.5, y, 545.5, y, .4, "#4a3219", .8);
  for (const x of [533.6, 546.4]) for (let y = 415; y <= 468; y += 8.8) { g.fillStyle = "#3b2618"; g.fillRect(x - .7, y - 4, 1.4, 5); }

  // The gap where the 伊水 leaves the hills, and the mountain of the tomb.
  ridge(290, 706, 190, 78, "#6f8d7e", [[.3, .3, .75], [.62, .32, 1]], .3);
  ridge(196, 742, 280, 84, "#7f9a86", [[.25, .28, .8], [.6, .3, 1]], .3);
  ridge(466, 724, 130, 66, "#6f8d7e", [[.42, .4, 1], [.76, .22, .6]], .3);
  ridge(960, 652, 420, 96, "#7d978a", [[.16, .18, .55], [.4, .22, 1], [.64, .2, .8], [.86, .16, .6]], .4);
  ridge(1080, 716, 330, 92, "#6b8a7b", [[.25, .24, .8], [.55, .28, 1], [.84, .18, .6]], .35);
  ridge(700, 758, 250, 58, "#7d9484", [[.26, .26, .9], [.6, .3, .8], [.85, .15, .5]], .25);
  ridge(905, 760, 300, 72, "#66867a", [[.3, .3, 1], [.66, .3, .85]], .3);
  {
    // The mound, its stele pavilion, gate towers and spirit road.
    wash(812, 676, 60, "#e8d9ae", .85, 24);
    const [x, y] = [830, 676];
    g.beginPath(); g.moveTo(x - 36, y); g.quadraticCurveTo(x - 23, y - 30, x - 9, y - 32); g.lineTo(x + 10, y - 32); g.quadraticCurveTo(x + 25, y - 30, x + 38, y); g.closePath();
    const fill = g.createLinearGradient(x - 36, 0, x + 38, 0); fill.addColorStop(0, "#b7ab72"); fill.addColorStop(1, "#5f6a48");
    g.fillStyle = fill; g.fill(); g.strokeStyle = ink; g.lineWidth = 1.1; g.stroke();
    for (let k = 0; k < 46; k++) { const t = rnd(-1, 1), yy = y - rnd(2, 26); brush([[x + t * 26, yy], [x + t * 27, yy + 2.4], [x + t * 28, yy + 5]], .7, "#38422b", .5); }
    for (const [tx, ty] of [[-40, 1], [-27, -12], [41, 1], [30, -13], [-47, 7], [49, 7]]) tree(x + tx, y + ty, 16, true);
    hall(x - 1, y + 5, 22); for (const dx of [-18, 16]) hall(x + dx, y + 13, 8, 2);
    g.fillStyle = "#e8d9ae"; g.fillRect(x - 3, y + 5, 4, 9);
  }
  for (const [x, y] of [[470, 512], [300, 480], [720, 470], [1010, 505], [410, 575]]) wash(x, y, 90, "#f3e9cb", .3, 22);

  // Fade to nothing at the edge, unevenly, so that the painting sits in the map.
  {
    const small = document.createElement("canvas"); small.width = W / 2; small.height = H / 2;
    const c = small.getContext("2d"), data = c.createImageData(W / 2, H / 2);
    for (let y = 0, k = 3; y < H / 2; y++) for (let x = 0; x < W / 2; x++, k += 4) {
      const d = Math.min(x, W / 2 - 1 - x, y * 1.2, (H / 2 - 1 - y) * 1.2) * 2;
      data.data[k] = 255 * Math.min(1, Math.max(0, (d - 4 - 26 * fbm(x / 30, y / 30)) / 38));
    }
    c.putImageData(data, 0, 0);
    g.globalCompositeOperation = "destination-in"; g.drawImage(small, 0, 0, W, H);
  }
  keep("ground", base, .74);

  // ---- what changes from shot to shot, each on its own clear sheet ----
  const layer = (name, x, y, w, h, draw) => { const canvas = sheet(x, y, w, h); draw(); keep(name, canvas); };
  const troop = (x, y, cols, rows, color, gap = 5) => { for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) soldier(x + i * gap + (j % 2) * 1.6 + rnd(-.4, .4), y + j * 4.6 + rnd(-.3, .3), color); };

  layer("closed", 455, 330, 236, 40, () => {
    for (const x of [475, 540, 605, 670]) {
      const y = 361;
      g.fillStyle = "#7c2417"; g.beginPath(); g.moveTo(x - 4.6, y + 1.8); g.lineTo(x - 4.6, y - 7); g.quadraticCurveTo(x, y - 12.4, x + 4.6, y - 7); g.lineTo(x + 4.6, y + 1.8); g.fill(); g.strokeStyle = "#180d08"; g.lineWidth = .7; g.stroke();
      g.beginPath(); g.moveTo(x, y + 1.8); g.lineTo(x, y - 9.6); g.stroke();
      g.fillStyle = "#e0b559"; for (const dx of [-3, -1.4, 1.4, 3]) for (const dy of [-6, -3.6, -1.2]) { g.beginPath(); g.arc(x + dx, y + dy, .42, 0, 7); g.fill(); }
      g.fillStyle = "#4a3018"; g.fillRect(x - 5.4, y - 3.1, 10.8, 1.5);
      for (const dx of [-15, 15]) flag(x + dx, y - 12, 13, blue);
    }
  });
  layer("armory", 624, 100, 80, 70, () => { troop(643, 160, 9, 2, blue); flag(640, 158, 17, blue); flag(689, 158, 17, blue); });
  layer("camp-xi", 480, 212, 60, 52, () => {
    for (const [x, y] of [[492, 236], [507, 234], [522, 237]]) tent(x, y, 13, "#e8d3a0", red);
    troop(488, 247, 8, 2, red); flag(486, 240, 19, red); flag(529, 242, 19, red);
  });
  layer("shi", 480, 206, 130, 54, () => { troop(486, 226, 9, 3, blue); troop(553, 226, 9, 3, blue); for (const x of [482, 530, 550, 600]) flag(x, 226, 18, blue); });
  layer("bridge", 480, 374, 124, 58, () => {
    tent(500, 400, 19, "#ead7a8", blue); tent(585, 401, 17, "#ead7a8", blue);
    troop(511, 402, 5, 3, blue); troop(551, 402, 5, 3, blue);
    for (const x of [508, 531, 551, 573]) flag(x, 401, 22, blue);
    // A barrier across the road at the head of the bridge.
    for (let x = 528; x <= 552; x += 6) { line(x - 3, 416, x + 3, 408, 1.1, "#3b2618"); line(x + 3, 416, x - 3, 408, 1.1, "#3b2618"); }
    fire(520, 421); fire(562, 421);
  });
  layer("camp", 536, 596, 150, 92, () => {
    const [cx, cy] = [612, 644];
    wash(cx, cy, 72, "#c9b077", .6, 34);
    const stakes = Array.from({ length: 44 }, (_, i) => { const a = i / 44 * Math.PI * 2; return [cx + Math.cos(a) * 66, cy + Math.sin(a) * 34]; }).sort((a, b) => a[1] - b[1]);
    const antler = ([x, y]) => { line(x, y + 2, x + 1, y - 8, 1.4, "#4a3018"); line(x, y - 2, x - 4.4, y - 8, .9, "#4a3018"); line(x + .6, y - 3, x + 5, y - 9, .9, "#4a3018"); line(x - 4, y + 2, x + 4, y - 1, .9, "#4a3018"); };
    stakes.slice(0, 22).forEach(antler);
    for (const [x, y] of [[577, 634], [597, 627], [627, 627], [648, 634], [570, 650], [655, 650]]) tent(x, y, 17, "#e6cf9b", red);
    // The emperor's own tent.
    tent(612, 653, 31, "#e9b94a", "#8e2f1d"); flag(596, 652, 26, "#d9a32f"); flag(628, 652, 26, "#d9a32f");
    troop(580, 664, 5, 2, red); troop(624, 664, 5, 2, red); fire(571, 662); fire(653, 662); fire(612, 672);
    for (const [x, y] of [[566, 640], [660, 640]]) flag(x, y, 22, red);
    stakes.slice(22).forEach(antler);
  });
  layer("procession", 530, 360, 290, 320, () => {
    const way = curve([[540, 372], [540, 425], [540, 468], [546, 505], [572, 548], [604, 591], [660, 622], [730, 650], [778, 666]], 4);
    const place = t => way[Math.round(t * (way.length - 1))];
    for (const t of [.04, .1, .16, .22]) { const [x, y] = place(t); soldier(x - 3, y, red); soldier(x + 3, y, red); }
    for (const t of [.3, .36, .42]) { const [x, y] = place(t); horse(x, y, red); flag(x - 3, y - 3, 17, red); }
    for (const t of [.68, .74, .8, .86, .93]) { const [x, y] = place(t); horse(x, y, t > .85 ? "#8a6a2e" : red); flag(x - 3, y - 3, 17, t > .85 ? "#d9a32f" : red); }
    // The carriage with its canopy.
    const [x, y] = place(.55);
    horse(x + 13, y + 5, "#8a6a2e"); horse(x + 17, y + 9, "#8a6a2e");
    g.fillStyle = "#6e2a1b"; g.fillRect(x - 8, y - 6, 15, 6); g.strokeStyle = ink; g.lineWidth = .6; g.strokeRect(x - 8, y - 6, 15, 6);
    for (const dx of [-5, 4]) { g.lineWidth = 1; g.beginPath(); g.arc(x + dx, y + 1, 3.6, 0, 7); g.stroke(); g.lineWidth = .35; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x + dx, y + 1); g.lineTo(x + dx + Math.cos(k) * 3.6, y + 1 + Math.sin(k) * 3.6); g.stroke(); } }
    g.lineWidth = .8; g.beginPath(); g.moveTo(x - .5, y - 6); g.lineTo(x - .5, y - 16); g.stroke();
    g.beginPath(); g.moveTo(x - 11, y - 13); g.quadraticCurveTo(x - .5, y - 24, x + 10, y - 13); g.closePath(); g.fillStyle = "#e0ac38"; g.fill(); g.lineWidth = .7; g.stroke();
    for (let k = -10; k < 10; k += 2.5) line(x + k, y - 13, x + k, y - 10.6, .6, "#8e2f1d");
  });
  layer("towers", 622, 136, 84, 90, () => {
    for (const [x, y] of [[636, 172], [692, 172], [636, 214], [692, 214]]) {
      for (const dx of [-3.6, 3.6]) line(x + dx, y, x + dx * .6, y - 19, 1.1, "#3b2618"); line(x - 3.4, y - 4, x + 2.8, y - 12, .7, "#3b2618"); line(x + 3.4, y - 4, x - 2.8, y - 12, .7, "#3b2618");
      g.fillStyle = "#8a6a3e"; g.fillRect(x - 5, y - 24, 10, 6); g.strokeStyle = ink; g.lineWidth = .6; g.strokeRect(x - 5, y - 24, 10, 6);
      soldier(x, y - 22, blue, false); roof(x, y - 28, 15, 6);
    }
    troop(646, 220, 8, 1, blue);
  });
  return files;
}

const browser = await chromium.launch();
const page = await browser.newPage();
const files = await page.evaluate(paint);
await browser.close();
mkdirSync(out, { recursive: true });
for (const [name, url] of Object.entries(files)) {
  const data = Buffer.from(url.split(",")[1], "base64");
  writeFileSync(`${out}/${name}.webp`, data);
  console.log(name, Math.round(data.length / 1024) + " KB");
}
