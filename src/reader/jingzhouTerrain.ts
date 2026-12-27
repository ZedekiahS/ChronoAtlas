import type { JingzhouSource } from "./jingzhouSources.ts";
import type { SeatId } from "./jingzhouSeat.ts";
import { floodReport, sites as floodSites } from "./fanWater.ts";

export type Phase = 0 | 1 | 2;
export type Field = Extract<SeatId, "seal" | "fan" | "rear" | "alliance" | "arrow" | "gate" | "chase">;
type Point = [number,number];
type Ground = {
  title: string;
  ground: "jianghan" | "flood" | "gongan" | "upstream";
  sites: Point[];
  steps: [string,string,string];
  actions: [string,string];
  sources: JingzhouSource[];
  conditions?: string[];
};
export type Lane = {
  side: "liu" | "cao" | "sun" | "grain";
  name: string;
  d: string;
  at: number;
  unit: "infantry" | "courier" | "boat" | "cart";
  awaitingLanding?: boolean;
};
type Projection = {
  report: string;
  lanes: Lane[];
  risk: Point;
  guard?: { front: number; jiangling: number; gongan: number };
  signal?: Point;
};

export function fieldFor(index:number, side:string): Field | undefined {
  if (index === 0 && side === "liu") return "seal";
  if (index === 1 && side === "cao") return "fan";
  if (index === 3) return side === "liu" ? "rear" : side === "sun" ? "alliance" : undefined;
  if (index === 4 && side === "liu") return "arrow";
  if (index === 5) return side === "liu" ? "gate" : side === "cao" ? "chase" : undefined;
}

// Position labels beside the same city on every regional view. Only the close-ups change scale.
const fan: Point = [45,10], xiang: Point = [28,32], camp: Point = [74,34];
const jiangling: Point = [25,64], gongan: Point = [69,91], road: Point = [28,46];
export const fields: Record<Field, Ground> = {
  seal: {
    ground:"jianghan", title:"江陵 · 从江边到汉水", sites:[[13,11],jiangling,road,fan,gongan],
    steps:["印到江陵","渡江集结","出兵与留守"], actions:["调动人马","看转运"], sources:["seal","warden"],
  },
  fan: {
    ground:"flood", title:"水围樊城 · 城上与水下", sites:floodSites,
    steps:["水漫樊城","分队调动","受阻之处"], actions:["部署人马","看水路变化"], sources:["planks","crumbling","slipAway"],
    conditions:["水势稍退","围城积水","水势再涨"],
  },
  rear: {
    ground:"jianghan", title:"围樊与守江 · 兵从哪里来", sites:[fan,xiang,camp,jiangling,gongan],
    steps:["两城相望","前后调兵","江防空隙"], actions:["调动守军","看两线变化"], sources:["luchang","rearGuards"],
    conditions:["若江上无警","若下游来警"],
  },
  alliance: {
    ground:"upstream", title:"建业 · 北上还是溯江", sites:[[87,73],[78,13],[43,77],[12,22]],
    steps:["兵船在江上","水陆分途","航路与接应"], actions:["部署兵船","看接应距离"], sources:["rearGuards","xuzhouEasy"],
    conditions:["若沿途无警","若遇巡哨"],
  },
  arrow: {
    ground:"jianghan", title:"箭书到营 · 撤围的次序", sites:[fan,camp,[84,12],road,jiangling],
    steps:["消息未明","先动哪一队","回援与断后"], actions:["调动前队","看归路"], sources:["closeCamp"],
  },
  gate: {
    ground:"gongan", title:"公安 · 一门隔内外", sites:[[19,61],[52,45],[85,79],[17,12],[34,38]],
    steps:["城门未开","门内与门外","能否互援"], actions:["传令到门","看江陵来路"], sources:["atGate"],
  },
  chase: {
    ground:"jianghan", title:"樊城 · 追到哪里收兵", sites:[fan,road,[63,53],jiangling,[83,11]],
    steps:["围解船留","临水收放","追兵与粮车"], actions:["调动追兵","看粮队能否跟上"], sources:["boats","southward"],
    conditions:["若能渡河","若渡口受阻"],
  },
};

// Towns are schematic. The Yangtze ferry, the road between the rivers and the Han crossing
// are separate legs; no transport can sail directly from Jiangling to the siege.
const ferry = "M668 672Q606 584 478 576";
const advance = "M519 477C566 404 455 452 527 373Q579 327 531 275L611 215";
const returnRoad = "M611 215L531 275Q579 327 527 373C455 452 566 404 519 477";
const convoy = "M429 473C485 400 380 427 449 349Q493 306 433 266";
const crossHan = "M611 215Q650 188 648 142";
const west = "M1003 417Q824 553 541 433Q304 309 116 357";
const westGrain = "M1000 454Q800 574 549 463";
const crossing = "M734 124Q816 169 718 244Q657 307 603 369";
const returnGate = "M418 542L626 520Q731 539 887 520";

export function preview(field: Field, plan: number, phase: Phase, condition: number): Projection {
  const first = plan === 0;
  function march(side: Lane["side"], name:string, d:string, mid:number, end = 1, unit: Lane["unit"] = "infantry"): Lane {
    return {side,name,d,at:[0,mid,end][phase],unit};
  }
  function cargo(name:string,d:string,mid:number,end = 1,unit: Lane["unit"] = "cart") {
    return march("grain",name,d,mid,end,unit);
  }
  switch (field) {
    case "fan": return {lanes:[], report:floodReport(plan,phase,condition), risk:[0,0]};
    case "seal": return first ? {
      report:["使者从江陵出发。若先退印，前线和守江的兵暂时不动。","回话的人往西北去。江边的船仍可在两城之间运粮。","等回音的这段时间，江上有兵相应，北路却还没有接上粮队。"][phase],
      lanes:[march("liu","回使","M416 492Q315 348 112 141",.5,1,"courier"),cargo("两城粮船",ferry,.56,1,"boat")],risk:[490,350],
    } : {
      report:["江陵在北岸，公安在南岸。船能把粮送过江，到汉水还要走一段陆路。","军队向北，江陵接粮。公安的船靠岸以后，得另找车马接下一程。","前队抵达汉水南岸。若要再渡水逼近樊城，江边还得留人接下一批粮。"][phase],
      lanes:[march("liu","北上前队",advance,.53),cargo("渡江粮船",ferry,1,1,"boat"),cargo("北运粮车",convoy,0,.69)],risk:[619,176],
    };
    case "rear": {
      const alarm = condition === 1 && phase === 2;
      // Flag groups are relative placements, not unit counts. Reinforce in two waves.
      const moved = first ? phase : 0;
      return {
        guard:{front:2+moved,jiangling:moved>0 ? 1 : 2,gongan:moved>1 ? 1 : 2},
        signal:condition===1 ? [1003,601] : undefined,
        risk:first ? [739,653] : [502,218],
        lanes:first ? [
          march("liu","江陵调兵",advance,1),
          march("liu","公安渡江",ferry,0,1,"boat"),
          {...march("liu","公安援军","M542 544C691 424 501 451 622 361Q682 308 623 275L698 224",0),awaitingLanding:phase<2},
          cargo("粮车",convoy,.27,.65),
        ] : [
          march("liu","调围兵","M478 254Q568 337 693 222",.58),
          cargo("江上粮船",ferry,.5,1,"boat"),cargo("前线转运",convoy,.32,1),
        ],
        report:first
          ? ["樊城在汉水北，襄阳在南。要同时围住两城，你会从长江两岸抽兵吗？","江陵先发一队。公安备船，等第二道调令。先头已近汉水，粮车仍在路上。",
            alarm ? "江上传来警讯。两城各少了一队，若前军回头，还得走完陆路再找船。" : "前线两翼都能增兵。回看江边，两处空旗位就是调走的人，粮道仍要靠他们原先守的渡口。"][phase]
          : ["两城都留兵，能调的只有汉水边这支围军。襄阳和樊城隔水相望。","把襄阳一面的兵移向樊城渡口。江上留守未动，南岸的围线却在变薄。",
            alarm ? "江上有警，两城还能隔江接应。可要补上襄阳一面的空缺，仍得从前线抽人。" : "两城保住转运的人手。前线只换了布置，樊城这面多一队，襄阳那面就少一队。"][phase],
      };
    }
    case "alliance": {
      const sighted = condition === 1;
      return first ? {
        lanes:[march("sun","渡江兵船","M1003 417Q923 365 991 298",1,1,"boat"),
          {...march("sun","北上陆军","M991 298Q1045 183 1140 87",0),awaitingLanding:phase===0},
          cargo("东运粮船","M540 457Q764 557 962 383",.54,1,"boat")], risk:[1056,197],
        report:["北岸有路通徐州，渡江只是头一步。粮船能跟到哪里？","前队靠上北岸，粮船还在追。接下来要把船粮转交车马。","船停江边，陆军越走越远。北面地平路多，骑兵若绕到车队旁边，谁来护粮？"][phase],
      } : {
        lanes:[march("sun","溯江前锋",west,.46,sighted ? .57 : .92,"boat"),cargo("后续粮船",westGrain,.32,sighted ? .73 : 1,"boat")],
        signal:sighted ? [320,345] : undefined, risk:[528,504],
        report:["沿江向西，要逆水经过陆口。江上有没有巡哨，南郡还留了多少兵？","船队来到江弯。岸上能望见开阔水面，等后船靠拢还是先探路？",
          sighted ? "若前面出现巡哨，先船只好放慢。粮船也得停在后面，不能把整队暴露在江面。" : "若江上暂时无警，前船可继续西上。粮船尚在陆口一带，上游守备仍未探明。"][phase],
      };
    }
    case "arrow": return first ? {
      lanes:[march("liu","回援快队",returnRoad,.66),march("liu","断后","M766 209Q708 285 585 301",.21,.73),cargo("先撤辎重","M456 274Q525 342 452 399T422 470",.77)],
      risk:[735,209],
      report:["箭书指向江陵，消息还未证实。围军和辎重都得挤进南归的路。","行李先走，快队随后。断后的人留得越久，就越难跟上前队。","快队接近江陵，后队尚未脱离汉水。若徐晃紧跟，哪一段还能回身接应？"][phase],
    } : {
      lanes:[march("liu","围樊前锋",crossHan,.46),cargo("北运粮车",convoy,.31),march("liu","探使","M710 267Q595 323 628 420L563 504",.56,1,"courier")],
      risk:[522,461],
      report:["守住围线，另派探使去核实箭书。南来的粮车要走多久？","兵压渡口，探使南返。粮队和探使相向而行，消息能否赶在下一批粮以前回来？","兵力仍压在汉水一线。若江陵有变，已经在路上的粮吃完以后怎么办？"][phase],
    };
    case "gate": return first ? {
      lanes:[march("liu","出门使者",returnGate,.47,1,"courier"),cargo("收回守具","M521 335Q401 362 344 487",.48)],
      risk:[623,527],
      report:["城门连着城内街道和江边来路。先开门，能出去谈条件，也会把路让给来人。","使者到门，守具正在撤下。江陵在对岸，隔江的援兵未必知道门已开。","使者出城与吴军接触。若对方沿江边赶往下一处，谁还来得及传警？"][phase],
    } : {
      lanes:[march("liu","登城守军","M418 542L556 521L566 364",.47),cargo("分发守具","M282 426L459 435L529 405",.58)],
      risk:[541,341],signal:phase===2 ? [240,196] : undefined,
      report:["闭门可以把吴军留在城外。想等到江陵接应，消息还得过江。","前队守门，后队上城。城外道路已经封住，粮械只能从城内调来。","向对岸求援，江上仍无确报。城门能挡住城外的人，挡得住城里生变吗？"][phase],
    };
    case "chase": {
      const blocked = condition === 1;
      return first ? {
        lanes:[march("cao","追击前队",blocked ? "M699 90Q745 96 747 137" : crossing,blocked ? 1 : .46),
          march("liu","退军",returnRoad,.57,1),cargo("后方粮车","M944 98Q876 50 738 77",.56)],
        risk:[722,180],
        report:["樊城围解，汉水上仍有对方舟船。抢到岸边的追兵，还得想办法过水。",
          blocked ? "渡口受阻，追兵停在北岸。退军在南岸继续走，两边越离越远。" : "假设前队能过河，粮车还留在樊城一侧。下一程只能先靠随身行粮。",
          blocked ? "兵粮都留在北岸。等到找到船，再追还来得及吗？" : "越过汉水，追兵与粮车隔河相望。再往南，能否接上下一批粮？"][phase],
      } : {
        lanes:[march("cao","收兵","M778 108Q790 47 900 57",.48),
          march("liu","退军",returnRoad,.57),cargo("入城粮车","M1076 133L742 119",.55)],
        risk:[572,383],
        report:["把临水的追兵收回北岸营地，先补给城内。","人马回到城边，粮车不必冒险过水。南岸的退军也在拉开距离。","北岸守军可以轮换。若对方从容收拢队伍，隔着汉水还看得清去向吗？"][phase],
      };
    }
  }
}
