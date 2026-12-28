import { filmSources as f } from "./guanduFilmSources.ts";
import type { Passage, PassageView } from "./passageTypes.ts";

const cao = "#9e321e", yuan = "#593e8c", supply = "#076054";

// Lengths in drawing units. Both forks share the first 250 units through the ferry.
export const landing = 250;
export function crossing({plan,phase,pressure}:PassageView) {
  const pursue = plan===1;
  const fallBack = pressure && phase===3;
  const lead = [0, 187, 387, fallBack ? (pursue ? 306 : 130) : 513][phase];
  const army = pursue ? [0,0,116,fallBack ? 192 : 334][phase] : 0;
  const grain = [0, .37, .66, pursue ? (fallBack ? .66 : 1) : .81][phase];
  return {pursue,fallBack,lead,army,grain};
}

export function slope({plan,phase,pressure}:PassageView) {
  const wait = plan===1;
  const scatter = !pressure && phase>=2;
  const ride = wait ? (phase===3 && scatter ? 1 : 0) : [0,.53,1,1][phase];
  const convoy = [0,.20,.34,wait || scatter ? .34 : .66][phase];
  const pursuit = [0,.38,.78,1][phase];
  return {wait,scatter,ride,convoy,pursuit};
}

export const yanjin:Record<string,Passage> = {
  yuan:{
    title:"延津 · 谁能回到北岸",
    sites:[[18,8],[34,48],[13,92],[83,87],[86,9]],
    steps:["临河集兵","前队先渡","两岸接应","进退争渡"],
    condition:"南岸",options:["若道路畅通","若前队折返"],
    sources:[f.west,f.cross],
    note:"沮授劝留主力见裴注引《献帝传》。渡口形状、渡船调度和折返次序是为比较两案所作的推想。",
    legend:[[yuan,"袁军"],[supply,"粮运"],[cao,"沿河车队"]],
    brief:v=>(v.plan===0 ? [
      "延津在两军之间。主力留北岸，前队渡河以后，身后只剩一处接应。",
      "前队渡河，后军留在营旁。黎阳送来的粮车也还在北岸。",
      "前队转向官渡，离渡口渐远。主力守得住北岸，要帮南岸的人还得先过河。",
      v.pressure ? "前队沿原路回来，渡船可以腾出来接人。退得回来，官渡方向却得先放下。" : "前队继续南下，渡口还能调船接济。路越走越远，求援就越难赶上。",
    ] : [
      "曹军车队正沿南岸西行。要追上去，前骑、后军和粮车得先后挤过这里。",
      "前骑先渡，主力紧跟到水边。后面的粮车得给人马让路。",
      "前骑转向车队，后军还在水上。此时若要折回，能借哪条船？",
      v.pressure ? "前骑折回南岸渡头，迎面是还在南渡的后军。北岸粮车也只好停下等。" : "主力跟上前骑，粮车才到北岸渡头。追兵离车队近了，离粮草却远了。",
    ])[v.phase],
  },
  cao:{
    title:"延津南 · 坡下等到何时",
    sites:[[26,43],[25,8],[83,91],[73,16]],
    steps:["登垒望骑","人车西行","看清来势","进退一刻"],
    condition:"来骑",options:["若分头抢车","若整队逼营"],
    sources:[f.lookout,f.fallback,f.bait],
    note:"《武帝纪》记驻兵南阪下、登垒瞭望。营垒与坡道的相对位置、骑兵视界和分路进退只作示意。",
    legend:[[cao,"曹军"],[supply,"辎重"],[yuan,"来骑"]],
    brief:v=>(v.plan===0 ? [
      "登垒能望得远。先收骑兵回营，靠近车队的人却得自己沿路赶来。",
      "骑兵先退。人车走在低处，追骑从远处转来，车队还隔着一段坡路。",
      v.pressure ? "追骑没有散开，正向营前压来。骑兵已在垒内，车队还没进来。" : "骑兵已收回营里。追兵分向辎重，此时再出营，要多走一段路。",
      v.pressure ? "守军还有营垒遮护。车队虽能继续向西，抵近营门时仍要人接应。" : "坡下无人掩护，车队停在路上。守住营门，能不能保住人和粮？",
    ] : [
      "登垒望来骑，兵先留在坡下。追兵还远，车队却在一辆辆经过。",
      "车队进入坡前，骑兵暂不出动。此时冲出去，对面还是一整队人马。",
      v.pressure ? "追兵越过车队一侧，仍然成队逼近。坡下的人还等得到空隙吗？" : "有的骑兵转向车队，队形开始拉开。再等一刻，车上的粮还保得住吗？",
      v.pressure ? "没有等到分兵，骑兵仍在坡下。追骑越近，回营的路越难保全。" : "趁追骑散开，从坡下冲向车队。两队骑兵之间还有空隙，能抢在他们合拢前赶到吗？",
    ])[v.phase],
  },
};
