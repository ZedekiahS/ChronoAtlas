import { fireSources } from "./fireSources.ts";
import { siegeSources } from "./siegeSources.ts";

export type Field = "south" | "north" | "relief" | "gate";
export type Phase = 0 | 1 | 2 | 3;
export type Layer = "move" | "supply" | "risk";
export type Point = [number, number];
export type Conditions = { along: boolean; fast: boolean; pressure: boolean };
export type SiegeView = { plan:number; phase:Phase; pressure:boolean; layer:Layer };

export function fieldFor(index: number, side: string): Field | undefined {
  if (index === 4) return side === "sun" ? "south" : side === "cao" ? "north" : undefined;
  if (index === 5) return side === "sun" ? "relief" : side === "cao" ? "gate" : undefined;
}

// Only evidence open to this seat before an order. Actual wind and battle
// outcomes stay in the existing two-bank reveal.
export const fields = {
  south: {
    title:"南岸 · 火船能靠多近",
    sites:[[17,93],[13,80],[28,46],[61,8],[83,88]],
    steps:["临江备船","驶离泊位","观察外哨","接应与回撤"],
    question:"北岸", alternatives:["若准靠近","若外哨拦船"],
    sources:[fireSources.clash,fireSources.few],
    note:"黄盖献计见《周瑜传》。战时风向眼下未知，图中试演的是不同风势下的接近和脱身。",
  },
  north: {
    title:"北岸 · 让来船停在哪里",
    sites:[[22,87],[28,46],[92,56.5],[63,8]],
    steps:["隔江观望","来船入江","外哨接触","引船与回营"],
    question:"来船", alternatives:["若听旗令","若抢进"],
    sources:[fireSources.ill,fireSources.vanguard],
    note:"来书由《江表传》记载。信中自述不能证实来意，外哨与查验方式均为推想。",
  },
  relief: {
    title:"江陵城外 · 逆流援夷陵",
    sites:[[12,14],[36,32],[85,82],[81,10],[90,43]],
    steps:["南岸集结","分拨船队","两处用兵","回船接应"],
    question:"渡口", alternatives:["若渡口平静","若渡口受压"],
    sources:[siegeSources.facing,siegeSources.short],
    note:"史书记有隔江对峙和夷陵求救。船队、粮船的分配与回航是为了比较两案而设的假想。",
  },
  gate: {
    title:"江陵城内 · 出得去，回得来吗",
    sites:[[15,10],[37,31],[66,43],[87,70],[76,20]],
    steps:["城头望围","门前调兵","接应与固守","回城与留守"],
    question:"归路", alternatives:["若归路尚通","若壕边受阻"],
    sources:[siegeSources.wall,siegeSources.trapped],
    note:"牛金被围见《曹仁传》。沟的位置、通道宽窄与接人次序只作示意。",
  },
} satisfies Record<Field, {
  title:string; sites:Point[]; steps:string[]; question:string; alternatives:string[];
  sources:(typeof fireSources.clash)[]; note:string;
}>;

export type Track = [Point,Point,Point,Point];
type Crossing = {
  main: Track;
  support: Track;
  limit: Point;
  stopped: boolean;
  watch: Point;
  pickup?: Point;
};

// Both banks share the approach. The offsets only illustrate relative drift.
export function crossing(bank:"north"|"south", plan:number, {along,fast,pressure}:Conditions): Crossing {
  const drift = (along ? 124 : 0) + (fast ? 88 : 0);
  const landing = (fast ? 855 : 721) + (along ? 55 : 0);
  const watch:Point = [906,380];
  const start:Point = [354,604];
  const mid:Point = [455 + drift * .42,492];
  const limit:Point = [555 + drift,380];
  const near:Point = [598 + drift * 1.42,along ? 291 : 251];
  if (bank==="south" && plan===1) return {
    main:[start,[552,578],[818 + drift*.45,537],[fast ? 873 : 674,580]],
    support:[[264,613],[442,617],[622,603],[fast ? 717 : 545,618]],
    watch,limit,stopped:false,
  };
  const stopped = bank==="south" ? pressure : plan===1 && !pressure;
  const main:Track = [start,mid,limit,stopped ? limit : near];
  if (bank==="south") return {
    main,watch,limit,stopped,
    support:[[446,618],[mid[0]+106,538],[limit[0]+50,448],[landing,590]],
    pickup:[main[3][0]+66,main[3][1]+31],
  };
  const launch:Point = [1084,243];
  // An escort is already on the camp side of the picket. A boarding boat
  // sent beyond the line must turn back if the approaching crew ignores it.
  const chase:Point = plan===1 ? [near[0]+40,421] : [near[0]+115,311];
  return {
    main,watch,limit,stopped,
    support:[launch,watch,plan===1 ? [limit[0]+50,455] : [limit[0]+140,304],
      pressure ? chase : plan===1 ? [766,241] : [near[0]+118,243]],
  };
}

// These fractions place counters along the drawn paths, not in historical time.
export function reliefMove(plan:number,phase:Phase,pressed:boolean) {
  const rescue = plan===0, returning = phase===3;
  const pressure = pressed && phase>=2;
  const reduced = rescue && phase>0 && (!returning || pressure);
  const at = rescue ? [0,.49,1,pressure ? .37 : 0][phase] : [0,.54,1,pressure ? .53 : 0][phase];
  const load = rescue ? [0,.32,.84,pressure ? .57 : .19][phase] : [0,.35,.85,pressure ? .46 : 0][phase];
  return {rescue,returning,pressure,reduced,at,load};
}

export function gateMove(plan:number,phase:Phase,pressed:boolean) {
  const riding = plan===0, returning = riding && phase===3;
  const threat = pressed && phase===3;
  const position = riding ? [0,29,100,threat ? 70 : 0][phase] : [0,39,78,100][phase];
  const stock = riding ? [0,90,100,100][phase] : [0,35,77,100][phase];
  const followers = returning ? threat ? 93 : 26 : 100;
  return {riding,returning,threat,position,stock,followers};
}

export function briefing(field:Field,plan:number,phase:Phase,{pressure,along,fast}:Conditions):string {
  const wind = along ? "风往下游吹，船会向侧面偏。" : "风推船向北岸，接近快，回头却得顶风。";
  const flow = fast ? "水急，回船得在下游接。" : "水缓，回船可在近处接。";
  switch (field) {
    case "south": return (plan===0 ? [
      "贴近北岸船阵才有机会。小艇若留得太远，前船的人怎么回来？",
      wind + "大船先渡，小艇跟在后侧。",
      pressure ? "前船被截在外哨一线。若现在转向，小艇得迎着对面的船去接人。" : "外哨若放行，前船可继续逼近。小艇离得近，能早些接到人，也更容易暴露。",
      (pressure ? "大船止在江心。小艇得赶在哨船前接人。" :
        along ? "横风把前船推向下游，离船阵还有空隙。小艇得跟着改道接人。" :
        "前船逼近首尾相接的船阵。若火势顺风蔓延，小艇接到人就得脱离。") + flow,
    ] : [
      "大船留在南岸，拨小船去看守下游。兵粮不必横渡，北岸的动静也更难看清。",
      (along ? "风顺水势，巡船容易错过哨位。" : "风把巡船往江心推，得留意和岸边的距离。") + "粮械走内侧水面。",
      pressure ? "巡船留在南面，避开外哨。北岸收得越紧，越难探到营前动静。" : "巡船抵近下游。两军隔着江心，就算营前暂时空着，谁能先看出变化？",
      fast ? "巡船回头要逆着急流，暂留在下游哨位。出船处只剩大船。" : "巡船沿岸收回，与送粮船靠拢。想再摸清北岸的布置，还得重新出江。",
    ])[phase];
    case "north": return (plan===0 ? [
      "营前这片水面既要引船，也要容巡船掉头。远处看得见船影，看不清船里有什么。",
      wind + "先让引船出营，到外哨等候。",
      pressure ? "来船若不等引船就越过外哨，巡船只能从侧面赶过去。" : "来船到外哨。放它继续向前，两船就要共用营前的水面。",
      (pressure ? "来船先到，巡船还在外侧。" : "引船伴着来船靠近水营。") + (fast ? "水急，两船都偏向下游，回旋余地更小。" : "两船离船阵已近，再让它停下要留多少余地？"),
    ] : [
      "把交接处放在江心，先派小船迎出，只接来人。对方肯不肯离开自己的船？",
      wind + "巡船提前离营，争取在外哨以外碰面。",
      pressure ? "旗令已发，来船若不停，迎出去的巡船就得折回。" : "请来船停在哨外，小船靠过去接人。能查验来人，仍看不到对岸。",
      pressure ? "来船越过原定止步处。巡船回拦，已经落在侧后。" : (fast ? "来船留在哨外。接人的船顶着横流回营，下一队要提早出发。" : "大船仍在哨外，只有接人的小船回营。留在江心的船还得有人盯着。"),
    ])[phase];
    case "relief": return (plan===0 ? [
      "夷陵告急。派出去的援船要逆流走，渡口却得从它离营时起就少守一班。",
      "先船向西绕过江弯，粮船落在后面。回看南岸，空旗位就是调走的人。",
      pressure ? "援军在上游，渡口却有动静。让粮船掉头，谁来接济夷陵？" : "前船临近夷陵，粮船尚在后面。若急着折返，谁能替这支队伍看住后路？",
      pressure ? "回船顺流而下，渡口受压，只能停在江弯外等候。留守的人还得再撑一阵。" : "若能及时抽身，主船顺流回到渡口，粮船随后。西边能不能守住，仍要等消息。",
    ] : [
      "把主力留在渡口，江陵一面能相互接应。西边的守军只能靠手边的积储。",
      "巡船向渡口集中，粮船就近接应。夷陵的求援还得穿过江弯。",
      pressure ? "渡口受压，主力可以就近补位。上游到这里还有一段逆水路。" : "渡口暂时无警。此时再分兵，逆流西上还赶得及吗？",
      pressure ? "巡船守在江心，补给仍能从营前送到。夷陵方向依然没有援船。" : "巡船收回南岸，主力得以轮换。上游没有等到这批兵粮。",
    ])[phase];
    case "gate": return (plan===0 ? [
      "从城头能望见牛金被围。骑兵能冲出去，接到的人却都得从同一道门回来。",
      "先骑到壕边，接应留在门外。若后队也挤上去，谁给回骑让路？",
      "出援的人越过沟壕，试着接近牛金。要带人折回，先得稳住来时的通道。",
      pressure ? "壕边受阻，回骑停在沟外。城头看得到这支队伍，门内的人却接不上。" : "若壕口仍通，回骑带人循原路进门。最后一队没过壕以前，谁来守门？",
    ] : [
      "先把门关住，留骑兵在城内。城头能看见围中动静，能接到人吗？",
      "把预备兵调到城头，器械从城内送来。城门和沟壕都隔在牛金身后。",
      "器械到位，守军可以轮换。城外的人若要回城，仍得自己过沟。",
      pressure ? "敌军若压到壕边，城里尚有兵，门外却没有接应的人。" : "壕边暂时还通，城门依旧关着。等到围中有人靠近，再开门要多久？",
    ])[phase];
  }
}
