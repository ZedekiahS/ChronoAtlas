import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { GuanduPick } from "./guandu";
import type { GuanduSide } from "./liuBeiItinerary";
import { Dispatch } from "./GuanduCouncil";
import Source from "./GuanduEvidence";

export const questions = {
  trust: {
    label: "消息真假",
    prompt: "荀攸、贾诩都赞成出击。除了许攸的说法，你还能从哪里核实守军的虚实？",
    answers: [
      "你采纳了两位谋士的判断。若许攸说对了粮车的位置，却看错了守军的戒备，你仍可能扑进一座严阵以待的营垒。",
      "你想再找一条消息印证许攸的话。斥候即便找到了粮车，也未必看得出守军是否松懈。",
    ],
  },
  time: {
    label: "出兵时机",
    prompt: "粮车会移动。等斥候查明守备再回来，原先能截住车队的地方还管用吗？",
    answers: [
      "你抢的是车队还没走远的这段时间。若它已经启程，赶到原处也可能扑空。",
      "你用时间换取更可靠的消息。等到查明虚实，车队也许已与袁军主力会合。",
    ],
  },
  camp: {
    label: "本营安危",
    prompt: "你若带精兵出营，袁军却来攻官渡，守军能独自撑到你回来吗？",
    answers: [
      "你把本营交给留守的将领。即便先找到了粮车，还得赶在自家营垒失守前结束战斗。",
      "你亲自坐镇，随时能调兵守营。袁军若按兵不动，你的存粮却在一天天减少。",
    ],
  },
} as const;

export type Inquiry = keyof typeof questions;

// Only render the speaker's evidence. Even collapsed quotations are in the DOM.
export function FieldCounsel({ index, side, inquiry, onInquiry }: {
  index: number; side: GuanduSide; inquiry: Inquiry | null; onInquiry: (key: Inquiry | null) => void;
}) {
  if (side === "liu") return null;
  if (index === 4 && side === "cao") return <>
    <div className="council-sheet">
      <small>史料记载 · 曹营所闻</small>
      <Dispatch label="许攸" text="淳于琼等领兵接粮，将领骄傲，士卒懈怠，可以截击。" source="arrival" />
      <Dispatch label="帐下" text="众人起疑，荀攸和贾诩劝你出兵。两传都没写众人怀疑的理由。" source="doubt" also="dissent"
        note="《荀攸传》后一句的“攸”指荀攸。" />
    </div>
    <section className="guandu-inquiry" aria-label="出兵前的顾虑">
      <small>情境推想 · 你最想核实什么？可选一项</small>
      <div role="group" aria-label="选择顾虑">
        {(Object.keys(questions) as Inquiry[]).map(key =>
          <button type="button" key={key} aria-pressed={inquiry === key}
            onClick={() => onInquiry(inquiry === key ? null : key)}>
            {inquiry === key && <Check aria-hidden="true" />}{questions[key].label}
          </button>)}
      </div>
      <div aria-live="polite">{inquiry && <p>{questions[inquiry].prompt}</p>}</div>
    </section>
  </>;
  if (index === 4) return <div className="council-sheet">
    <small>史料记载 · 袁营议策</small>
    <Dispatch label="沮授" stance="把敌军挡在粮营之外" source="screenPlan"
      text="另派蒋奇领一支兵，在外围截住来劫粮的曹军。" />
  </div>;
  if (index !== 5) return null;
  return <div className="council-sheet">
    {side === "yuan" ? <>
      <small>史料记载 · 袁营两策</small>
      <Dispatch label="张郃" stance="先救粮营" source="rescue" also="counter"
        text="曹营坚固，未必攻得下。淳于琼一旦被擒，我们都可能沦为俘虏。" />
      <Dispatch label="郭图" stance="攻其必救" source="attack"
        text="曹军若得知本营被攻，必会回救，粮营之围自然解开。" />
    </> : <>
      <small>史料记载 · 营门前的请求</small>
      <Dispatch label="左右" text="敌骑渐近，请分兵挡住他们。" source="blockRiders" />
    </>}
  </div>;
}

export function XuYouReview({ inquiry, pick }: { inquiry: Inquiry | null; pick: GuanduPick | undefined }) {
  return <section className="council-review" aria-label="许攸来投复盘">
    {inquiry && typeof pick === "number" && <div className="council-concern">
      <small>情境推想 · 你在意的是{questions[inquiry].label}</small>
      <p>{questions[inquiry].answers[pick]}</p>
    </div>}
    <h3>许攸为何离开袁绍？</h3>
    <div className="council-sheet">
      <small>史料异说 · 点开对读出处</small>
      <Dispatch label="家人" source="xuHouse" stance="《荀彧传》"
        text="许攸家人犯法，审配收捕他的妻儿。传中说他因此发怒，背离袁绍。" />
      <Dispatch label="财利" source="xuMoney" stance="《武帝纪》"
        text="本纪说许攸贪财，袁绍满足不了他，他便投奔曹操。" />
      <Dispatch label="献策" source="xuAdvice" stance="裴注引《汉晋春秋》"
        text="许攸曾建议分兵牵制曹操，另道迎天子。袁绍不从。这里仅记许攸生气，未说他因此投曹。" />
    </div>
    <p>家人被捕和求财未遂，史书各有说法。即便知道许攸为何离开袁绍，能据此断定粮营的虚实吗？</p>
    <details>
      <summary>荀彧预料到许攸会变心吗？<ChevronDown aria-hidden="true" /></summary>
      <p>孔融曾问荀彧，袁绍兵强将众，是否难以战胜。荀彧认为，若许家犯法，留守的审配和逢纪不会通融，许攸就会生变。</p>
      <Source id="xuTalk" /><Source id="xuForecast" />
      <p>这段问答发生在荀彧与孔融之间。曹操当时是否听过这番判断，记载未详。劝曹操出兵的是荀攸和贾诩。</p>
      <Source id="dissent" />
    </details>
  </section>;
}

const aftermath = {
  张郃: "你劝过救粮，如今粮营失守。按《张郃传》，反有人说你盼着己方输。留下申辩，要冒被问罪的险。转投曹营，对方就肯收你吗？",
  郭图: "你主张攻曹营，盼着敌人回援。现在曹营没拿下，粮营也丢了。主公追问时，你会怎样解释当初的判断？",
  袁绍: "攻曹营的军令是你下的。粮营已失，两员大将又降了曹。若先追究献策者的责任，其他人还敢向你报坏消息吗？",
};

export function ZhangHeReview() {
  const [seat, setSeat] = useState<keyof typeof aftermath>("张郃");
  return <section className="council-review" aria-label="乌巢战后责任与自保">
    <details>
      <summary>同样是攻曹营，图的是什么？<ChevronDown aria-hidden="true" /></summary>
      <p>郭图指望曹军回救，给粮营解围。《武帝纪》还记下袁绍对袁谭的说法，他想拿下曹营，让来袭的曹军无处可归。</p>
      <Source id="attack" /><Source id="motive" />
    </details>
    <h3>先有溃败，还是先有倒戈？</h3>
    <div className="council-sheet">
      <small>史料异说 · 同一场败仗，三种记载</small>
      <Dispatch label="先降" stance="《武帝纪》《袁绍传》" source="defect" also="defectYuan"
        text="张郃、高览等人先降曹，接着袁军大溃。" />
      <Dispatch label="先溃" stance="《张郃传》" source="slander"
        text="袁军先溃。郭图说张郃幸灾乐祸、出言不逊，张郃害怕遭谗，转而投曹。" />
      <Dispatch label="计不用" stance="《荀攸传》" source="spurned"
        text="张郃、高览烧掉攻具来降，袁绍随即弃军。曹洪不敢收，荀攸说张郃是计策不被采用，一怒而来。" />
    </div>
    <details>
      <summary>裴松之如何看这处分歧？<ChevronDown aria-hidden="true" /></summary>
      <p>裴松之指出两种记载次序相反，没有替读者裁定哪一种可靠。</p>
      <Source id="collapse" />
    </details>
    <div className="guandu-inquiry">
      <small>情境推想 · 败后如何自处？</small>
      <div role="group" aria-label="换位看败责">
        {(Object.keys(aftermath) as (keyof typeof aftermath)[]).map(name =>
          <button type="button" key={name} aria-pressed={name === seat} onClick={() => setSeat(name)}>
            {seat === name && <Check aria-hidden="true" />}{name}
          </button>)}
      </div>
      <p aria-live="polite">{aftermath[seat]}</p>
    </div>
    <p>《张郃传》把进谗写在战败之后。单凭这段记载，无法断定郭图献策时就想陷害张郃。</p>
  </section>;
}
