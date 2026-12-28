import { filmSources as f } from "./guanduFilmSources.ts";
import type { Passage, PassageView } from "./passageTypes.ts";

// One advance on the south bank. In the feint, the first stretch ends at
// the ferry and the baggage stays there when the column turns east.
export function baimaMove({plan,phase,pressure}:PassageView) {
  const feint=plan===1;
  const west=phase<2 || pressure ? 0 : feint ? [0,0,.56,1][phase] : .16;
  return {
    feint,west,
    showBoats:feint && phase===1,
    approach:(feint ? [0,1,1,1] : [0,.53,1,1])[phase],
    east:feint ? [0,0,.41,1][phase] : 0,
    wagons:(feint ? [0,.7,1,1] : [0,.25,.58,.8])[phase],
  };
}

export const baima: Passage = {
  title:"白马告急 · 直救还是佯渡",
  steps:["围城","进军","北岸动静","抵近白马"],
  sites:[[24,90],[9,61],[84,63],[87,13]],
  condition:"袁军", options:["若提防延津","若紧守黎阳"],
  legend:[["#9e321e","曹军"],["#006052","辎重"],["#593e8c","袁军 · 虚影为推想"]],
  sources:[f.besieged,{...f.baima,layer:"正文 · 荀攸献策"}],
  note:"“绍必西应之”是荀攸的预判。直救、北岸警戒范围、辎重停放位置及行军快慢都作情境推想，分步不代表实际时长。",
  brief:({plan,phase,pressure})=>(plan===0 ? [
    "白马在南岸。援兵从官渡径直赶去，不用过河。黎阳的袁军也在隔河看着这条路。",
    "前队直取白马，辎重沿原路跟进。省了去延津的路程，援军从哪边来却容易看清。",
    pressure ? "前队已近围城兵。若袁军紧守黎阳，颜良身后仍有大军接应。"
      : "前队已近围城兵。即便袁军向西派出哨骑，延津没有渡河的动静，能牵走多少人？",
    "后面的辎重也快赶上了。城下的兵还在，若要冲开包围，先得想办法挡住北岸的增援。",
  ] : [
    "白马在东，延津在西。若先去渡口，城中守军就得多撑一程。能让对岸以为你要渡河吗？",
    "人马聚在南岸，船只靠近渡口。做出要渡河的样子，轻兵和辎重都先不过河。",
    pressure ? "轻兵已经转向东。若黎阳不分兵，绕的这一程只让白马多等了一会儿。"
      : "若袁军分兵西应，轻兵便可沿南岸向东急行。两队隔河相背而走，辎重留在延津。",
    pressure ? "轻兵赶到城外，辎重还在渡口。若黎阳大军仍在，能靠这支轻兵冲开包围吗？"
      : "若西去的袁军还没回头，眼前便有个空当。可轻兵甩开了辎重，这一仗能拖多久？",
  ])[phase],
};
