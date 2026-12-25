// The five battle plans. Each function runs in a page with the kit and returns files by name.
// Placement follows the sources where they give any, see src/reader/scenes.ts. The rest is composition.
export const size = { W: 1200, H: 760 };

/** 赤壁: the north bank with Cao's camp and fleet, the south bank in the foreground. */
export function river(k) {
  const { W, red, green, rnd, curve } = k;
  const base = k.sheet();
  k.paper();
  k.ridge(210, 92, 560, 78, "#7b9282", [[.2, .22, .7], [.45, .22, 1], [.74, .24, .75]]);
  k.ridge(690, 84, 620, 70, "#839887", [[.16, .2, .8], [.42, .24, .7], [.7, .22, 1], [.9, .12, .5]]);
  k.ridge(1080, 96, 440, 84, "#758e7d", [[.25, .24, .9], [.6, .28, 1]]);
  const north = curve([[-20, 214], [130, 226], [300, 212], [470, 230], [640, 218], [820, 232], [1000, 216], [1220, 228]], 14);
  const south = curve([[-20, 628], [120, 606], [260, 622], [420, 604], [600, 616], [760, 598], [900, 560], [1040, 540], [1220, 552]], 14);
  k.water([...north, ...[...south].reverse()], { angle: -.03 });
  for (let n = 0; n < 95; n++) { const x = rnd(W); k.tree(x, rnd(92, 122), rnd(13, 24), rnd() < .6); }
  // The camp on the north bank: tents behind a palisade, banners toward the river.
  for (const [y, from, shift] of [[136, 120, 0], [160, 96, 24], [184, 128, 8]]) for (let x = from; x < 1090; x += 58) if (rnd() < .94) k.tent(x + shift + rnd(-7, 7), y + rnd(-3, 3), rnd(28, 36), "#e6cf9b", red);
  for (let x = 90; x < 1110; x += 74) { k.flag(x + rnd(-8, 8), 190 + rnd(-4, 4), 33, red); k.scaled(x + 20, 205, 1.35, () => k.troop(0, 0, 5, 1, red)); }
  for (const x of [66, 560, 1130]) k.lookout(x, 202, red, 42);
  k.palisade([[40, 214], [300, 208], [600, 215], [900, 218], [1160, 214]], 5.4, 11);
  // Bow to stern along the shore, two lines deep.
  for (const [y, w, from] of [[262, 82, 70], [308, 98, 104]]) for (let x = from, i = 0; x < 1130; x += w * 1.05, i++) k.warship(x, y + Math.sin(i * 1.7) * 3, w, red, { tower: i % 3 === 1 && y > 290, mast: i % 2 === 0 });
  // The south bank: the red cliff on the right, Zhou Yu's camp on the left.
  k.ridge(1010, 640, 520, 128, "#a3664a", [[.2, .2, .55], [.42, .22, 1], [.66, .22, .86], [.86, .16, .6]]);
  for (let n = 0; n < 34; n++) k.tree(rnd(800, 1190), rnd(640, 690), rnd(20, 34), true);
  for (const [x, y, w] of [[126, 678, 50], [196, 662, 44], [264, 682, 52], [342, 664, 46], [418, 684, 50], [492, 664, 44], [160, 726, 54], [306, 730, 54], [462, 732, 54]]) k.tent(x, y, w, "#e6d3a4", green);
  for (const x of [92, 230, 378, 530]) k.flag(x, 664, 46, green);
  for (const [x, y] of [[214, 706], [364, 708], [520, 700]]) k.scaled(x, y, 1.7, () => k.troop(0, 0, 7, 2, green));
  k.palisade([[50, 652], [250, 646], [450, 640], [590, 644]], 6, 13);
  for (let n = 0; n < 26; n++) k.tree(rnd(590, 790), rnd(650, 740), rnd(22, 36), rnd() < .45);
  for (const [x, w] of [[140, 104], [262, 96], [380, 112], [506, 98], [628, 90]]) k.warship(x, 588 + rnd(-4, 4), w, green, { tower: w > 108, mast: w < 100 });
  k.keep("ground", base, .76);

  // A small boat under a dry-reed load. The cloth hides it, the banners pass it off as a surrender.
  const fireboat = (x, y, w, sail) => {
    k.warship(x, y, w, green, { mast: sail, oars: !sail });
    const g = k.g, h = w * .13;
    g.beginPath(); g.moveTo(x - w * .36, y - h * .7); g.quadraticCurveTo(x - w * .3, y - h * 2.9, x, y - h * 3); g.quadraticCurveTo(x + w * .3, y - h * 2.9, x + w * .36, y - h * .7); g.closePath();
    const fill = g.createLinearGradient(0, y - h * 3, 0, y - h); fill.addColorStop(0, "#d0563a"); fill.addColorStop(1, "#8e2a1a"); g.fillStyle = fill; g.fill(); g.strokeStyle = k.ink; g.lineWidth = .7; g.stroke();
    for (const t of [-.18, .02, .2]) k.line(x + w * t, y - h * 2.8, x + w * t * 1.25, y - h * .8, .6, "#5e1a10", .7);
    if (sail) {
      g.beginPath(); g.moveTo(x + w * .08, y - w * .92); g.quadraticCurveTo(x - w * .34, y - w * .78, x - w * .28, y - w * .42); g.lineTo(x + w * .1, y - w * .42); g.closePath();
      g.fillStyle = "#ead9ae"; g.fill(); g.stroke(); for (const t of [.52, .63, .74]) k.line(x - w * .27, y - w * t, x + w * .09, y - w * (t + .01), .5, "#6b4a2b", .7);
      k.line(x + w * .08, y - h, x + w * .08, y - w * .95, 1.2, "#3b2618", 1);
    }
  };
  k.layer("moored", 640, 500, 300, 110, () => { for (const [x, y] of [[700, 576], [764, 566], [828, 556], [886, 540]]) fireboat(x, y, 52, false); });
  k.layer("letter", 560, 390, 110, 80, () => { k.warship(612, 446, 62, green, { mast: false }); });
  k.layer("sail", 300, 280, 620, 220, () => {
    // The ten in front, the lighter boats that will take the crews off behind them.
    for (const [x, y] of [[392, 396], [506, 384], [624, 378], [742, 384], [858, 396]]) { fireboat(x, y, 58, true); k.blaze(x - 6, y - 14, rnd(30, 42), -rnd(10, 18)); }
    for (const [x, y] of [[336, 440], [450, 430], [566, 424], [684, 428], [800, 436]]) { fireboat(x, y, 64, true); k.blaze(x - 6, y - 16, rnd(26, 38), -rnd(10, 18)); }
    for (const [x, y] of [[392, 486], [508, 480], [626, 478], [744, 484]]) k.warship(x, y, 38, green, { mast: false });
  });
  k.layer("blaze", 0, 0, 1200, 360, () => {
    // The wind is from the southeast, so everything leans to the northwest.
    for (let x = 60; x < 1150; x += 130) k.smoke(x + 60, 270, -190, -270, 58, .34);
    for (const [y, w, from] of [[262, 82, 70], [308, 98, 104]]) for (let x = from; x < 1130; x += w * 1.05) { k.blaze(x - 14, y - 6, rnd(44, 74), -rnd(16, 30)); if (rnd() < .75) k.blaze(x + 22, y - 5, rnd(28, 50), -rnd(10, 20)); }
    for (let x = 110; x < 1100; x += 64) if (rnd() < .72) k.blaze(x, 190 + rnd(-32, 8), rnd(28, 54), -rnd(10, 22));
  });
  return k.files;
}

/** 江陵: the wall across the top, the ditch before it, the field below. */
export function siege(k) {
  const { W, red, green, rnd, curve } = k;
  const base = k.sheet();
  k.paper([218, 200, 156]);
  // Roofs inside the city, seen over the wall.
  { const g = k.g; g.fillStyle = "#d3bd8a"; g.fillRect(70, 0, 1060, 150); }
  for (let y = 26; y < 150; y += 19) for (let x = 84; x < 1120; x += 26) if (rnd() < .86) k.house(x + rnd(-3, 3), y + rnd(-2, 2), rnd(21, 27));
  k.hall(420, 86, 92, 2); k.hall(820, 92, 74, 2); k.hall(250, 116, 52); k.hall(1000, 116, 52);
  for (let n = 0; n < 22; n++) k.leafy(rnd(80, 1120), rnd(40, 150), rnd(18, 28));
  k.scaled(0, 236, 1, () => k.wallFace(30, 1170, 0, 74));
  // Men along the wall walk.
  for (let x = 60; x < 1150; x += 27) if (Math.abs(x - 600) > 70) k.scaled(x + rnd(-6, 6), 164, 1.9, () => k.soldier(0, 0, red));
  for (let x = 90; x < 1150; x += 92) if (Math.abs(x - 600) > 80) k.flag(x, 166, 48, red);
  for (const x of [48, 330, 870, 1152]) k.scaled(x, 236, 3.4, () => k.gateTower(0, 0, 24, 23, false));
  k.scaled(600, 238, 4.6, () => k.gateTower(0, 0, 30, 18));
  k.road([[600, 244], [602, 330], [612, 420], [640, 540], [660, 780]], 22);
  // The ditch, dry-banked and steep.
  const mid = curve([[-20, 330], [180, 322], [380, 336], [600, 326], [820, 338], [1020, 324], [1220, 334]], 14);
  k.water([...mid.map(([x, y]) => [x, y - 15 - 4 * Math.sin(x / 50)]), ...[...mid].reverse().map(([x, y]) => [x, y + 15 + 4 * Math.sin(x / 70)])], { pale: "#7f9c94", deep: "#52777a" });
  for (let x = 4; x < W; x += 11) { k.line(x, 306 + rnd(-3, 3), x + rnd(-3, 3), 296 + rnd(-3, 3), 1, "#6e5732", .6); k.line(x, 352 + rnd(-3, 3), x + rnd(-3, 3), 364 + rnd(-4, 4), 1.2, "#6e5732", .6); }
  for (const [x, y, w, h] of [[150, 470, 210, 96], [1060, 450, 200, 90], [130, 660, 220, 100], [1080, 650, 210, 100]]) k.field(x, y, w, h, rnd(-.08, .08));
  for (let n = 0; n < 66; n++) { const x = rnd(W), y = rnd(400, 755); if (Math.abs(x - 620) > 340) k.tree(x, y, rnd(20, 36), rnd() < .2); }
  for (let n = 0; n < 260; n++) { const x = rnd(W), y = rnd(380, 750); k.brush([[x, y], [x + 1.5, y - 3], [x + rnd(-2, 4), y - rnd(5, 9)]], .8, "#6f7340", .5); }
  // Zhou Yu's banners arriving at the lower edge.
  for (let x = 330; x < 930; x += 66) { k.flag(x, 736, 52, green); k.scaled(x + 12, 744, 2, () => k.troop(0, 0, 5, 2, green)); }
  k.keep("ground", base, .76);

  const [cx, cy] = [640, 540];
  const ring = Array.from({ length: 204 }, (_, i) => {
    const a = i / 68 * Math.PI * 2 + (i % 3) * .05, r = 1 + (Math.floor(i / 68)) * .15 + rnd(-.03, .03);
    return [cx + Math.cos(a) * 178 * r, cy + Math.sin(a) * 82 * r];
  }).sort((a, b) => a[1] - b[1]);
  const flags = [[455, 540], [530, 462], [748, 462], [836, 545], [560, 640], [722, 640]];
  k.layer("ring", 380, 400, 520, 270, () => {
    k.wash(cx, cy, 200, "#a98c55", .5, 90);
    const all = [...ring.map(([x, y]) => [y, () => k.scaled(x, y, 2.1, () => k.soldier(0, 0, green), x > cx)]), ...flags.map(([x, y]) => [y, () => k.flag(x, y, 56, green)])];
    // Niu Jin's few, back to back round their banner.
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, r = rnd(.35, 1); const [x, y] = [cx + Math.cos(a) * 56 * r, cy + Math.sin(a) * 24 * r]; all.push([y, () => k.scaled(x, y, 2.1, () => k.soldier(0, 0, red), x < cx)]); }
    all.push([cy + 2, () => k.flag(cx, cy + 2, 62, red)]);
    all.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
  });
  k.layer("ride", 540, 230, 190, 300, () => {
    // Out of the gate, straight over the ditch, into the ring.
    const way = curve([[602, 262], [604, 310], [612, 350], [622, 400], [632, 446], [636, 486]], 4);
    for (let i = 0; i < 15; i++) { const [x, y] = way[Math.round((i + .4) / 15 * (way.length - 1))]; k.wash(x, y, 24, "#cdb27a", .5, 9); for (const dx of i % 2 ? [-13, 13] : [0]) k.scaled(x + dx + rnd(-3, 3), y + rnd(-2, 2), 2, () => k.horse(0, 0, red)); if (i % 5 === 3) k.flag(x - 6, y - 8, 46, red); }
  });
  return k.files;
}

/** 猇亭: Shu's camps strung along the hills south of the river, seen from Lu Xun's bank in the north.
 *  Painted with the gorge on the left and turned round when kept, since the west lies to the right from there. */
export function camps(k) {
  const { W, gold, green, rnd, curve } = k;
  const base = k.sheet();
  k.paper([214, 205, 158], 1.7);
  k.ridge(170, 150, 520, 138, "#668a72", [[.18, .2, .7], [.42, .2, 1], [.7, .24, .85]]);
  k.ridge(560, 140, 560, 126, "#6f9079", [[.16, .2, .8], [.42, .2, 1], [.68, .2, .75], [.88, .12, .5]]);
  k.ridge(960, 156, 560, 132, "#62866e", [[.2, .22, 1], [.5, .2, .8], [.78, .22, .9]]);
  k.ridge(330, 250, 620, 120, "#5d8168", [[.14, .16, .6], [.4, .22, 1], [.72, .2, .8]]);
  k.ridge(850, 262, 680, 124, "#688b70", [[.18, .2, .9], [.46, .2, .7], [.72, .2, 1], [.92, .1, .5]]);
  // The river comes out of the gorge on the left.
  k.river([[-30, 470], [120, 520], [300, 566], [480, 560], [680, 590], [880, 640], [1060, 650], [1240, 700]], t => 74 + t * 34);
  const sites = [[92, 384], [204, 338], [318, 392], [432, 344], [548, 404], [664, 356], [778, 420], [890, 372], [1006, 442], [1116, 396]];
  k.road(sites.map(([x, y]) => [x, y + 16]), 6);
  for (let n = 0; n < 420; n++) {
    const x = rnd(W), y = rnd(196, 520);
    const bank = 470 + x * .15;
    if (y < bank - 26 && sites.every(([u, v]) => Math.hypot((u - x) / 60, (v - y + 14) / 36) > 1)) k.leafy(x, y, rnd(17, 31));
  }
  sites.forEach(([x, y], i) => {
    k.wash(x, y, 64, "#d9c28c", .95, 30);
    const loop = Array.from({ length: 25 }, (_, j) => { const a = j / 24 * Math.PI * 2; return [x + Math.cos(a) * 50, y + Math.sin(a) * 24]; });
    k.palisade(loop.slice(12), 6, 11);
    for (const [dx, dy, w] of [[-24, -6, 27], [8, -9, 27], [27, 3, 25], [-8, 8, 30]]) k.tent(x + dx, y + dy, w, "#ecd79c", gold);
    k.flag(x - 38, y + 4, 36, gold); k.flag(x + 36, y - 6, 34, gold);
    k.scaled(x + 8, y + 15, 1.35, () => k.troop(0, 0, 5, 1, gold));
    k.palisade(loop.slice(0, 13), 6, 11);
    if (i % 3 === 1) k.lookout(x + 48, y + 4, gold, 40);
  });
  // Lu Xun's side of the water.
  for (const [x, y, w] of [[840, 716, 50], [918, 730, 54], [1000, 742, 52]]) k.tent(x, y, w, "#e6d3a4", green);
  for (const x of [800, 880, 960, 1040]) k.flag(x, 722, 46, green);
  for (let n = 0; n < 60; n++) { const x = rnd(0, 780); k.leafy(x, 640 + rnd(20, 118) + x * .02, rnd(24, 40)); }
  for (const [x, y, w] of [[676, 604, 92], [800, 632, 104], [930, 654, 96], [1060, 668, 104]]) k.warship(x, y, w, green, { tower: w > 100, mast: w < 100 });
  k.keep("ground", base, .76);

  k.layer("assault", 60, 380, 1120, 220, () => {
    for (const [x, y] of [[150, 450], [330, 480], [560, 496], [786, 512], [1010, 532]]) {
      for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) {
        const [u, v] = [x - 46 + i * 11 + rnd(-2, 2) + j * 4, y - 14 + j * 13 + rnd(-2, 2)];
        k.scaled(u, v, 1.8, () => k.soldier(0, 0, green, false));
        // A bundle of thatch each.
        k.line(u + 3, v - 6, u + 6, v - 17, 1.8, "#a5813f", 1); if ((i + j) % 3 === 0) k.blaze(u + 6, v - 16, 9, -2);
      }
      k.flag(x - 56, y + 8, 44, green);
    }
  });
  k.layer("blaze", 0, 0, 1200, 460, () => {
    for (const [x, y] of sites) k.smoke(x, y - 20, -70, -200, 46, .34);
    for (const [x, y] of sites) { for (let n = 0; n < 6; n++) k.blaze(x + rnd(-42, 42), y + rnd(-14, 14), rnd(26, 56), -rnd(4, 14)); for (let n = 0; n < 3; n++) k.blaze(x + rnd(-66, 66), y - rnd(16, 40), rnd(18, 32), -rnd(3, 9)); }
  });
  return k.files;
}

/** 官渡 and 乌巢: the grain camp in the north, Yuan's camp before Cao's in the south. */
export function granaries(k) {
  const { W, red, violet, rnd } = k;
  const base = k.sheet();
  k.paper([222, 204, 160]);
  // The marsh the grain camp is named for.
  k.water(k.curve([[948, 110], [1010, 74], [1092, 70], [1158, 100], [1186, 150], [1150, 204], [1080, 222], [1002, 204], [952, 160], [948, 110]], 8), { pale: "#9db5a2", deep: "#6e938d" });
  for (let n = 0; n < 150; n++) { const a = rnd(Math.PI * 2), x = 1072 + Math.cos(a) * rnd(104, 146), y = 148 + Math.sin(a) * rnd(62, 88); k.brush([[x, y], [x + 1, y - 6], [x + rnd(-4, 5), y - rnd(11, 19)]], 1, "#6d7a42", .8); }
  k.road([[1210, 20], [1010, 44], [860, 96], [780, 146]], 11);
  k.road([[760, 190], [700, 260], [620, 320], [560, 400]], 11);
  k.road([[700, 660], [900, 590], [1010, 430], [960, 290], [860, 200]], 7);
  k.road([[-10, 300], [180, 330], [330, 380]], 8);
  for (const [x, y, w, h] of [[130, 130, 190, 90], [360, 90, 170, 80], [120, 480, 190, 100], [1080, 560, 190, 96], [860, 480, 120, 60], [1060, 330, 130, 66], [960, 700, 200, 84], [90, 680, 150, 80]]) k.field(x, y, w, h, rnd(-.1, .1));
  for (let n = 0; n < 20; n++) { const [x, y] = [[250, 200], [150, 590], [1110, 440], [470, 150]][n % 4]; k.house(x + rnd(-46, 46), y + rnd(-18, 18), rnd(20, 28)); }
  const camp = (cx, cy, rx, ry, color, tents) => {
    k.wash(cx, cy, rx * 1.12, "#cbb27a", .9, ry * 1.2);
    const loop = Array.from({ length: 41 }, (_, j) => { const a = j / 40 * Math.PI * 2; return [cx + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .6 * rx, cy + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .6 * ry]; });
    k.palisade(loop.slice(20), 6, 14); tents(); k.palisade(loop.slice(0, 21), 6, 14);
  };
  camp(790, 152, 128, 56, violet, () => {
    for (const [x, y, w] of [[704, 142, 36], [744, 130, 36], [790, 126, 36], [838, 132, 36], [882, 148, 36], [716, 176, 40], [762, 170, 40], [812, 172, 40], [862, 180, 40]]) k.granary(x, y, w);
    k.tent(786, 196, 38, "#e6d3a4", violet); for (const x of [684, 736, 852, 906]) k.flag(x, 176, 44, violet);
    k.scaled(720, 194, 1.7, () => k.troop(0, 0, 5, 1, violet)); k.scaled(828, 198, 1.7, () => k.troop(0, 0, 5, 1, violet));
  });
  camp(480, 392, 250, 72, violet, () => {
    for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) if (!(j === 1 && i === 4)) k.tent(276 + i * 51 + j * 9, 358 + j * 34, 40, "#e8d6a6", violet);
    k.tent(484, 404, 74, "#d9c08a", violet); k.flag(444, 404, 62, violet, 30); k.flag(526, 404, 62, violet, 30);
    for (const x of [252, 340, 620, 712]) k.flag(x, 392, 50, violet);
    for (const [x, y] of [[300, 440], [420, 444], [560, 444], [640, 432]]) k.scaled(x, y, 1.8, () => k.troop(0, 0, 7, 2, violet));
  });
  // The earth mounds and archery towers Yuan raised against the other camp.
  for (const x of [270, 420, 570, 700]) {
    const g = k.g; g.beginPath(); g.moveTo(x - 40, 502); g.quadraticCurveTo(x - 20, 474, x, 472); g.quadraticCurveTo(x + 22, 474, x + 42, 502); g.closePath();
    const fill = g.createLinearGradient(x - 40, 0, x + 40, 0); fill.addColorStop(0, "#cfb179"); fill.addColorStop(1, "#80683f"); g.fillStyle = fill; g.fill(); g.strokeStyle = k.ink; g.lineWidth = 1; g.stroke();
    k.lookout(x, 478, violet, 44);
  }
  // Trampled ground between the lines.
  for (let n = 0; n < 70; n++) k.wash(rnd(200, 780), rnd(510, 560), rnd(8, 26), "#96794a", .25, rnd(3, 8));
  camp(470, 640, 220, 60, red, () => {
    for (let j = 0; j < 2; j++) for (let i = 0; i < 8; i++) if (i !== 4 || j) k.tent(290 + i * 50 + j * 12, 622 + j * 40, 40, "#ead9aa", red);
    k.tent(482, 646, 62, "#dcc48e", red); k.flag(446, 648, 58, red, 28); k.flag(518, 648, 58, red, 28);
    for (const x of [272, 372, 590, 676]) k.flag(x, 640, 48, red);
    k.scaled(300, 690, 1.8, () => k.troop(0, 0, 7, 1, red)); k.scaled(560, 690, 1.8, () => k.troop(0, 0, 7, 1, red));
  });
  for (const x of [266, 680]) k.lookout(x, 604, red, 44);
  for (let n = 0; n < 130; n++) {
    const x = rnd(W), y = rnd(30, 750);
    const off = (cx, cy, rx, ry) => Math.hypot((x - cx) / rx, (y - cy) / ry) > 1;
    if (off(790, 140, 180, 100) && off(480, 440, 330, 180) && off(470, 640, 290, 120) && off(1072, 148, 160, 100) && k.noise(x / 80, y / 80) > .42) k.tree(x, y, rnd(20, 36), rnd() < .25);
  }
  k.keep("ground", base, .76);

  k.layer("grain", 850, 0, 350, 120, () => { for (const [x, y] of [[884, 90], [930, 72], [982, 56], [1038, 42], [1096, 34], [1156, 26]]) { k.cart(x, y + 8, 1.75, -1); k.scaled(x + 26, y + 12, 1.7, () => k.soldier(0, 0, violet)); } });
  const column = (points, count, color, dir) => { const way = k.curve(points, 4); for (let i = 0; i < count; i++) { const [x, y] = way[Math.round((i + .5) / count * (way.length - 1))]; k.wash(x, y, 20, "#cdb27a", .4, 7); k.scaled(x, y, 1.9, () => k.horse(0, 0, color, dir)); if (i % 4 === 1) k.flag(x - 5, y - 8, 44, color); } };
  k.layer("march", 680, 210, 380, 470, () => column([[710, 660], [890, 600], [1000, 450], [964, 300], [880, 226]], 17, red, 1));
  k.layer("attack", 640, 60, 340, 220, () => {
    column([[950, 236], [884, 248], [810, 250], [730, 240], [670, 214]], 11, red, -1);
    for (const [x, y] of [[700, 228], [780, 236], [860, 230]]) k.scaled(x, y, 1.8, () => k.troop(0, 0, 6, 1, red));
  });
  k.layer("riders", 600, 200, 180, 140, () => column([[630, 316], [676, 276], [716, 246], [744, 222]], 8, violet, 1));
  k.layer("assault", 270, 500, 460, 100, () => {
    for (let i = 0; i < 6; i++) { k.scaled(300 + i * 68, 548 + (i % 2) * 8, 1.9, () => k.troop(0, 0, 6, 3, violet)); k.flag(296 + i * 68, 556, 50, violet); }
  });
  k.layer("blaze", 540, 0, 460, 220, () => {
    for (const x of [700, 770, 850]) k.smoke(x, 150, -60, -160, 50, .36);
    for (const [x, y] of [[704, 142], [744, 130], [790, 126], [838, 132], [882, 148], [716, 176], [762, 170], [812, 172], [862, 180]]) { k.blaze(x, y - 6, rnd(44, 70), -rnd(6, 16)); k.blaze(x + rnd(-14, 14), y + 2, rnd(22, 36), -rnd(3, 9)); }
  });
  return k.files;
}

/** 樊城: the wall standing out of the flood by a few courses, 襄阳 over the river in the south. */
export function flood(k) {
  const { W, red, gold, rnd } = k;
  const base = k.sheet();
  k.paper([206, 200, 160], 1.4);
  k.ridge(180, 96, 520, 74, "#7a9086", [[.2, .22, .7], [.5, .24, 1], [.8, .2, .6]]);
  k.ridge(640, 86, 560, 60, "#879a90", [[.2, .24, 1], [.5, .2, .6], [.78, .22, .9]]);
  k.ridge(1040, 100, 480, 80, "#74897f", [[.3, .28, 1], [.7, .24, .8]]);
  // No bank is left to see. The water runs from the hills to the far shore.
  const top = k.curve([[-30, 118], [140, 130], [330, 112], [520, 126], [720, 110], [930, 128], [1230, 114]], 16);
  const low = k.curve([[-30, 640], [130, 664], [300, 640], [470, 664], [650, 650], [830, 676], [1020, 654], [1230, 668]], 16);
  k.water([...top, ...[...low].reverse()], { deep: "#6d8a80", pale: "#a5b39a", angle: .04, ripples: 1.2 });
  // Muddy streaks where the river itself still runs.
  for (let n = 0; n < 90; n++) { const x = rnd(-20, W), y = rnd(500, 620); k.brush([[x, y], [x + 40, y + 2], [x + 90, y + rnd(2, 7)], [x + 140, y + 6]], rnd(1, 3), rnd() < .6 ? "#b7a274" : "#e6e4cd", rnd(.18, .4)); }
  // What the flood left of the villages: ridgepoles and tree crowns.
  const crowns = (x, y, h) => { k.g.save(); k.g.beginPath(); k.g.rect(x - h, y - h * 1.4, h * 2, h * .95); k.g.clip(); k.leafy(x, y, h); k.g.restore(); k.brush([[x - h * .5, y - h * .44], [x, y - h * .41], [x + h * .5, y - h * .44]], 1.3, "#e9efdf", .7); };
  const afloat = (x, y, w) => { k.g.save(); k.g.beginPath(); k.g.rect(x - w, y - w, w * 2, w * .74); k.g.clip(); k.house(x, y, w); k.g.restore(); k.brush([[x - w * .7, y - w * .24], [x, y - w * .21], [x + w * .7, y - w * .24]], 1.4, "#e9efdf", .75); };
  const outside = (x, y) => !(x > 310 && x < 890 && y > 150 && y < 480);
  for (let n = 0; n < 90; n++) { const x = rnd(20, W - 20), y = rnd(150, 520); if (outside(x, y) && k.noise(x / 70, y / 70) > .45) crowns(x, y, rnd(24, 40)); }
  for (const [cx, cy] of [[150, 240], [1040, 230], [210, 440], [1010, 470]]) for (let n = 0; n < 6; n++) afloat(cx + rnd(-60, 60), cy + rnd(-34, 34), rnd(26, 36));
  // Inside the wall the streets are water too.
  const [x0, x1, y0, y1] = [370, 830, 196, 402];
  { const g = k.g; g.fillStyle = "#8ea38f"; g.fillRect(x0, y0, x1 - x0, y1 - y0); for (let n = 0; n < 60; n++) k.wash(rnd(x0, x1), rnd(y0, y1), rnd(16, 40), rnd() < .5 ? "#5e7f78" : "#c4c6a4", .3, 9); }
  k.wallFace(x0, x1, y0 + 6, 20);
  for (let y = 226; y < 392; y += 25) for (let x = x0 + 32; x < x1 - 20; x += 36) if (rnd() < .82 && !(Math.abs(x - 600) < 62 && y > 262 && y < 356)) afloat(x + rnd(-4, 4), y + rnd(-3, 3), rnd(28, 34));
  k.hall(600, 336, 104, 2);
  for (const x of [x0 - 13, x1 - 13]) {
    const g = k.g; g.fillStyle = "#a58c5a"; g.fillRect(x, y0, 26, y1 - y0 + 6); g.fillStyle = "#c9b17c"; g.fillRect(x + 6, y0, 14, y1 - y0 + 6);
    for (let y = y0; y < y1; y += 12) { g.fillStyle = "#6e5732"; g.fillRect(x, y, 5, 6); g.fillRect(x + 21, y, 5, 6); }
    g.strokeStyle = k.ink; g.lineWidth = 1.3; g.strokeRect(x, y0, 26, y1 - y0 + 6);
    for (let y = y0 + 26; y < y1; y += 34) k.scaled(x + 13, y, 1.8, () => k.soldier(0, 0, red));
  }
  // Only a few planks of wall are left above the water.
  k.wallFace(x0 - 13, x1 + 13, y1 + 22, 30);
  for (let x = x0 + 6; x < x1; x += 21) if (Math.abs(x - 600) > 46) k.scaled(x + rnd(-4, 4), y1 - 4, 1.9, () => k.soldier(0, 0, red));
  for (const x of [x0 + 40, x0 + 130, x1 - 130, x1 - 40]) k.flag(x, y1 - 4, 46, red);
  for (const x of [x0, x1]) k.scaled(x, y1 + 26, 2.6, () => k.gateTower(0, 0, 20, 17));
  k.scaled(600, y1 + 27, 3.2, () => k.gateTower(0, 0, 27, 13));
  // Gaps where the wall has slid into the water.
  for (const [x, w] of [[452, 34], [772, 34]]) { const g = k.g; g.fillStyle = "#6f8d83"; g.beginPath(); g.moveTo(x - w * .5, y1 - 12); g.lineTo(x - w * .28, y1 + 4); g.lineTo(x - w * .1, y1 + 1); g.lineTo(x + w * .08, y1 + 12); g.lineTo(x + w * .3, y1 + 3); g.lineTo(x + w * .5, y1 - 12); g.lineTo(x + w * .5, y1 - 16); g.lineTo(x - w * .5, y1 - 16); g.fill(); for (let n = 0; n < 9; n++) { g.fillStyle = "#a58c5a"; g.fillRect(x + rnd(-w * .6, w * .6), y1 + rnd(16, 30), rnd(3, 8), rnd(2, 5)); } }
  k.water(k.curve([[x0 - 50, y1 + 20], [x0 + 100, y1 + 17], [600, y1 + 20], [x1 - 100, y1 + 17], [x1 + 50, y1 + 20], [x1 + 40, y1 + 44], [600, y1 + 42], [x0 - 40, y1 + 44], [x0 - 50, y1 + 20]], 10), { deep: "#6d8a80", pale: "#6d8a80", ripples: 2, shore: false });
  for (let x = x0 - 40; x < x1 + 40; x += 34) k.brush([[x, y1 + 18], [x + 16, y1 + 20], [x + 36, y1 + 18]], 1.5, "#eef0de", .75);
  // 襄阳, high on the southern shore.
  for (let n = 0; n < 60; n++) k.leafy(rnd(W), rnd(690, 756), rnd(26, 42));
  k.ridge(150, 760, 380, 96, "#6b8573", [[.3, .28, 1], [.68, .26, .7]]);
  { const g = k.g; g.fillStyle = "#d3bd8a"; g.fillRect(470, 684, 270, 60); }
  for (let y = 704; y < 742; y += 17) for (let x = 488; x < 730; x += 24) k.house(x + rnd(-2, 2), y, rnd(20, 24));
  k.wallFace(462, 748, 760, 24); for (const x of [470, 740]) k.scaled(x, 758, 1.9, () => k.gateTower(0, 0, 19, 13)); for (const x of [530, 680]) k.flag(x, 738, 40, red);
  k.scaled(605, 760, 2.2, () => k.gateTower(0, 0, 24, 12));
  k.keep("ground", base, .76);

  k.layer("ships", 60, 170, 1100, 440, () => {
    for (const [x, y, w] of [[236, 330, 104], [964, 344, 104], [322, 520, 124], [494, 548, 118], [690, 556, 130], [880, 520, 120]]) k.warship(x, y, w, gold, { tower: w > 117, mast: w < 120 });
    for (const [x, y] of [[180, 392], [1050, 400], [408, 486], [588, 494], [784, 492]]) k.warship(x, y, 50, gold, { mast: false });
  });
  k.layer("oath", 630, 356, 120, 60, () => {
    // 满宠's white horse, led to the edge above the gate.
    const g = k.g; k.wash(690, 392, 46, "#fff3cf", .6, 20);
    k.scaled(706, 397, 2.5, () => { g.fillStyle = "#fbf7ea"; g.strokeStyle = k.ink; g.lineWidth = .4; g.beginPath(); g.ellipse(0, -4.4, 4, 1.9, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(2.4, -5); g.lineTo(5, -8.8); g.lineTo(7.2, -7.6); g.lineTo(6.6, -6.7); g.lineTo(5.4, -7); g.lineTo(3.8, -3.6); g.closePath(); g.fill(); g.stroke(); g.lineWidth = .9; g.strokeStyle = "#e9e2cd"; for (const [a, b] of [[-3, -4], [-2, -1.6], [2, 3.4], [3, 2.6]]) { g.beginPath(); g.moveTo(a, -3.6); g.lineTo(b, 0); g.stroke(); } });
    for (const x of [650, 664, 678]) k.scaled(x, 397, 2.1, () => k.soldier(0, 0, red, false));
  });
  return k.files;
}
