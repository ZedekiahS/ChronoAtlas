// The brushes shared by the painted battle plans. They run in the page that paints, never in the app.
// The manner is that of an old city plan: seen from the south and above, not to scale.

/** One sheet of paper W by H, painted at S pixels a unit. */
export function kit({ W, H, S, seed, mirror = false }) {
  const ink = "#2e251a";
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
  function gateTower(x, y, w, h = 17, door = true) {
    g.fillStyle = "#00000028"; g.fillRect(x - w / 2 + 3, y - 1, w, 4);
    wallFace(x - w / 2, x + w / 2, y + 1.5, h);
    if (door) { g.fillStyle = "#1f1710"; g.beginPath(); g.moveTo(x - 4.2, y + 1.5); g.lineTo(x - 4.2, y - 7); g.quadraticCurveTo(x, y - 12, x + 4.2, y - 7); g.lineTo(x + 4.2, y + 1.5); g.fill();
    g.fillStyle = "#c2a673"; g.beginPath(); g.moveTo(x - 2.6, y + 1.5); g.lineTo(x - 1.4, y - 6); g.lineTo(x + 1.4, y - 6); g.lineTo(x + 2.6, y + 1.5); g.fill(); }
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

  // ---- the ground of every plan ----
  /** Mottled paper. `green` tints the low ground. */
  function paper([red, green, blue] = [224, 207, 165], tint = 1) {
    const small = document.createElement("canvas");
    small.width = W; small.height = H;
    const c = small.getContext("2d"), data = c.createImageData(W, H);
    for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k += 4) {
      const a = fbm(x / 170, y / 170) - .5, b = fbm(x / 26 + 20, y / 26) - .5, fine = rnd(-4, 4);
      const grass = Math.max(0, fbm(x / 120 + 9, y / 90 + 4) - .48) * 150 * tint;
      data.data[k] = red + a * 44 + b * 17 + fine - grass * .55;
      data.data[k + 1] = green + a * 48 + b * 17 + fine - grass * .16;
      data.data[k + 2] = blue + a * 52 + b * 17 + fine - grass * .4;
      data.data[k + 3] = 255;
    }
    c.putImageData(data, 0, 0);
    g.drawImage(small, 0, 0, W, H);
    for (let k = 0; k < 600; k++) {
      const x = rnd(W), y = rnd(H);
      brush([[x, y], [x + rnd(-6, 6), y + rnd(-2, 2)], [x + rnd(-12, 12), y + rnd(-4, 4)]], .5, "#8a7040", .28);
    }
  }
  /** Open water inside a shape, with its shore line and ripples along `angle`. */
  function water(shape, { deep = "#4f7f88", pale = "#8fb0aa", angle = 0, ripples = 1, shore = true } = {}) {
    const xs = shape.map(p => p[0]), ys = shape.map(p => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    if (shore) { g.save(); g.shadowColor = "#6b5a34"; g.shadowBlur = 16; g.fillStyle = "#b8a878"; poly(shape); g.fill(); g.restore(); }
    g.save(); poly(shape); g.clip();
    const fill = g.createLinearGradient(0, y0, 0, y1);
    fill.addColorStop(0, pale); fill.addColorStop(.5, deep); fill.addColorStop(1, pale);
    g.fillStyle = fill; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let k = 0; k < (x1 - x0) * (y1 - y0) / 9000; k++) wash(rnd(x0, x1), rnd(y0, y1), rnd(40, 110), rnd() < .5 ? "#3d6873" : "#b9cfc0", .2, rnd(10, 26));
    g.strokeStyle = "#345f6a"; g.globalAlpha = shore ? .1 : 0;
    for (const w of [22, 15, 9, 4]) { g.lineWidth = w; poly(shape); g.stroke(); }
    g.globalAlpha = 1;
    for (let k = 0; k < (x1 - x0) * (y1 - y0) / 190 * ripples; k++) {
      const x = rnd(x0, x1), y = rnd(y0, y1), len = rnd(5, 17);
      g.save(); g.translate(x, y); g.rotate(angle + rnd(-.05, .05));
      brush([[-len, 0], [-len / 2, -1.2], [0, .1], [len / 2, 1.1], [len, 0]], rnd(.4, 1), rnd() < .5 ? "#e9efdf" : "#2c5561", rnd(.2, .5));
      g.restore();
    }
    g.restore();
    if (shore) brush([...shape, shape[0]], 1.8, "#3a4a42", .75);
  }
  function road(points, w) {
    const p = curve(points);
    g.save(); g.globalAlpha = .55; g.strokeStyle = "#8a7143"; g.lineWidth = w + 1.8; poly(p, false); g.stroke();
    g.globalAlpha = 1; g.strokeStyle = "#e6d5a9"; g.lineWidth = w; g.stroke(); g.restore();
  }
  function field(x, y, w, h, tilt = 0) {
    g.save(); g.translate(x, y); g.rotate(tilt); g.transform(1, 0, -.25, 1, 0, 0);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const [fx, fy, fw, fh] = [-w / 2 + i * w / 3, -h / 2 + j * h / 2, w / 3 - 2.5, h / 2 - 2.5];
      g.globalAlpha = .42; g.fillStyle = ["#a99b5b", "#8f955f", "#b79c62", "#9c8a55"][Math.floor(rnd(4))]; g.fillRect(fx, fy, fw, fh); g.globalAlpha = 1;
      for (let k = fy + 2.5; k < fy + fh - 1; k += 3) line(fx + 1.5, k, fx + fw - 1.5, k, .4, "#5b4c26", .4);
      line(fx, fy, fx + fw, fy, .7, "#5b4626", .6); line(fx, fy + fh, fx + fw, fy + fh, .7, "#5b4626", .6);
    }
    g.restore();
  }
  /** Round summer crowns, unlike the bare trees of `tree`. */
  function leafy(x, y, h) {
    line(x, y, x + rnd(-1, 1), y - h * .55, h * .09, "#3a2c1d", .9);
    const tone = rnd() < .5 ? ["#4d5f3c", "#66754a", "#839062"] : ["#475a40", "#5d6f4e", "#7d8b63"];
    for (let k = 0; k < 7; k++) {
      g.fillStyle = tone[Math.min(2, Math.floor(k / 2.6))]; g.globalAlpha = .9;
      g.beginPath(); g.ellipse(x + rnd(-.24, .24) * h - k * .012 * h, y - h * (.5 + k * .06) + rnd(-.04, .04) * h, h * rnd(.17, .26), h * rnd(.12, .17), 0, 0, 7); g.fill();
    }
    g.globalAlpha = .5; g.strokeStyle = ink; g.lineWidth = .35; g.beginPath(); g.ellipse(x, y - h * .68, h * .36, h * .27, 0, .3, 2.6); g.stroke(); g.globalAlpha = 1;
  }
  function troop(x, y, cols, rows, color, gap = 4.6) {
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) soldier(x + i * gap + (j % 2) * gap * .4 + rnd(-.4, .4), y + j * gap + rnd(-.4, .4), color, rnd() < .8);
  }
  /** Draws a piece larger or smaller than it was designed, about its own foot. */
  function about(x, y, scale, draw, flip = false) {
    g.save(); g.translate(x, y); g.scale(flip ? -scale : scale, scale); draw(); g.restore();
  }
  function palisade(points, step = 5, h = 9) {
    const path = curve(points, step);
    for (const [x, y] of path) {
      line(x, y + 1, x + rnd(-.6, .6), y - h * rnd(.85, 1.1), 1.7, "#4a3018");
      g.fillStyle = "#c8ab74"; g.fillRect(x - .35, y - h * .8, .5, h * .5);
    }
    for (const t of [.35, .7]) brush(path.map(([x, y]) => [x, y - h * t]), 1.1, "#3b2618", .85);
  }
  /** A fire `h` high, made of several tongues. `lean` is how far the tips are blown sideways. */
  function blaze(x, y, h, lean = 0) {
    wash(x + lean * .4, y - h * .4, h * 1.2, "#ff8a2a", .5);
    const tongues = Array.from({ length: 5 }, (_, i) => ({ dx: (i - 2) * h * .13 + rnd(-.04, .04) * h, k: h * (i === 2 ? 1 : rnd(.45, .85)), bend: rnd(-.16, .16) * h }));
    for (const [color, w, tall, alpha] of [["#a8321a", .17, 1, .8], ["#d9531e", .14, .86, .92], ["#f28a2b", .1, .66, .95], ["#ffc654", .065, .46, .95], ["#fff0b8", .035, .27, .95]]) {
      g.fillStyle = color; g.globalAlpha = alpha;
      for (const { dx, k, bend } of tongues) {
        const [u, t, b] = [x + dx, k * tall, h * w];
        g.beginPath(); g.moveTo(u - b, y);
        g.bezierCurveTo(u - b * 1.7, y - t * .35, u + bend, y - t * .55, u + lean * tall + bend * .4, y - t);
        g.bezierCurveTo(u + b * .4 + bend, y - t * .6, u + b * 1.9, y - t * .34, u + b, y);
        g.quadraticCurveTo(u, y + b * .5, u - b, y); g.fill();
      }
    }
    for (let k = 0; k < 6; k++) { g.fillStyle = rnd() < .5 ? "#ffcf6a" : "#e2571d"; g.globalAlpha = .85; g.beginPath(); g.arc(x + lean * rnd(.6, 1.9) + rnd(-h * .4, h * .4), y - h * rnd(.7, 1.7), rnd(.4, 1.2), 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  /** Smoke drifting from (x, y) along (dx, dy), widening as it goes. */
  function smoke(x, y, dx, dy, r, alpha = .3) {
    for (let k = 0; k < 26; k++) {
      const t = k / 26, spread = r * (.35 + 1.5 * t);
      wash(x + dx * t + rnd(-spread, spread) * .5, y + dy * t + rnd(-spread, spread) * .35, spread * rnd(.6, 1.1), ["#3a332c", "#574c40", "#7b6d5b"][k % 3], alpha * (1 - t * .75), spread * rnd(.45, .7));
    }
  }
  /** A warship seen from the side: planked hull, a fighting deck behind a parapet, oars, and a tower on the great ones. */
  function warship(x, y, w, color, { tower = false, mast = true, oars = true } = {}) {
    const h = w * .13;
    g.fillStyle = "#1c3a4240"; g.beginPath(); g.ellipse(x, y + h * .35, w * .54, h * .5, 0, 0, 7); g.fill();
    if (mast) { line(x + w * .08, y - h, x + w * .08, y - w * .62, w * .016 + .5, "#3b2618", 1); for (const d of [-.4, .42]) { g.strokeStyle = "#3b2618"; g.lineWidth = .35; g.beginPath(); g.moveTo(x + w * .08, y - w * .6); g.lineTo(x + w * d, y - h * 1.1); g.stroke(); } }
    // Hull, with both ends rising.
    g.beginPath(); g.moveTo(x - w * .54, y - h * 1.5); g.quadraticCurveTo(x - w * .42, y - h * .85, x - w * .3, y - h * .8);
    g.lineTo(x + w * .3, y - h * .8); g.quadraticCurveTo(x + w * .43, y - h * .85, x + w * .53, y - h * 1.35);
    g.quadraticCurveTo(x + w * .46, y + h * .1, x + w * .36, y + h * .25); g.lineTo(x - w * .36, y + h * .25); g.quadraticCurveTo(x - w * .47, y + h * .1, x - w * .54, y - h * 1.5); g.closePath();
    const fill = g.createLinearGradient(0, y - h, 0, y + h * .3); fill.addColorStop(0, "#9a6d3f"); fill.addColorStop(1, "#4c321c");
    g.fillStyle = fill; g.fill(); g.strokeStyle = ink; g.lineWidth = Math.max(.6, w * .011); g.stroke();
    g.save(); g.clip(); g.strokeStyle = "#2f1f11"; g.lineWidth = .35; for (const t of [.55, .25, -.05]) { g.beginPath(); g.moveTo(x - w * .5, y - h * t); g.quadraticCurveTo(x, y - h * t + h * .14, x + w * .5, y - h * t); g.stroke(); } g.restore();
    // Parapet with shields.
    const top = y - h * .8;
    g.fillStyle = "#c39e63"; g.fillRect(x - w * .33, top - h * .75, w * .66, h * .75); g.strokeRect(x - w * .33, top - h * .75, w * .66, h * .75);
    const n = Math.max(5, Math.round(w / 7));
    for (let k = 0; k < n; k++) {
      const sx = x - w * .31 + (k + .5) * w * .62 / n;
      g.fillStyle = k % 2 ? color : "#5a3b26"; g.beginPath(); g.ellipse(sx, top - h * .36, w * .24 / n, h * .3, 0, 0, 7); g.fill(); g.lineWidth = .35; g.stroke();
      if (w > 34 && rnd() < .7) soldier(sx + 1, top - h * .72, color, rnd() < .6);
    }
    if (tower) {
      const b = top - h * .75;
      g.fillStyle = "#b08a53"; g.fillRect(x - w * .22, b - h * .9, w * .34, h * .9); g.strokeStyle = ink; g.lineWidth = .6; g.strokeRect(x - w * .22, b - h * .9, w * .34, h * .9);
      g.fillStyle = "#2a1d12"; for (let k = 0; k < 4; k++) g.fillRect(x - w * .19 + k * w * .08, b - h * .62, w * .035, h * .34);
      roof(x - w * .05, b - h * .8, w * .42, h * .75);
    }
    if (oars) for (let k = 0; k < n; k++) line(x - w * .29 + k * w * .58 / n, y - h * .25, x - w * .33 + k * w * .58 / n, y + h * .75, .7, "#5a3b22", .8);
    flag(x - w * .46, y - h * 1.2, w * .32, color); flag(x + w * .47, y - h * 1.1, w * .3, color);
    for (const s of [-1, 1]) brush([[x + s * w * .2, y + h * .6], [x + s * w * .42, y + h * .42], [x + s * w * .62, y + h * .62]], 1, "#eef3e6", .6);
  }
  function cart(x, y, scale = 1, dir = 1) {
    about(x, y, scale, () => {
      g.fillStyle = "#00000030"; g.beginPath(); g.ellipse(2, .6, 11, 1.8, 0, 0, 7); g.fill();
      // An ox, two sacks of grain and a wheel.
      g.fillStyle = "#6b4a30"; g.beginPath(); g.ellipse(9, -4.4, 4.2, 2.3, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(13.4, -5.2, 1.7, 1.3, .4, 0, 7); g.fill();
      g.strokeStyle = "#3b2618"; g.lineWidth = .9; for (const a of [6.6, 8.2, 10.4, 11.8]) { g.beginPath(); g.moveTo(a, -3); g.lineTo(a, .2); g.stroke(); }
      g.lineWidth = .5; g.beginPath(); g.moveTo(13.6, -6.2); g.quadraticCurveTo(14.6, -7.8, 15.6, -7.4); g.stroke();
      line(-7, -3.4, 8, -4.4, 1, "#3b2618", 1);
      g.fillStyle = "#8a6238"; g.fillRect(-8, -5.4, 11, 2.2); g.strokeStyle = ink; g.lineWidth = .5; g.strokeRect(-8, -5.4, 11, 2.2);
      for (const [a, b] of [[-5.4, -6.8], [-1.6, -6.8], [1.4, -6.6], [-3.4, -9.2], [0, -9]]) { g.fillStyle = "#dcc083"; g.beginPath(); g.ellipse(a, b, 2.3, 1.6, 0, 0, 7); g.fill(); g.lineWidth = .4; g.stroke(); }
      g.lineWidth = .9; g.beginPath(); g.arc(-2.6, -2.6, 3, 0, 7); g.stroke(); g.lineWidth = .35;
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; g.beginPath(); g.moveTo(-2.6 + Math.cos(a) * 3, -2.6 + Math.sin(a) * 3); g.lineTo(-2.6 - Math.cos(a) * 3, -2.6 - Math.sin(a) * 3); g.stroke(); }
    }, dir < 0);
  }
  /** A round granary under a straw cap. */
  function granary(x, y, w) {
    g.fillStyle = "#0000002e"; g.beginPath(); g.ellipse(x + w * .12, y, w * .6, w * .13, 0, 0, 7); g.fill();
    const fill = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); fill.addColorStop(0, "#ead59c"); fill.addColorStop(1, "#8f7140");
    g.fillStyle = fill; g.fillRect(x - w * .4, y - w * .5, w * .8, w * .5); g.strokeStyle = ink; g.lineWidth = .6; g.strokeRect(x - w * .4, y - w * .5, w * .8, w * .5);
    for (const t of [.15, .3]) line(x - w * .4, y - w * t, x + w * .4, y - w * t, .6, "#5b4626", .7);
    g.beginPath(); g.moveTo(x - w * .54, y - w * .46); g.quadraticCurveTo(x - w * .2, y - w * .68, x, y - w * .98); g.quadraticCurveTo(x + w * .2, y - w * .68, x + w * .54, y - w * .46); g.closePath();
    g.fillStyle = "#b8944f"; g.fill(); g.stroke();
    for (let k = -4; k <= 4; k++) line(x + k * w * .02, y - w * .92, x + k * w * .12, y - w * .48, .4, "#5b4626", .6);
  }
  /** Bare rock between a crest and a foot line, standing in columns. `lit` is the side the light comes from, `haze` sets it further off. */
  function cliff(crest, foot, { lit = -1, pines = 1, rim = pines, crown = 26, haze = 0 } = {}) {
    const [top, low] = [curve(crest, 4), curve(foot, 4)];
    const n = top.length - 1, phase = rnd(60);
    top.forEach((p, i) => { p[1] += (noise(phase + i * .16, 2) - .5) * 30 + (noise(phase + i * .7, 8) - .5) * 11; });
    const spot = (u, t) => {
      const [x, y] = top[Math.round(Math.min(1, Math.max(0, u)) * n)], [a, b] = low[Math.round(Math.min(1, Math.max(0, u)) * (low.length - 1))];
      return [x + (a - x) * t, y + (b - y) * t];
    };
    const steps = Array.from({ length: 27 }, (_, i) => i / 26);
    const side = (u, seed) => steps.map(t => { const [x, y] = spot(u, t); return [x + (noise(phase + seed, t * 9) - .5) * 24 * Math.min(1, t * 8), y]; });
    const edges = [side(0, 1), side(1, 5)];
    const shape = [...top, ...edges[1].slice(1), ...[...low].reverse().slice(1), ...[...edges[0]].reverse().slice(1)];
    const ys = shape.map(p => p[1]), xs = shape.map(p => p[0]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], area = (x1 - x0) * (y1 - y0);
    g.save(); poly(shape); g.clip();
    let fill = g.createLinearGradient(0, y0, 0, y1);
    fill.addColorStop(0, "#a79c7c"); fill.addColorStop(.6, "#b5a57e"); fill.addColorStop(1, "#cdbb8e");
    g.fillStyle = fill; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    // Columns, each with a pale face, a dark face and a cleft beside the next.
    const cuts = [0];
    while (cuts.at(-1) < 1) cuts.push(cuts.at(-1) + rnd(20, 62) / (x1 - x0));
    const cleft = cuts.map((u, i) => steps.map(t => { const [x, y] = spot(u, t); return [x + (noise(phase + i * 7, t * 5) - .5) * 52 + (noise(phase + i * 3, t * 19) - .5) * 12, y]; }));
    for (let i = 0; i < cleft.length - 1; i++) {
      const [a, b] = lit < 0 ? [cleft[i], cleft[i + 1]] : [cleft[i + 1], cleft[i]], from = rnd(.1, .5), till = rnd(.5, 1.5);
      // The dark face narrows downwards, and on some columns it dies out.
      const mid = steps.map((t, k) => { const m = Math.min(1, from + t / till * (1 - from) + (noise(phase + i * 11, t * 11) - .5) * .4 * (1 - t * .5)); return [a[k][0] + (b[k][0] - a[k][0]) * m, a[k][1] + (b[k][1] - a[k][1]) * m]; });
      g.globalAlpha = rnd(.12, .42); g.fillStyle = "#ead9ab"; poly([...a, ...[...mid].reverse()]); g.fill();
      g.globalAlpha = rnd(.4, .72); g.fillStyle = ["#5f6a56", "#726c54", "#556455"][i % 3]; poly([...mid, ...[...b].reverse()]); g.fill(); g.globalAlpha = 1;
      // The dark face is hatched down its length.
      for (let k = 0; k < 46; k++) {
        const r = Math.floor(rnd(24)), w = rnd(), x = mid[r][0] + (b[r][0] - mid[r][0]) * w, y = mid[r][1] + (b[r][1] - mid[r][1]) * w, len = rnd(8, 26);
        brush([[x, y], [x + rnd(-2, 2), y + len * .5], [x + rnd(-3, 3), y + len]], rnd(.6, 1.8), "#2f362f", rnd(.2, .45), 1);
      }
      // Ledges step across the column.
      for (let k = 0; k < 3; k++) {
        const r = Math.floor(rnd(2, 24)), [p, q, m] = [a[r], b[r], mid[r]];
        const way = [p, [(p[0] + m[0]) / 2, m[1] + rnd(0, 5)], [m[0], m[1] + rnd(3, 9)], [(q[0] + m[0]) / 2, m[1] + rnd(0, 4)], q];
        brush(way.map(([x, y]) => [x, y - 2]), 3.2, "#f3e5bc", .5, 1); brush(way, rnd(1, 2), "#33342b", .6, 1);
      }
      brush(mid.slice(0, Math.floor(rnd(12, 26))), rnd(.8, 1.6), "#3a392e", .5, 1.4);
      brush(b.slice(0, Math.floor(rnd(16, 27))), rnd(1.6, 3.4), "#26281f", .72, 1.6);
    }
    for (let k = 0; k < area / 130; k++) { const [x, y] = spot(rnd(), rnd() ** .8); wash(x, y, rnd(2, 7), rnd() < .5 ? "#3f4a3c" : "#e8d6a6", .22, rnd(1, 4)); }
    for (let k = 0; k < low.length; k += 9) wash(low[k][0], low[k][1], 70, "#dccba3", .5, 34);
    if (haze) { fill = g.createLinearGradient(0, y0, 0, y1); fill.addColorStop(0, "#d6cda9"); fill.addColorStop(1, "#e2d4ab"); g.globalAlpha = haze; g.fillStyle = fill; g.fillRect(x0, y0, x1 - x0, y1 - y0); }
    g.restore();
    for (const edge of edges) brush(edge, 1.8, "#2b2a22", .8 - haze, .8);
    brush(top, 2.6, "#2b2a22", .9 - haze, .8);
    g.save(); g.globalAlpha = 1;
    for (let k = 0; k < n / 3 * rim; k++) { const [x, y] = spot(rnd(), 0); tree(x, y + rnd(1, 5), rnd(crown * .6, crown), true); }
    for (let k = 0; k < n / 6 * pines; k++) { const [x, y] = spot(rnd(.03, .97), rnd(.1, .85)); tree(x, y, rnd(crown * .4, crown * .7), true); }
    g.restore();
  }
  /** A plank road on posts let into the rock. */
  function gallery(points, w = 9) {
    const path = curve(points, 7);
    path.forEach(([x, y], i) => { line(x, y + w * .3, x + rnd(-1, 1), y + w * 1.9, 1.5, "#4a3018"); if (i % 2) line(x, y + w * .5, x + 6, y + w * 1.7, .9, "#4a3018"); });
    g.strokeStyle = "#3b2618"; g.lineWidth = w + 1.4; poly(path, false); g.stroke();
    g.strokeStyle = "#c39e63"; g.lineWidth = w; g.stroke();
    path.forEach(([x, y]) => line(x, y - w * .5, x + .5, y + w * .5, .8, "#5a3b22", .8));
    for (const [x, y] of path.filter((_, i) => i % 3 === 0)) line(x, y + w * .4, x, y - w * .35, 1.1, "#3b2618");
  }
  /** Someone in a long robe, without arms. */
  function person(x, y, color, { bundle = false, small = 1 } = {}) {
    about(x, y, small, () => {
      g.fillStyle = "#00000033"; g.beginPath(); g.ellipse(.6, 0, 2.2, .7, 0, 0, 7); g.fill();
      g.fillStyle = color; g.beginPath(); g.moveTo(-2, 0); g.quadraticCurveTo(-1.5, -3.4, -1.1, -5.2); g.lineTo(1.1, -5.2); g.quadraticCurveTo(1.6, -3.2, 2.1, 0); g.closePath(); g.fill();
      g.strokeStyle = "#1f150d"; g.lineWidth = .3; g.stroke();
      line(-1, -3.6, 1.5, -3.4, .5, "#2a1e13", .7);
      g.fillStyle = "#d7b58a"; g.beginPath(); g.arc(0, -6.1, .95, 0, 7); g.fill();
      g.fillStyle = "#2a221b"; g.beginPath(); g.arc(0, -6.5, 1.05, Math.PI, 0); g.fill(); g.fillRect(-.4, -8, .8, 1.2);
      if (bundle) { line(-3.6, -5.6, 3.4, -5, .5, "#4a3018"); g.fillStyle = "#a98c55"; g.beginPath(); g.arc(-3.4, -4.2, 1.5, 0, 7); g.arc(3.4, -3.7, 1.4, 0, 7); g.fill(); }
    });
  }
  function lookout(x, y, color, h = 26) {
    for (const d of [-1, 1]) line(x + d * h * .2, y, x + d * h * .12, y - h * .72, 1.5, "#3b2618", 1);
    for (const t of [.2, .42]) { line(x - h * .18, y - h * t, x + h * .15, y - h * (t + .2), .8, "#3b2618"); line(x + h * .18, y - h * t, x - h * .15, y - h * (t + .2), .8, "#3b2618"); }
    g.fillStyle = "#8a6a3e"; g.fillRect(x - h * .2, y - h * .9, h * .4, h * .2); g.strokeStyle = ink; g.lineWidth = .6; g.strokeRect(x - h * .2, y - h * .9, h * .4, h * .2);
    soldier(x, y - h * .82, color, false); roof(x, y - h * 1.08, h * .6, h * .22);
  }

  const red = "#b03a25", blue = "#2d659a", green = "#2f7a5f", gold = "#c58f26", violet = "#6d4f9c";
  const files = {};
  const keep = (name, sheet, quality = .82) => {
    let canvas = sheet;
    if (mirror) { canvas = document.createElement("canvas"); canvas.width = sheet.width; canvas.height = sheet.height; const c = canvas.getContext("2d"); c.translate(canvas.width, 0); c.scale(-1, 1); c.drawImage(sheet, 0, 0); }
    files[name] = canvas.toDataURL("image/webp", quality);
  };
  /** A clear sheet over the ground, cut to its own box. */
  const layer = (name, x, y, w, h, draw) => { const canvas = sheet(x, y, w, h); draw(); keep(name, canvas, name === "blaze" ? .6 : .82); };
  return {
    get g() { return g; }, W, H, ink, red, blue, green, gold, violet, files, keep, layer, sheet, rnd, noise, fbm, poly, brush, line, wash, curve,
    roof, hall, house, tree, leafy, ridge, river, water, road, field, paper, wallFace, crenels, gateTower, flag, soldier, troop, horse, tent, fire,
    palisade, blaze, smoke, warship, cart, granary, lookout, cliff, gallery, person, scaled: about,
  };
}
