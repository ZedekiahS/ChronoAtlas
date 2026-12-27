export type FloodPhase = 0 | 1 | 2;

// Hypothetical states, not a gauge reading or a chronology of the siege.
export const sites: [number,number][] = [[50,17],[77,54],[23,53],[10,11],[86,9]];

export function floodReport(plan: number, phase: FloodPhase, water: number) {
  if (plan === 0) {
    if (phase === 0) return [
      "滩头刚露出来，北路还陷在泥里。先堵缺口，还是先把船边的粮运上来？",
      "北路断了，城墙只剩几板露在水面。两处缺口都要人，粮还在低处。",
      "水已逼上墙头，靠船的低处先淹。人手分去堵缺口，还能抢回多少粮？",
    ][water];
    if (phase === 1) return water === 2
      ? "守卒分赴两处缺口。栈道已断，船边的粮暂时送不上来。"
      : "把守卒分到两处缺口，另派一队从泊船处往高处送粮。";
    return [
      "墙脚露出，守军能多垒几层。北路还得探过泥深，才知道能不能接粮。",
      "两队都要守在水边。若再塌一段，从哪里抽人去补？",
      "水漫过新垒的土袋。两队都压在墙头，船边的粮仍被水隔开。",
    ][water];
  }
  if (phase === 0) return [
    "水退露出浅滩。轻船能藏在岸影里，也可能搁浅。大船仍在外面。",
    "北路已断，轻船要从西侧绕开围船。人、口粮和军械，船上能放下多少？",
    "水面更宽，登船的栈道却淹了。船离得近，人未必能上去。",
  ][water];
  if (water === 2) return phase === 1
    ? "人马挤到西墙，水已经漫过栈道。粮担和撤军都得停在断口内侧。"
    : "轻船仍在墙外。若要改找高处登船，得在围船靠近前重新集结。";
  if (phase === 1) return "前队先登轻船，口粮随后送到。后队还在城里，船要留给谁？";
  return water === 0
    ? "船到了浅滩边，只能先试水深。绕去深水，又要靠近关羽的大船。"
    : "轻船绕到围船侧面。前面还有一段无遮蔽的水面，岸上能否接应仍不清楚。";
}

// Only the boat may leave the jetty. Stop short of the exposed shoal in low water.
export function floodMoves(plan: number, phase: FloodPhase, water: number) {
  const cut = water === 2;
  const hold = plan === 0;
  return {
    cut,
    foot: [0, hold ? .52 : 1, 1][phase],
    grain: [0, hold ? .44 : .71, 1][phase],
    sailing: !hold && !cut && phase === 2,
    sail: water === 0 ? "M330 303Q328 211 250 207" : "M330 303C328 179 213 215 136 195",
  };
}
