import type { GuanduSource } from "./guandu.ts";

type Shot = {
  side: "cao" | "yuan" | "liu";
  title: string;
  text: string;
  source: GuanduSource;
  also?: GuanduSource[];
};

export const guanduWatch: [Shot, Shot, Shot][] = [
  [
    {
      side: "cao", title: "曹操东征", source: "xu", also: ["pei"],
      text: "建安五年正月，曹操亲自率军东征。徐州的刘备驻在小沛，关羽守着下邳。",
    },
    {
      side: "yuan", title: "田丰请战", source: "tian",
      text: "曹操刚一东去，田丰就劝袁绍趁机袭击曹军后方。袁绍以儿子生病为由，没有出兵。",
    },
    {
      side: "liu", title: "刘备北投袁绍", source: "refuge", also: ["pingyuan"],
      text: "刘备兵败，北上投奔袁绍。袁绍的儿子袁谭领兵来迎，两人一道到了平原。",
    },
  ],
  [
    {
      side: "cao", title: "延津佯渡", source: "baima",
      text: "颜良等人围住白马。曹操听从荀攸的建议，先到西面的延津，摆出要渡黄河的架势。",
    },
    {
      side: "yuan", title: "袁军分兵西应", source: "turn",
      text: "从延津渡河，就能绕到袁军背后。袁绍在黎阳听说曹军要渡河，立即分兵向西迎击。",
    },
    {
      side: "cao", title: "轻兵急赴白马", source: "yanliang", also: ["turn"],
      text: "曹操率轻兵折向东，兼程赶赴白马。关羽望见颜良的麾盖，策马冲入阵中，斩了颜良。",
    },
  ],
  [
    {
      side: "cao", title: "沿河西撤", source: "west",
      text: "白马之围解了。曹操带着白马百姓沿黄河向西撤，运送军需的车队也上了路。",
    },
    {
      side: "yuan", title: "袁军渡河", source: "wenchou",
      text: "袁绍率军渡过黄河，在延津以南扎营。他派刘备和文丑领兵出战，追击西撤的曹军。",
    },
    {
      side: "cao", title: "延津迎击", source: "wagons", also: ["wenchou"],
      text: "部分袁军骑兵奔向车队。曹操下令上马，击破追兵。文丑战死，曹军退回官渡。",
    },
  ],
  [
    {
      side: "cao", title: "官渡寄书", source: "withdraw", also: ["xun", "stayed"],
      text: "军粮快吃完了，曹操写信给荀彧，商量退回许县。荀彧回信劝他坚守，曹操留在了官渡。",
    },
    {
      side: "yuan", title: "沮授请缓战", source: "wait", also: ["advance"],
      text: "早在袁军进逼官渡之前，沮授就主张凭着粮多的优势，拖住曹军。袁绍没有采纳，营垒一步步向前推进。",
    },
    {
      side: "liu", title: "刘备南下汝南", source: "runan",
      text: "两军相持期间，汝南的刘辟等人起兵响应袁绍。刘备奉袁绍之命，和他们一道袭扰许县一带。",
    },
  ],
  [
    {
      side: "yuan", title: "接应粮车", source: "screen",
      text: "袁绍派淳于琼等人接应粮车。沮授建议另派蒋奇在外围护粮，防备曹军劫粮，袁绍没有采纳。",
    },
    {
      side: "cao", title: "许攸献策", source: "arrival",
      text: "袁绍的谋士许攸投奔曹操。他说护粮的将领骄傲，士卒松懈，建议曹操出兵截击。",
    },
    {
      side: "cao", title: "五千步骑夜行", source: "raid",
      text: "曹操留下曹洪守卫大营，亲率五千步兵和骑兵连夜出发。天刚亮，曹军就赶到了乌巢。",
    },
  ],
  [
    {
      side: "yuan", title: "乌巢告急", source: "rescue",
      text: "曹军猛攻乌巢。张郃催袁绍赶快发兵救粮营，郭图却主张攻打曹操的大营，逼他回援。",
    },
    {
      side: "yuan", title: "兵分两路", source: "split",
      text: "袁绍只派轻骑去救淳于琼，把重兵调去攻打曹营。曹洪守住了大营，袁军没能攻下。",
    },
    {
      side: "cao", title: "曹军攻破乌巢", source: "riders", also: ["escape", "collapse"],
      text: "袁军的援骑越来越近。曹操没有分兵拦截，曹军继续猛攻，攻破乌巢。袁军溃散，袁绍父子渡河北逃。",
    },
  ],
];
