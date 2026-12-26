import { orderKey } from "./qishan.ts";
import type { QishanSide } from "./qishanTypes.ts";

// These are questions to put to a plan, never dispatches or computed outcomes.
// The order of the plans follows the orders at each seat, including both Wang Ping turns.
export type Plan = {
  name: string;
  site: string;
  aim: string;
  supply: string;
  test: string;
  risk: string;
};

const plans: Record<string, Plan[]> = {
  "march-liang": [
    { name: "袭长安", site: "changan", aim: "偏师从子午方向抢城，主力出斜谷接应。", supply: "偏师带粮翻山，出山后指望进城取粮。",
      test: "若长安闭城", risk: "拿不到城粮，偏师的口粮能撑到主力赶来吗？" },
    { name: "攻祁山", site: "qishan", aim: "东面扬言取郿，替西攻祁山的主力争取时间。", supply: "两路分运。西线若久攻不下，粮队得反复走山路。",
      test: "若魏军西援", risk: "魏兵若不在郿停留，箕谷这支兵隔山来得及援西吗？" },
  ],
  "response-liang": [
    { name: "接应三郡", site: "anding", aim: "兵分三路接应吏民，祁山军前留多少人？", supply: "每支队伍都要带粮。有人响应，能否开仓仍未知。",
      test: "若城门不开", risk: "接应的人马在城外等，前军还得分粮给三路。" },
    { name: "集中前军", site: "tianshui", aim: "让各部守在能彼此照应的地方，迎击援兵。", supply: "把粮集中给前军，远处响应的吏民还得自己支撑。",
      test: "若援兵绕行", risk: "魏军若绕开前军直赴安定，远处的人还能等吗？" },
  ],
  "response-rui": [
    { name: "守关中", site: "mei", aim: "把兵留在关中，看住出山的谷口。", supply: "守军离关中粮源近，西边城中余粮却难查清。",
      test: "若西线告急", risk: "回援还要过山。陇右的守军等得起吗？" },
    { name: "分兵迎击", site: "changan", aim: "一支看守郿县，一支向西接应陇右。", supply: "郿县要留粮，给西援人马的粮也得有人护送。",
      test: "若谷口增兵", risk: "向西派出的人马越多，越难回头支援郿县。" },
  ],
  "vanguard-liang": [
    { name: "马谡", site: "qishan", aim: "主帅与前将熟悉彼此的用意，隔山如何传令？", supply: "沿山路送粮、送信，都要前军派人接应。",
      test: "若军令迟到", risk: "前线等不到回令，参军能让各营听他调遣吗？" },
    { name: "魏延", site: "jieting", aim: "曾经独镇汉中的将领，临机出击能走多远？", supply: "前军若再往外追，粮队离祁山大营就更远。",
      test: "若遇战机", risk: "前将追出山口，谁留下接应后队？" },
    { name: "吴壹", site: "jieting", aim: "由众人推举的宿将领兵，先让各营在哪里会齐？", supply: "各营分头上路，得约定粮队跟谁走。",
      test: "若各营失联", risk: "山路分岔，资历能让各营在同一处会合吗？" },
  ],
  "camp-su": [
    { name: "据城望山", site: "town", aim: "以城为依托，分出人手看守山势。", supply: "从城边去水边要走平地，城内有无水井未详。",
      test: "若魏军先登高", risk: "城边的动静可能被看见，派谁掩护出城取水？" },
    { name: "登山护水", site: "hill", aim: "登高看住来路，每次取水都得派人下山。", supply: "从山脚把水运上坡，护卫和挑水的人都要来回走。",
      test: "若魏军扼住山口", risk: "山上能看见水边，能护住往返的每一队人吗？" },
  ],
  "camp-ping": [
    { name: "留营进谏", site: "hill", aim: "留在马谡身边，争取让各营一同改令。", supply: "留下来劝主将，就得另派人查明取水路。",
      test: "若诸营已经动身", risk: "改令即使获准，怎样追上传到各营？" },
    { name: "接应取水", site: "water", aim: "请求带本部下山，先看汲水人在哪里需要护卫。", supply: "本部靠近水源，山上还得派人接手运水。",
      test: "若山路难传信", risk: "水边有险时，山上的人能及时看到你的信号吗？" },
  ],
  "water-he": [
    { name: "抢攻山脚", site: "hill", aim: "趁山上可能还没站稳，先向坡下压过去。", supply: "兵力用在攻山，蜀军可能仍能轮番取水。",
      test: "若蜀军已列阵", risk: "对手在高处等你，先上坡的兵往哪儿退？" },
    { name: "先扼水路", site: "water", aim: "把兵调到水边，逼守山的人走下来。", supply: "守住水路也要吃粮。山上还存多少水，看不出来。",
      test: "若蜀军合力冲关", risk: "守路的兵摊得太开，哪一队能扛住合力一冲？" },
  ],
  "water-ping": [
    { name: "分队接应", site: "water", aim: "派小队沿不同方向接人，约好在哪里会合。", supply: "取水路已断，收拢的人越多，越要尽早离开。",
      test: "若魏军追来", risk: "各队隔开搜寻，遇到追兵谁能伸手接应？" },
    { name: "聚兵鸣鼓", site: "hill", aim: "把人留在一处，让散兵循着鼓声靠近。", supply: "在原地等同袍，聚起来的人靠随身的水能等多久？",
      test: "若魏军循声逼近", risk: "鼓声传得远，能否在追兵之前把人带走？" },
  ],
  "return-liang": [
    { name: "撤权留任", site: "hanzhong", aim: "人已退回汉中。留下参军整理军情，移交兵权。", supply: "从西县迁出的千余家也要吃粮，清点辎重时谁来照料？",
      test: "若诸将不服", risk: "军前违令还能留在幕府，下一封军令如何取信各营？" },
    { name: "军法重处", site: "jieting", aim: "以街亭违令问责，原来的谋议差事由谁接手？", supply: "箕谷收回的军资要交接，汉中要清点军粮和家口。",
      test: "若幕府缺人", risk: "两路军情都要核清，谁能接下熟悉军务的参军所做的事？" },
  ],
};

export function plansAt(index: number, side: QishanSide) {
  return plans[orderKey(index, side)];
}
