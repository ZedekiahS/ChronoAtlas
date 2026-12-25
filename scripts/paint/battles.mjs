// The battle plans. Each function runs in a page with the kit and returns files by name.
// Placement follows the sources where they give any, see src/reader/battleScenes.ts and shuScenes.ts. The rest is composition.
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

/** 剑阁, from outside the pass. 姜维 holds the gap, 钟会 lies on the slopes below. */
export function jiange(k) {
  const { W, gold, red, rnd } = k;
  const base = k.sheet();
  k.paper([214, 200, 158], 1.1);
  k.ridge(220, 170, 560, 140, "#7d9284", [[.2, .2, .7], [.5, .22, 1], [.82, .2, .8]]);
  k.ridge(620, 150, 520, 120, "#8a9c8c", [[.22, .2, 1], [.55, .2, .7], [.8, .18, .9]]);
  k.ridge(1000, 172, 560, 140, "#7d9284", [[.2, .2, .9], [.52, .2, .75], [.8, .22, 1]]);
  k.ridge(590, 270, 300, 130, "#6f8a78", [[.25, .24, .8], [.62, .3, 1]]);
  // The road inside the gap, and the camps that close it.
  k.road([[604, 268], [570, 306], [616, 346], [580, 392], [596, 440], [580, 500], [612, 590], [590, 680], [600, 790]], 15);
  for (const [y, x0, x1] of [[304, 536, 664], [352, 528, 668], [404, 520, 676]]) {
    for (let x = x0 + 14; x < x1; x += 25) if (Math.abs(x - 592) > 13) k.tent(x, y - 11, 25, "#ecd79c", gold);
    k.palisade([[x0 - 14, y + 4], [(x0 + x1) / 2, y + 9], [x1 + 14, y + 4]], 5, 12);
    for (const x of [x0 + 4, x1 - 4]) k.flag(x, y, 40, gold);
    for (let x = x0 + 8; x < x1; x += 11) k.scaled(x, y + 1, 1.5, () => k.soldier(0, 0, gold));
  }
  // The walls stand in three ranks, the nearest lowest.
  k.cliff([[-40, 210], [90, 176], [210, 214], [330, 172], [440, 196], [530, 226]], [[-40, 420], [110, 420], [240, 420], [350, 420], [450, 440], [532, 462]], { lit: 1, haze: .22 });
  k.cliff([[660, 214], [740, 180], [850, 202], [970, 158], [1090, 196], [1240, 168]], [[662, 462], [740, 440], [850, 420], [960, 420], [1090, 420], [1240, 420]], { haze: .22 });
  k.cliff([[-40, 300], [60, 268], [150, 306], [250, 280], [350, 316], [430, 372], [476, 430]], [[-40, 500], [60, 500], [150, 500], [250, 500], [350, 500], [430, 498], [490, 486]], { lit: 1, haze: .08 });
  k.cliff([[716, 428], [770, 360], [850, 312], [950, 286], [1050, 312], [1140, 272], [1240, 296]], [[704, 486], [770, 498], [850, 500], [950, 500], [1050, 500], [1140, 500], [1240, 500]], { haze: .08 });
  k.cliff([[-40, 392], [50, 372], [130, 408], [220, 390], [300, 436], [366, 500]], [[-40, 584], [50, 582], [130, 578], [220, 570], [300, 560], [380, 548]], { lit: 1 });
  k.cliff([[822, 500], [890, 428], [980, 396], [1070, 416], [1150, 374], [1240, 398]], [[808, 548], [890, 562], [980, 572], [1070, 578], [1150, 582], [1240, 584]]);
  for (const [x, y] of [[498, 222], [452, 206], [694, 206], [742, 188]]) { k.lookout(x, y + 3, gold, 34); k.flag(x + 18, y + 4, 34, gold); }
  // The slopes outside.
  for (let n = 0; n < 150; n++) { const x = rnd(W), y = rnd(520, 640); if (Math.abs(x - 592) > 70 && y > 556) k.tree(x, y, rnd(18, 34), rnd() < .55); }
  for (const [x0, x1, y] of [[60, 500, 668], [700, 1150, 668], [30, 520, 726], [684, 1180, 726]]) {
    k.wash((x0 + x1) / 2, y, (x1 - x0) * .56, "#d9c28c", .8, 36);
    k.palisade([[x0 - 16, y - 22], [(x0 + x1) / 2, y - 27], [x1 + 16, y - 22]], 6, 12);
    for (let x = x0; x < x1; x += 46) k.tent(x + rnd(-4, 4), y + rnd(-4, 4), 40, "#e6d3a4", red);
    for (let x = x0 + 20; x < x1; x += 92) { k.flag(x, y + 6, 46, red); k.scaled(x + 8, y + 12, 1.8, () => k.troop(0, 0, 6, 1, red)); }
  }
  k.keep("ground", base, .76);

  k.layer("assault", 440, 420, 330, 250, () => {
    // Men packed into the one road, and those the pass has thrown back.
    for (let i = 0; i < 19; i++) { const y = 456 + i * 10.5, x = 592 + Math.sin(i * .42) * 13; k.scaled(x - 13 - i * .7, y, 1.9, () => k.troop(0, 0, 4 + Math.floor(i / 7), 1, red)); if (i % 5 === 2) k.flag(x + 22, y + 4, 46, red); }
    for (let i = 0; i < 26; i++) { const x = 592 + rnd(-52, 52), y = rnd(440, 474); k.line(x, y, x + rnd(4, 9), y + rnd(-7, -3), .9, "#3b2618"); }
    for (let i = 0; i < 9; i++) k.wash(592 + rnd(-60, 60), rnd(452, 520), 26, "#d8c497", .4, 12);
  });
  return k.files;
}

/** 阴平: a ledge along the rock, a ravine with no bridge, and a drop where the ledge ends. */
export function yinping(k) {
  const { W, H, red, rnd, curve } = k;
  const base = k.sheet();
  k.paper([210, 198, 160], .9);
  k.ridge(180, 190, 560, 180, "#8da092", [[.2, .18, .8], [.45, .2, 1], [.78, .2, .7]]);
  k.ridge(660, 170, 620, 160, "#93a596", [[.2, .2, .9], [.5, .18, .7], [.76, .2, 1]]);
  k.ridge(1060, 220, 520, 200, "#85998a", [[.24, .2, .8], [.55, .22, 1], [.85, .2, .7]]);
  k.ridge(420, 280, 620, 170, "#75907f", [[.18, .18, .7], [.44, .2, 1], [.74, .2, .8]]);
  k.ridge(900, 320, 640, 200, "#6f8a78", [[.2, .2, .9], [.5, .18, .75], [.78, .22, 1]]);
  for (let n = 0; n < 9; n++) k.wash(rnd(100, 1100), rnd(230, 330), 150, "#e9dcb8", .5, 22);
  // Far wall of the ravine.
  k.cliff([[590, 330], [680, 268], [800, 300], [930, 240], [1060, 280], [1240, 226]], [[590, 520], [690, 520], [820, 520], [940, 510], [1080, 500], [1240, 480]], { haze: .42 });
  k.cliff([[680, 470], [760, 408], [850, 372], [960, 404], [1060, 352], [1150, 380], [1240, 336]], [[660, 650], [760, 648], [850, 650], [960, 636], [1060, 618], [1150, 606], [1240, 594]], { haze: .24 });
  // The stream at the bottom, then the slope that leads out.
  k.river([[380, 800], [520, 716], [660, 676], [820, 668], [980, 646], [1240, 610]], () => 32);
  // Near wall, split by two clefts that go all the way down. A thread of water falls in each.
  const g = k.g, dark = g.createLinearGradient(0, 270, 0, 790);
  dark.addColorStop(0, "#8d917b"); dark.addColorStop(.35, "#3f4438"); dark.addColorStop(.75, "#33372d"); dark.addColorStop(1, "#6f725f");
  for (const [x, y] of [[193, 276], [400, 262]]) {
    g.fillStyle = dark; k.poly([[x - 40, y + 26], [x - 8, y + 58], [x + 9, y + 50], [x + 40, y + 24], [x + 40, 780], [x - 40, 800]]); g.fill();
    k.brush(curve([[x + 2, y + 72], [x - 4, 420], [x + 4, 560], [x - 2, 700], [x + 2, 780]], 8), 4, "#dfe6d6", .75, 2);
  }
  const upper = { lit: 1, crown: 32, haze: .1 }, lower = { lit: 1, rim: 0, crown: 34 };
  k.cliff([[-40, 250], [70, 208], [130, 246], [178, 268]], [[-40, 500], [60, 490], [130, 500], [176, 510]], upper);
  k.cliff([[210, 286], [270, 240], [340, 226], [380, 250]], [[208, 510], [270, 500], [340, 500], [382, 510]], upper);
  k.cliff([[418, 278], [480, 300], [550, 340], [612, 420]], [[416, 512], [480, 510], [540, 510], [620, 530]], upper);
  k.cliff([[-40, 478], [90, 458], [180, 486]], [[-40, 800], [70, 800], [182, 800]], lower);
  k.cliff([[208, 486], [300, 458], [384, 490]], [[204, 800], [300, 798], [390, 782]], lower);
  k.cliff([[414, 490], [500, 480], [590, 516], [640, 540]], [[410, 772], [490, 740], [570, 700], [648, 666]], lower);
  // The ledge between the two ranks: a scar in the rock, hardly a path, and broken off at each cleft.
  const ledge = curve([[-20, 470], [90, 452], [190, 482], [300, 452], [400, 486], [500, 474], [590, 512]], 5);
  for (const [from, to] of [[-20, 176], [210, 384], [418, 600]]) {
    const part = ledge.filter(([x]) => x > from && x < to);
    k.brush(part.map(([x, y]) => [x, y + 8]), 19, "#2f3127", .6, 2); k.brush(part, 12, "#ecdcb0", .95, 2);
  }
  for (let n = 0; n < 60; n++) { const x = rnd(660, W), y = rnd(700, H + 6); k.tree(x, y, rnd(26, 46), rnd() < .6); }
  for (let n = 0; n < 26; n++) { const x = rnd(0, 420), y = rnd(716, H + 10); k.tree(x, y, rnd(30, 50), true); }
  k.keep("ground", base, .76);

  k.layer("bridges", 140, 440, 320, 80, () => {
    k.gallery([[158, 474], [190, 480], [224, 472]], 10); k.gallery([[364, 474], [398, 484], [434, 480]], 10);
  });
  k.layer("march", 0, 400, 700, 300, () => {
    // One behind another along the ledge.
    for (let i = 0; i < ledge.length - 6; i += 3) { const [x, y] = ledge[i]; if (x < 6) continue; k.scaled(x, y + 1, 2.1, () => k.soldier(0, 0, red, i % 2 === 0)); if (i % 33 === 12) k.flag(x - 5, y, 44, red); }
    // Down the face, from tree to tree.
    for (const [x, y, u, v] of [[600, 520, 612, 560], [612, 568, 606, 610], [606, 616, 624, 656]]) k.line(x, y, u, v, 1.2, "#5a3b22");
    for (const [x, y] of [[566, 546], [584, 590], [560, 620]]) k.tree(x, y, 30, true);
    for (const [x, y] of [[604, 538], [614, 566], [572, 552], [607, 598], [590, 604], [616, 636], [568, 634]]) { k.scaled(x, y, 2.1, () => k.soldier(0, 0, red, false)); k.line(x + 1, y - 9, x + 6, y - 16, 1.2, "#33281d"); }
  });
  k.layer("roll", 620, 500, 120, 170, () => {
    // Deng Ai in his felt, and the track he leaves down the scree.
    const way = curve([[630, 520], [656, 556], [668, 596], [694, 640]], 5);
    k.brush(way, 15, "#dcc79a", .85, 4);
    for (let i = 0; i < 40; i++) { const [x, y] = way[Math.floor(rnd(way.length))]; k.wash(x + rnd(-10, 10), y + rnd(-6, 6), rnd(3, 9), "#f0e2bd", .5); }
    k.scaled(692, 636, .62, () => {
      const g = k.g; g.rotate(.6);
      g.fillStyle = "#b9a37a"; g.strokeStyle = k.ink; g.lineWidth = 1.5; g.beginPath(); g.roundRect(-20, -9, 38, 18, 7); g.fill(); g.stroke();
      for (const t of [-11, 0, 11]) k.line(t, -9, t + 2, 9, 2, "#5a3b22");
      g.fillStyle = "#d7b58a"; g.beginPath(); g.arc(22, 0, 5.4, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#2a221b"; g.beginPath(); g.arc(23.4, 0, 5.4, -1.5, 1.5); g.fill();
    });
  });
  return k.files;
}

/** 涪县, on level ground, with the mouth of the hills to the north. */
export function fucheng(k) {
  const { W, H, gold, rnd } = k;
  const base = k.sheet();
  k.paper([222, 206, 160], 1.2);
  k.ridge(180, 150, 560, 138, "#7d9284", [[.2, .2, .8], [.5, .22, 1], [.82, .2, .7]]);
  k.ridge(640, 150, 560, 124, "#8a9c8c", [[.2, .22, .8], [.5, .3, 1], [.8, .22, .8]]);
  k.ridge(1040, 150, 560, 140, "#7d9284", [[.2, .2, .9], [.5, .2, .75], [.8, .22, 1]]);
  k.ridge(230, 262, 700, 170, "#64806d", [[.12, .16, .7], [.36, .2, 1], [.62, .18, .8], [.84, .14, .6]]);
  k.ridge(1000, 268, 640, 180, "#64806d", [[.16, .16, .7], [.4, .2, 1], [.7, .22, .85]]);
  k.cliff([[330, 268], [400, 214], [480, 186], [560, 176], [622, 206]], [[318, 306], [400, 316], [480, 318], [560, 312], [630, 292]], { lit: 1, crown: 20 });
  k.cliff([[690, 202], [750, 172], [830, 184], [910, 208], [1000, 272]], [[684, 290], [750, 312], [830, 320], [910, 318], [1010, 308]], { lit: -1, crown: 20 });
  k.river([[664, 214], [650, 262], [700, 330], [800, 392], [850, 480], [830, 580], [880, 680], [900, 790]], t => 14 + t * 44);
  k.road([[646, 226], [632, 290], [560, 356], [470, 396], [430, 470], [452, 590], [400, 690], [380, 790]], 13);
  for (const [x, y, w, h] of [[170, 380, 190, 76], [980, 400, 210, 80], [1060, 530, 200, 90], [150, 500, 180, 80], [1050, 680, 220, 90], [650, 690, 200, 80]]) k.field(x, y, w, h, rnd(-.08, .08));
  // The town.
  const g = k.g; g.fillStyle = "#d3bd8a"; g.fillRect(294, 420, 290, 110);
  k.wallFace(290, 588, 428, 18);
  for (let y = 446; y < 524; y += 14) for (let x = 312; x < 576; x += 22) if (rnd() < .92 && (Math.abs(x - 440) > 42 || y < 448)) k.house(x + rnd(-3, 3), y + rnd(-2, 2), rnd(20, 26));
  k.hall(440, 482, 60, 2);
  for (const x of [292, 586]) k.scaled(x, 0, 1, () => { const f = g; f.fillStyle = "#a58c5c"; f.fillRect(-5, 412, 10, 128); f.strokeStyle = k.ink; f.lineWidth = .8; f.strokeRect(-5, 412, 10, 128); });
  k.wallFace(286, 592, 548, 26); k.scaled(440, 549, 1.8, () => k.gateTower(0, 0, 30, 18));
  for (let x = 304; x < 590; x += 40) if (Math.abs(x - 440) > 34) k.flag(x, 524, 32, gold);
  // The army has halted outside it.
  for (const [x0, x1, y] of [[120, 380, 640], [500, 770, 632], [90, 350, 706]]) {
    k.wash((x0 + x1) / 2, y, (x1 - x0) * .6, "#dcc790", .9, 34);
    for (let x = x0; x < x1; x += 42) k.tent(x + rnd(-3, 3), y + rnd(-3, 3), 38, "#ecd79c", gold);
    for (let x = x0 + 18; x < x1; x += 84) { k.flag(x, y + 8, 44, gold); k.scaled(x + 8, y + 15, 1.8, () => k.troop(0, 0, 6, 2, gold)); }
  }
  for (let n = 0; n < 130; n++) { const x = rnd(W), y = rnd(300, 336); if (Math.abs(x - 660) > 90) k.tree(x, y, rnd(16, 28), rnd() < .7); }
  for (let n = 0; n < 150; n++) { const x = rnd(W), y = rnd(330, H); if (x < 270 && y < 590 || x > 900) k.tree(x, y, rnd(18, 32), rnd() < .3); }
  k.keep("ground", base, .76);
  return k.files;
}

/** 绵竹: 诸葛瞻 on the left before the town, 邓艾 on the right with the hills behind him. */
export function mianzhu(k) {
  const { W, H, gold, red, rnd } = k;
  const base = k.sheet();
  k.paper([222, 206, 158], 1.2);
  k.ridge(200, 130, 560, 116, "#7d9284", [[.2, .2, .7], [.5, .22, 1], [.82, .2, .8]]);
  k.ridge(660, 124, 560, 112, "#8a9c8c", [[.22, .2, 1], [.55, .2, .7], [.8, .18, .9]]);
  k.ridge(1050, 196, 560, 180, "#64806d", [[.2, .2, .7], [.52, .2, .9], [.84, .2, 1]]);
  k.cliff([[1010, 300], [1070, 212], [1140, 190], [1240, 150]], [[1040, 420], [1090, 440], [1160, 452], [1240, 460]], { lit: -1 });
  k.road([[-20, 420], [160, 408], [360, 424], [600, 416], [860, 430], [1040, 470], [1240, 520]], 18);
  for (const [x, y, w, h] of [[420, 210, 200, 70], [700, 214, 190, 70], [330, 690, 210, 90], [640, 706, 220, 90]]) k.field(x, y, w, h, rnd(-.06, .06));
  const g = k.g; g.fillStyle = "#d3bd8a"; g.fillRect(24, 250, 196, 80);
  for (let y = 268; y < 330; y += 14) for (let x = 40; x < 210; x += 22) if (rnd() < .92) k.house(x + rnd(-3, 3), y, rnd(18, 24));
  k.hall(120, 304, 54, 2);
  k.wallFace(16, 228, 352, 24); k.scaled(122, 353, 1.7, () => k.gateTower(0, 0, 30, 18));
  for (let n = 0; n < 110; n++) { const x = rnd(1010), y = rnd(140, 178); k.tree(x, y, rnd(16, 28), rnd() < .7); }
  for (let n = 0; n < 130; n++) { const x = rnd(W), y = rnd(170, H); if (y > 640 || x > 1090 && y > 470 || y < 240 && x < 300) k.tree(x, y, rnd(18, 34), rnd() < .3); }
  for (const [x, y] of [[1010, 560], [1064, 580], [1118, 562], [1040, 630], [1100, 640], [1160, 624]]) k.tent(x, y, 42, "#e6d3a4", red);
  k.keep("ground", base, .76);

  // Each army in three blocks.
  const block = (x, y, color, flip) => {
    k.wash(x + 38, y + 30, 90, "#d6bf88", .7, 54);
    for (const t of [8, 42, 76]) k.flag(x + t, y + 2, 54, color);
    for (let j = 0; j < 6; j++) k.scaled(x + (flip ? 84 : 0), y + j * 13, 2.2, () => k.troop(0, 0, 8, 1, color), flip);
  };
  k.layer("lines", 270, 190, 760, 420, () => {
    for (const y of [262, 392, 522]) { block(300 + (y === 392 ? 28 : 0), y, gold, false); block(850 - (y === 392 ? 24 : 0), y, red, true); }
    k.flag(286, 446, 74, gold); k.flag(980, 446, 74, red);
  });
  k.layer("wings", 420, 200, 420, 420, () => {
    // Both wings have come off badly and are falling back to the right.
    for (const y of [272, 548]) {
      for (let i = 0; i < 46; i++) { const x = rnd(570, 800); k.scaled(x, y + rnd(-30, 42), 2.1, () => k.soldier(0, 0, red, rnd() < .6)); }
      for (const x of [640, 760]) k.flag(x, y + 14, 50, red);
      for (let i = 0; i < 12; i++) k.scaled(rnd(448, 520), y + rnd(-26, 40), 2.1, () => k.soldier(0, 0, gold));
      for (let i = 0; i < 24; i++) { const x = rnd(500, 640), a = y + rnd(-26, 42); k.line(x, a, x + rnd(7, 13), a - rnd(1, 5), 1, "#3b2618"); }
      for (let i = 0; i < 8; i++) k.wash(rnd(560, 800), y + rnd(0, 46), 34, "#e6d5a9", .45, 12);
    }
  });
  k.layer("charge", 250, 220, 610, 420, () => {
    for (let i = 0; i < 16; i++) k.wash(rnd(300, 800), rnd(260, 600), 80, "#dcc790", .5, 30);
    const all = [];
    for (let i = 0; i < 270; i++) { const y = rnd(262, 612), reach = 400 + Math.abs(y - 430) * .45, x = reach + rnd() ** 1.3 * (840 - reach); all.push([y, () => k.scaled(x, y, 2.2, () => k.soldier(0, 0, red), true)]); }
    for (let i = 0; i < 26; i++) { const y = rnd(280, 600), x = 396 + Math.abs(y - 430) * .45 + rnd(120); all.push([y, () => k.scaled(x, y, 2.2, () => k.horse(0, 0, red), true)]); }
    for (let i = 0; i < 16; i++) { const y = rnd(280, 600), x = rnd(470, 800); all.push([y, () => k.flag(x, y, 54, red)]); }
    for (let i = 0; i < 90; i++) { const y = rnd(270, 610), x = 262 + rnd() ** .7 * (110 + Math.abs(y - 430) * .45); all.push([y, () => k.scaled(x, y, 2.1, () => k.soldier(0, 0, gold, i % 3 === 0), i % 3 > 0)]); }
    // Shu banners down in the dust.
    for (const [x, y] of [[430, 330], [470, 470], [392, 560], [540, 400], [350, 420]]) all.push([y, () => { const g = k.g; g.save(); g.translate(x, y); g.rotate(-1.35); k.flag(0, 0, 50, gold); g.restore(); }]);
    all.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
  });
  return k.files;
}

/** 成都 from outside its north wall. The palace is in the middle, 邓艾's lines would stand in the foreground. */
export function chengdu(k) {
  const { W, gold, red, rnd } = k;
  const base = k.sheet();
  k.paper([222, 206, 160], 1);
  k.ridge(180, 86, 620, 70, "#8a9c8c", [[.2, .2, .7], [.5, .22, 1], [.82, .2, .8]]);
  k.ridge(1000, 88, 640, 74, "#8a9c8c", [[.22, .2, 1], [.55, .2, .7], [.8, .18, .9]]);
  const g = k.g; g.fillStyle = "#d6c18e"; g.beginPath(); g.moveTo(130, 96); g.lineTo(1070, 96); g.lineTo(1160, 470); g.lineTo(40, 470); g.fill();
  k.wallFace(130, 1070, 108, 18);
  const inPalace = (x, y) => Math.abs(x - 600) < 214 && y > 118 && y < 336;
  const street = x => [330, 600, 870].some(s => Math.abs(x - s) < 17);
  for (const [x, y] of [[330, 372], [870, 372], [600, 368]]) k.road([[x, x === 600 ? y : 116], [x + 2, (y + 300) / 2 + 90], [x, 474]], 12);
  for (const [x, u] of [[130, 36], [1070, 1164]]) { k.line(x, 96, u, 474, 9, "#8c7449", 1); k.line(x, 96, u, 474, 1.6); }
  for (let y = 130; y < 458; y += 17) for (let x = 80; x < 1130; x += 25) {
    if (x < 164 - y * .22 || x > 1036 + y * .22 || street(x) || inPalace(x, y) || rnd() > .93) continue;
    k.house(x + rnd(-4, 4), y + rnd(-3, 3), rnd(21, 28));
  }
  for (let n = 0; n < 40; n++) { const x = rnd(100, 1100), y = rnd(130, 450); if (!inPalace(x, y) && !street(x)) k.tree(x, y, rnd(18, 28), rnd() < .4); }
  // The palace, and offices on its left.
  g.fillStyle = "#e4d3a2"; g.fillRect(396, 120, 408, 212);
  k.wallFace(392, 808, 128, 12);
  for (const [x, y, w, t] of [[600, 184, 72, 2], [480, 176, 60, 1], [720, 176, 60, 1], [600, 290, 140, 2], [454, 238, 70, 1], [746, 238, 70, 1]]) k.hall(x, y, w, t);
  k.wallFace(392, 808, 334, 15); k.scaled(600, 335, 1.7, () => k.gateTower(0, 0, 32, 16));
  for (const [x, y] of [[232, 300], [172, 356], [282, 364]]) { g.fillStyle = "#e4d3a2"; g.fillRect(x - 46, y - 40, 92, 42); k.hall(x, y - 4, 70); k.wallFace(x - 48, x + 48, y + 9, 9); }
  // The north wall and its gate.
  k.wallFace(30, 1170, 536, 62);
  for (const x of [48, 322, 878, 1152]) k.scaled(x, 536, 2.8, () => k.gateTower(0, 0, 24, 22, false));
  k.scaled(600, 538, 3.6, () => k.gateTower(0, 0, 30, 18));
  k.road([[600, 542], [604, 610], [590, 690], [600, 790]], 26);
  for (const [x, y, w, h] of [[150, 640, 210, 80], [1050, 640, 210, 80]]) k.field(x, y, w, h, rnd(-.06, .06));
  for (let n = 0; n < 30; n++) { const x = rnd(W), y = rnd(580, 756); if (Math.abs(x - 600) > 330) k.tree(x, y, rnd(20, 34), rnd() < .2); }
  k.keep("ground", base, .76);

  const walk = (color, step) => { for (let x = 74; x < 1150; x += step) if (Math.abs(x - 600) > 62 && [322, 878].every(t => Math.abs(x - t) > 34)) k.scaled(x + rnd(-5, 5), 476, 1.8, () => k.soldier(0, 0, color)); for (let x = 110; x < 1130; x += step * 3.4) if (Math.abs(x - 600) > 74 && [322, 878].every(t => Math.abs(x - t) > 40)) k.flag(x, 478, 46, color); };
  k.layer("shu", 40, 420, 1120, 70, () => walk(gold, 48));
  k.layer("wei", 40, 420, 1120, 70, () => walk(red, 24));
  k.layer("flight", 380, 540, 440, 214, () => {
    // Townspeople with what they can carry.
    for (let i = 0; i < 74; i++) { const t = rnd(), s = rnd() < .5 ? -1 : 1, x = 600 + s * (8 + t * 190) + rnd(-9, 9), y = 560 + t * 170 + rnd(-10, 10); k.person(x, y, ["#8b7b5e", "#6f7a72", "#a08a63", "#75604a"][i % 4], { bundle: i % 3 === 0, small: rnd(1.5, 2.2) }); }
    k.cart(520, 664, 1.7, -1); k.cart(700, 690, 1.7, 1);
  });
  k.layer("surrender", 260, 550, 680, 204, () => {
    // The emperor first, bound, the coffin behind him, his officials after it.
    for (const [x, dx] of [[290, 9.4], [690, 9.4]]) for (let j = 0; j < 4; j++) k.scaled(x, 676 + j * 17, 2.1, () => k.troop(0, 0, 21, 1, red, 4.7 + dx * .05));
    for (const x of [310, 390, 470, 740, 820, 900]) k.flag(x, 690, 58, red);
    for (let i = 0; i < 30; i++) k.person(600 + (i % 3 - 1) * 15 + rnd(-2, 2), 562 + Math.floor(i / 3) * 5.6, ["#7a4a3a", "#4b5a66", "#6d6a4a"][i % 3], { small: 2 });
    const g2 = k.g; g2.fillStyle = "#5a2f1c"; g2.strokeStyle = k.ink; g2.lineWidth = 1; g2.beginPath(); g2.moveTo(572, 648); g2.lineTo(628, 645); g2.lineTo(630, 657); g2.lineTo(573, 661); g2.closePath(); g2.fill(); g2.stroke(); k.line(570, 647, 630, 643, 3.4, "#7c4527");
    for (const [x, y] of [[564, 664], [636, 660], [578, 667], [624, 664]]) k.person(x, y, "#8b7b5e", { small: 2 });
    k.person(600, 692, "#f2e8cf", { small: 2.9 }); k.line(595, 682, 605, 683, 1.3, "#7a4a2a");
    k.scaled(600, 742, 2.6, () => k.soldier(0, 0, red, false)); k.flag(622, 744, 62, red);
  });
  k.layer("envoy", 380, 250, 230, 90, () => {
    // An envoy's carriage before the hall, with a few men.
    const g2 = k.g, x = 494;
    k.scaled(400, 306, 2, () => k.troop(0, 0, 7, 2, red)); k.flag(396, 312, 44, red);
    for (const dx of [36, 60]) k.scaled(x + dx, 318, 2, () => k.horse(0, 0, "#4b5a66"));
    k.line(x - 6, 310, x + 60, 306, 2, "#3b2618"); g2.strokeStyle = k.ink; g2.lineWidth = 1; g2.fillStyle = "#8e3524"; g2.fillRect(x - 15, 294, 30, 13); g2.strokeRect(x - 15, 294, 30, 13); k.person(x, 299, "#4b5a66", { small: 1.7 });
    k.line(x, 300, x, 278, 1.1, "#3b2618"); k.roof(x, 284, 42, 9, "#7a2a1c");
    g2.strokeStyle = "#3b2618"; g2.lineWidth = 2; g2.beginPath(); g2.arc(x, 312, 8, 0, 7); g2.stroke(); g2.lineWidth = .8;
    for (let a = 0; a < 3; a++) { g2.beginPath(); g2.moveTo(x + Math.cos(a) * 8, 312 + Math.sin(a) * 8); g2.lineTo(x - Math.cos(a) * 8, 312 - Math.sin(a) * 8); g2.stroke(); }
  });
  k.layer("storm", 60, 400, 1080, 354, () => {
    // Ladders against the wall, and a crowd at the gate.
    const all = [];
    for (const x of [170, 236, 420, 480, 730, 790, 960, 1040]) all.push([560, () => {
      for (const d of [-5, 5]) k.line(x + d - 8, 566, x + d + 4, 468, 1.8, "#4a3018"); for (let t = 0; t < 12; t++) k.line(x - 13 + t, 560 - t * 8, x - 3 + t, 560 - t * 8, 1.1, "#4a3018");
      for (const t of [.12, .4, .68, .95]) k.scaled(x - 7 + t * 11, 562 - t * 88, 2, () => k.soldier(0, 0, red, false));
    }]);
    for (let i = 0; i < 230; i++) { const y = 556 + rnd() ** .8 * 186, x = i % 3 ? 600 + (rnd() + rnd() - 1) * (60 + (y - 550) * 1.5) : rnd(140, 1070); if (i % 3 || y < 650) all.push([y, () => k.scaled(x, y, 2.1, () => k.soldier(0, 0, red, rnd() < .75))]); }
    for (let i = 0; i < 9; i++) { const y = rnd(580, 730); all.push([y, () => k.flag(rnd(460, 740), y, 54, red)]); }
    all.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
  });
  k.layer("blaze", 100, 200, 1000, 260, () => {
    for (const [x, y, h] of [[236, 296, 38], [284, 352, 30], [930, 320, 34], [1002, 420, 28], [390, 430, 26]]) { k.smoke(x, y - h * .6, 50, -90, 34, .26); k.blaze(x, y, h, 8); }
  });
  return k.files;
}
