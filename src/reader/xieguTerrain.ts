import { lateActs } from "./hanzhongLate.ts";
import type { Passage, PassageView } from "./passageTypes.ts";

const march = lateActs[1];

// Percentages along the same painted road from Yangping to Guanzhong.
// The leading column clears the trestle before a possible obstruction.
// A relay starts *south* of it. It never teleports through a stopped column.
export const trestle = [28, 42] as const;
export function valleyMove({plan,phase,pressure,reserve}:PassageView) {
  const retreat = plan===1;
  const blocked = pressure && phase>=2;
  const front = retreat ? [20,47,82,89][phase] : [0,29,54,78][phase]; // separate spur when holding
  const train = retreat
    ? [[14,10,6],[27,22,17],blocked ? [32,28,24] : [63,47,36],blocked ? [32,28,24] : [82,68,56]]
    : [[84,89,94],[54,70,84],blocked ? [45,50,55] : [34,46,64],blocked ? [45,50,55] : [10,22,37]];
  const guard = retreat ? [2,9,blocked ? 13 : 20,blocked ? 15 : 43][phase] : null;
  const aid = reserve ? (retreat
    ? [26,13,blocked ? 19 : 25,blocked ? 19 : 48]
    : [26,22,15,5])[phase] : null;
  return {retreat,blocked,front,wagons:train[phase],guard,aid};
}

function brief(v:PassageView) {
  const {blocked,retreat,aid} = valleyMove(v);
  if (v.phase===0) return (retreat
    ? "若循来路北撤，前军开道，辎重居中，后卫最后离开阳平。"
    : "刘备据险。若留军阳平，关中的粮队每趟都得走完这些弯道，再过临崖栈道。")
    + (aid!==null ? "先分人把粮留在谷口，随队能带走的就少了。" : "粮随队走，谷口没有存粮。");
  if (v.phase===1) return (retreat
    ? "前军已过栈道，辎重才到南口。后卫仍在山下，前军若回头，先遇到的是自己的车队。"
    : "兵往山前压，粮却还在北面盘道上。隔谷看着很近，驮队得绕过每一道弯。")
    + (aid!==null ? "谷口已分出一队人向南送粮。" : "");
  if (blocked) return (retreat
    ? "辎重挤在栈道南段，前军已到山北。后卫得守着队尾，不能越过辎重。"
    : "粮队堵在栈道北头，后面的粮跟着停下。山前的兵还在耗粮。")
    + (aid!==null
      ? (retreat ? "谷口留粮能接济后卫，却腾不出路。" : "谷口的存粮能先送到阳平，再补一趟仍要等路通。")
      : (retreat ? "要把粮从车上送回队尾，还得抽人逆着队伍走。" : "眼下只能靠营中余粮，能撑多久未详。"));
  if (retreat) return v.phase===2
    ? "辎重拉开间隔过栈道，后卫在南口等最后一批。" + (aid!==null ? "留粮的人正好在这里接上后卫。" : "要补粮就得等队尾赶上前车。")
    : "后卫终于走过栈道。前军已出山，最后一队还得绕过北坡的几道弯。" + (aid!==null ? "接应队随队尾北上。" : "军粮还在前面的辎重里。");
  return v.phase===2
    ? "粮队上了栈道，前后只能排成一列。若有伤员要送回山北，谁先让路？"
    : "头一批粮到阳平，最后一批还在崖边。若再等些日子，就要再走一趟。";
}

export const xiegu:Passage = {
  title:"阳平进退 · 斜谷粮道",
  steps:["山前对峙","分队启程","栈道通行","后队接应"],
  sites:[[10,72],[26,40],[48,49],[91,21],[10,50]],
  condition:"谷道",options:["若通行顺畅","若狭段受阻"],
  reserve:["随军带粮","谷口留粮"],
  sources:[march.proof[0],march.reports[1].source!,march.reports[2].source!],
  note:"《武帝纪》记进军出斜谷，未明言回程走哪条路。北山运米见裴注，路线和余粮未详。《张既传》的问计移到下令前。图中栈道、拥堵、留粮与后卫安排均为情境推想。",
  legend:[["#a53219","前军"],["#006052","粮秣辎重"],["#264c83","后卫与接应"]],
  brief,
};
