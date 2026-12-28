import { guanduSources as s } from "./guanduSources.ts";
import type { Passage, PassageView } from "./passageTypes.ts";

// Distances are fractions of the drawn track. Counters represent assignments,
// never a head count. No other seat's order, or historical result, enters a field.
export const yuan = "#67439e", cao = "#ac321c", grain = "#046e60";
const torch = "#b96512";

export function patrol({plan,phase,pressure,reserve}:PassageView) {
  const outer = plan === 0;
  const moved = phase > 0;
  const watch = outer ? [0,.4,.76,1][phase] : [0,.27,.63,1][phase];
  const alarm = pressure && (outer ? phase >= (reserve ? 1 : 2) : phase === 3);
  return {outer,watch,alarm,frontCovered:!outer || !moved,cart:[.06,.27,.6,.88][phase]};
}

export function sortie({plan,phase,pressure,reserve}:PassageView) {
  const raid = plan === 0;
  const contact = pressure && phase >= (reserve ? 1 : 2);
  const at = raid
    ? [0,.39,pressure ? .54 : .62,pressure ? .29 : .94][phase]
    : [0,.64,1,.04][phase];
  return {raid,at,contact,returning:phase === 3 && (!raid || pressure),home:!raid || phase === 0};
}

export function reinforce({plan,phase,pressure}:PassageView) {
  const north = plan === 0;
  const stalled = pressure && phase >= 2;
  const northAt = [0,.23,stalled ? .43 : .58,stalled ? .43 : .91][phase];
  const southAt = [0,.26,.55,.88][phase];
  return {north,stalled,northAt,southAt,departed:phase>0};
}

export function atGate({plan,phase,pressure}:PassageView) {
  const split = plan === 0;
  const behind = split && phase>0;
  return {
    behind, attackers:[0,.35,.71,1][phase],
    detachment:split ? [0,.25,.67,1][phase] : [0,.24,.6,1][phase],
    riders:(pressure ? [0,.38,.74,1] : [0,.13,.26,.44])[phase],
    threatened:pressure && !behind && phase>=2,
  };
}

const lights: Pick<Passage,"reserveTitle"|"reserve"> = {reserveTitle:"照明",reserve:["借微光","举火照路"]};
const limits = "明暗、视距、哨位和行军进度均为推想，图中兵马只表示调度方向。";
export const nightPatrol:Passage = {
  title:"袁营 · 粮道上的眼睛",
  steps:["接粮","分派护兵","巡看林缘","传警与接应"],
  sites:[[17,46],[67,7],[67,56],[16,68]],
  condition:"林外",options:["若一路平静","若有人靠近"],...lights,
  legend:[[yuan,"袁军"],[grain,"粮车"],[torch,"亮处可察"]],
  sources:[s.depot,s.screenPlan],
  note:"四十里从袁营起算。沮授所言是建议。这里假设巡守延续至天黑，两军议事的时辰、先后未详。"+limits,
  brief:v=>{
    const {outer,alarm}=patrol(v);
    if (!v.phase) return "粮车要从北面下来。营前有兵，粮道东侧却隔着一片树林。要从前线抽人去看吗？";
    const lamp = v.reserve ? "举火看得远，林外的人也能看见火光。" : "不举火，近处才能辨清人影。";
    if (v.phase===1) return (outer
      ? alarm ? "巡哨刚离营，火光边缘似有人影，还辨不出身份。" : "拨出一队赶往林边。粮车照走，前线少了一队可调的兵。"
      : "护兵转向南面。粮车只靠原队照看，隔着树看不到外面的路。") + lamp;
    if (v.phase===2) return (outer
      ? alarm ? "外哨在林边发现人影，能先往粮道传信。信送到了，粮车该停还是继续走？" : "外哨已经看住林口。粮车从哨后经过，南面若有急报，护兵一时赶不回去。"
      : "人都守在营前。粮队拐弯时，车后的人看不见林外有没有人跟来。") + lamp;
    if (alarm) return outer
      ? "先前的警讯能送到车队。若要回头增援前线，须从林边再走一趟。"
      : "直到车队快进营，随车的人才发现侧面有人。能否整队接应，取决于这段距离。";
    return outer ? "车队将到营前。外围没有传来警报，抽出去的兵却还在林口。" : "车队将到营前。守军随时能接应，但林外始终没有自己的眼线。";
  },
};

export const nightRaid:Passage = {
  title:"曹营 · 暗路与归途",
  steps:["听报","离营","摸到林口","去留之间"],
  sites:[[14,93],[91,63],[63,10],[35,20]],
  condition:"途中",options:["若未遇哨","若遇巡哨"],...lights,
  legend:[[cao,"曹军"],[grain,"回营方向"],[torch,"亮处可察"]],
  sources:[s.arrival,s.doubt],
  note:"将骄卒惰是许攸的说法。来投时辰未详。图中只标报称的位置，绕行、遇哨和回撤均是假设。"+limits,
  brief:v=>{
    const {raid,contact}=sortie(v);
    if (!v.phase) return "许攸说粮车在北面宿营。隔着袁军和树林，你在营里看不到那里。是带兵绕过去，还是先等一趟回报？";
    const lamp = v.reserve ? "举火能认路，也可能先暴露自己。" : "借微光行进，远处仍看不清。";
    if (v.phase===1) return (raid ? "轻兵绕出营外，营门只剩留守的兵。" : "主力守营，先让斥候沿田边查路。")
      + (contact ? "火光边缘闪过人影。" : "") + lamp;
    if (v.phase===2) return (contact ? "前方出现巡哨，看不清身后还有多少人。"
      : raid ? "前队绕过密林，仍未见粮车。此刻本营若有急报，送信要绕多远？" : "斥候停在能望见北路的地方。这里离报称的粮营还有一段距离。") + lamp;
    return !raid ? "斥候带回的只有沿途见闻。"+(contact ? "有巡哨，不等于粮车仍在。" : "没有遇哨，也不能断定前面无人。")+"再出发，粮车可能已经开拔。"
      : contact ? "若为避开巡哨折回，轻兵仍得循侧路走。前队尚在林中，本营守军还得独撑。"
        : "前队到了报称的外围。雾里能辨出一点火光，守备虚实仍不清楚。掉头回营还得再绕一趟。";
  },
};

export const relief:Passage = {
  title:"天明 · 两营争兵",
  steps:["粮营告急","主力离营","两路拉开","接应缺口"],
  sites:[[17,46],[78,11],[18,85],[29,24]],
  condition:"北路",options:["若道路通畅","若通道受阻"],
  legend:[[yuan,"宽线为主力"],[grain,"运粮路"],[torch,"× 缺口或路阻"]],
  sources:[s.rescue,s.attack,s.counter],
  note:"《张郃传》载张郃与郭图争论的两策。图中主次两路、道路阻塞与留守空缺是为比较而设，未据此推算双方兵数或战果。",
  brief:v=>{
    const {north,stalled}=reinforce(v);
    if (!v.phase) return "北面是粮营，南面是曹营。两条路都从你脚下出发，能迅速调走的主力只有一支。";
    if (v.phase===1) return north ? "主力沿粮道北上。营前留下的人少，南面还有谁能牵住曹军？" : "主力南下压向曹营。北路只拨出小队，淳于琼得先撑住。";
    if (stalled) return north ? "救兵与粮车挤在同一处弯道。主力就在路上，却顾不到粮营，也顾不到身后的营门。"
      : "小队堵在北路。即便主力已压到曹营，能不能及时解掉北面的围？";
    if (v.phase===2) return north ? "救兵与运粮队相向而行。粮车得在路旁让出空当，前线接粮就晚一步。" : "南面的队伍靠近曹营，北面的队伍却很薄。若曹营迟迟攻不下，哪边先等不起？";
    return north ? "主力逼近粮营，身后只剩一线接应。即便守住营门，粮还得能运回去。" : "主力抵近曹营。守兵多少、对方肯不肯回援，营墙外都看不出来。";
  },
};

export const gate:Passage = {
  title:"天明 · 营门与后路",
  steps:["营门未下","调兵转身","来骑接近","门前与身后"],
  sites:[[24,44],[56,10],[12,70],[86,82]],
  condition:"来骑",options:["若隔得远","若逼得紧"],
  legend:[[cao,"攻营与断后"],[grain,"退路"],[yuan,"已见来骑"]],
  sources:[s.blockRiders],
  note:"《武帝纪》记军中有人请求分兵拒骑。营门、岔路和骑兵距离为情境示意。只画眼前一拨来骑，兵符不代表人数。",
  brief:v=>{
    const {behind,threatened}=atGate(v);
    if (!v.phase) return "营门在前，退路向左下方伸去。右边已能看见一拨骑兵，林后还有多少，你不知道。";
    if (v.phase===1) return behind ? "把一队从营门前抽向岔路。身后有人接应，攻门的第二排却空了。" : "后队也压向营门。多一队人攻门，路口便没有专人拦骑。";
    if (threatened) return "来骑逼近岔口，攻门的人背向来骑。若要收兵，谁能先把退路让出来？";
    if (behind) return v.pressure ? "断后的兵赶到岔口，横在来骑和退路之间。前队少了一排人，能否抢下营门仍未可知。" : "来骑尚远，分出去的人却已经离开营门。现在要把人叫回来，得逆着队伍走。";
    return "来骑还隔着一段路，攻门的人已经集齐。若营门再撑一阵，退路能留到什么时候？";
  },
};
