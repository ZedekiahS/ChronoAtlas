import type { Battle } from "./battleProgress.ts";
import type { MapYearChange } from "./compiledMapControl.ts";

type Text = { zh: string; en: string };
/** Blocks that changed hands in the course of a battle, named by the town the records speak of. */
type Change = {
  blocks: string[]; place: Text; to: Text;
  /** Who holds the place at the end, by the map's own key. Given where the year map hatches it in the colour of the side that lost it. */
  holder?: string;
};
export type BattleEntrance = {
  mode: Battle["mode"];
  name: Text;
  title: Text;
  /** The flag on the year rail stands here. */
  year: number;
  /** The years of the story. In each of them the year map offers the battle. */
  from: number;
  /** The last act. A reader who has finished stands in this year. */
  end: number;
  /** Shown before anything is played, so it may ask but never tell how the battle ends. */
  question: Text;
  seats: Text[];
  /** Where the mark stands, and the view that shows it with its surroundings. */
  site: [lon: number, lat: number];
  view: [lon: number, lat: number, width: number];
  /** The first is the battle itself and carries the tag in lists. */
  events: string[];
  /** Told only to a reader who has reached the end. */
  closing: Text;
  changes: Change[];
};

const people = (zh: string, en: string): Text => ({ zh, en });
const caoCao = people("曹操", "Cao Cao"), liuBei = people("刘备", "Liu Bei"), sunQuan = people("孙权", "Sun Quan");
const toWei = people("归魏", "to Wei"), toSun = people("归孙权", "to Sun Quan"), toLiu = people("归刘备", "to Liu Bei");
const place = (zh: string, en: string, blocks: string[], to: Text, holder?: string): Change => ({ blocks, place: { zh, en }, to, holder });

// The map page reads this before any battle is loaded, so nothing here may import one.
export const battleEntrances: BattleEntrance[] = [
  {
    mode: "guandu", name: people("官渡", "Guandu"), title: people("官渡 · 曹袁推演", "Guandu, from two sides"),
    year: 200, from: 200, end: 200,
    question: people("袁绍大军南下，曹操兵少，粮也不多。换成你来下令，走哪一步？",
      "Yuan Shao marches south. Cao Cao has fewer men and little grain. What would you order?"),
    seats: [caoCao, people("袁绍", "Yuan Shao"), liuBei],
    site: [114.05, 34.75], view: [115, 34.9, 16],
    events: ["china-200-guandu", "china-200-cao-cao-raids-wuchao", "china-200-guan-yu-slays-yan-liang"],
    closing: people("曹操守住了官渡，袁绍退回河北。河北还在袁家手里。",
      "Cao Cao held Guandu and Yuan Shao withdrew. The north still belonged to the Yuan family."),
    changes: [place("下邳", "Xiapi", ["下邳郡"], people("归曹操", "to Cao Cao"), "曹操")],
  },
  {
    mode: "red-cliffs", name: people("赤壁", "Red Cliffs"), title: people("赤壁 · 三方推演", "Red Cliffs, from three sides"),
    year: 208, from: 208, end: 209,
    question: people("荆州降了，曹操顺江东下。换成你来下令，走哪一步？",
      "Jing Province has surrendered and Cao Cao sails east. What would you order?"),
    seats: [liuBei, caoCao, sunQuan],
    site: [113.62, 29.87], view: [112.6, 29, 26],
    events: ["china-208-red-cliffs", "china-208-liu-cong-surrenders-jingzhou", "china-208-sun-liu-alliance-formed", "china-208-zhuge-liang-envoy-to-sun-quan"],
    closing: people("曹操退回北方，荆州分到了三家手里。", "Cao Cao withdrew north. Three powers now shared Jing Province."),
    changes: [
      place("江陵", "Jiangling", ["南郡"], toSun, "孙吴"), place("夷陵城", "The town of Yiling", ["宜都郡"], toSun),
      place("襄阳", "Xiangyang", ["襄阳郡"], people("归曹操", "to Cao Cao")),
      place("武陵、桂阳、零陵", "Wuling, Guiyang and Lingling", ["武陵郡", "桂阳郡", "零陵郡"], toLiu),
      // Part of Changsha soon went to Zhou Yu, so the map of 209 colours it for no one.
      place("长沙", "Changsha", ["长沙郡"], people("太守降刘备", "its governor submits to Liu Bei")),
    ],
  },
  {
    mode: "jingzhou", name: people("襄樊", "Fancheng"), title: people("襄樊 · 三方推演", "Fancheng, from three sides"),
    year: 219, from: 219, end: 219,
    question: people("关羽要北上打樊城，身后的江陵也得有人守。换成你来下令，走哪一步？",
      "Guan Yu wants to march on Fancheng, and Jiangling behind him needs guarding. What would you order?"),
    seats: [people("关羽", "Guan Yu"), people("曹仁", "Cao Ren"), caoCao, sunQuan, people("吕蒙", "Lü Meng"), people("士仁", "Shi Ren")],
    site: [112.13, 32.1], view: [112.2, 31, 18],
    events: ["china-219-guan-yu-defeated-by-sun-quan", "china-219-hanzhong-and-jingzhou-crisis"],
    closing: people("樊城守住了。关羽丢了江陵，死在临沮。", "Fancheng held. Guan Yu lost Jiangling and was killed at Linju."),
    changes: [
      place("江陵、公安", "Jiangling and Gong'an", ["南郡"], toSun, "孙吴"), place("宜都", "Yidu", ["宜都郡"], toSun, "孙吴"),
      place("秭归", "Zigui", ["建平郡"], toSun, "孙吴"),
    ],
  },
  {
    mode: "yiling", name: people("夷陵", "Yiling"), title: people("夷陵 · 吴蜀推演", "Yiling, from two sides"),
    year: 222, from: 221, end: 222,
    question: people("刘备领兵沿江东下，孙权派陆逊去挡。换成你来下令，打还是等？",
      "Liu Bei advances down the Yangtze and Sun Quan sends Lu Xun to stop him. Would you strike or wait?"),
    seats: [liuBei, sunQuan, people("陆逊", "Lu Xun")],
    site: [111.43, 30.52], view: [111, 30.6, 16],
    events: ["china-222-yiling", "china-222-lu-xun-fire-attack-yiling"],
    closing: people("刘备退到白帝城，吴蜀又讲和了。", "Liu Bei fell back to Baidi, and Wu and Shu made peace again."),
    changes: [
      place("夷陵一带", "Around Yiling", ["宜都郡"], people("孙吴收回", "retaken by Wu"), "孙吴"),
      place("秭归", "Zigui", ["建平郡"], people("蜀汉占过，又退出", "held by Shu, then abandoned")),
    ],
  },
  {
    mode: "gaoping", name: people("高平陵", "Gaoping"), title: people("高平陵 · 两方推演", "Gaoping Tombs, from two sides"),
    year: 249, from: 248, end: 249,
    question: people("天子要出城谒陵，曹爽兄弟也想跟去。太傅司马懿病在家里。换成你，走哪一步？",
      "The emperor leaves for the tombs and Cao Shuang's brothers want to go along. Sima Yi lies ill at home. What would you do?"),
    seats: [people("曹爽", "Cao Shuang"), people("司马懿", "Sima Yi")],
    site: [112.62, 34.72], view: [112.7, 34.4, 14],
    events: ["china-249-gaoping-tombs"],
    closing: people("没有城池易手。换了手的，是京城的兵权和朝政。",
      "No town changed hands. What did was the capital's troops and the government."),
    changes: [],
  },
  {
    mode: "shu-fall", name: people("灭蜀", "Shu"), title: people("灭蜀之战 · 推演", "The campaign against Shu"),
    year: 263, from: 263, end: 264,
    question: people("魏军几路攻蜀，姜维还远在沓中。换成你来下令，先守哪里，还是先攻哪里？",
      "Wei attacks Shu on several roads while Jiang Wei is far off at Tazhong. Where would you defend, or strike, first?"),
    seats: [people("刘禅", "Liu Shan"), people("姜维", "Jiang Wei"), people("诸葛瞻", "Zhuge Zhan"),
      people("诸葛绪", "Zhuge Xu"), people("邓艾", "Deng Ai"), people("钟会", "Zhong Hui")],
    site: [105.52, 32.12], view: [104.6, 29.6, 30],
    events: ["china-263-shu-han-conquered", "china-263-liu-shan-surrenders-to-wei"],
    closing: people("刘禅降了魏，蜀地归了魏。邓艾和钟会都没能回到洛阳。",
      "Liu Shan surrendered and Shu passed to Wei. Neither Deng Ai nor Zhong Hui returned to Luoyang."),
    changes: [
      place("成都", "Chengdu", ["蜀郡"], toWei), place("汉中", "Hanzhong", ["汉中郡"], toWei),
      place("武都、阴平", "Wudu and Yinping", ["武都郡", "阴平郡"], toWei),
      place("蜀中其余各郡", "The rest of Shu", ["梓潼郡", "广汉郡", "东广汉郡", "巴西郡", "巴郡", "巴东郡", "涪陵郡", "江阳郡", "犍为郡", "汶山郡", "汉嘉郡"], toWei),
      place("南中各郡", "The southern commanderies", ["牂柯郡", "越嶲郡", "朱提郡", "建宁郡", "云南郡", "永昌郡", "兴古郡"], toWei),
    ],
  },
];

// The six flags of the ordinary map have their own playback stops. A topic
// can also tell a parallel story in the same year without replacing its flag.
export const hanzhongEntrance: BattleEntrance = {
  mode: "hanzhong", name: people("汉中", "Hanzhong"), title: people("汉中之战 · 推演", "The Hanzhong campaign"),
  year: 215, from: 215, end: 219,
  question: people("曹操已进南郑。往南是蜀道，身后是秦岭。前线催兵，谁来运粮，谁留在田里？",
    "Cao Cao has entered Nanzheng. How much work can the households of Shu spare for a frontier in the mountains?"),
  seats: [caoCao, liuBei, people("诸葛亮", "Zhuge Liang")],
  site: [107.03, 33.07], view: [106.7, 32.7, 15], events: [],
  closing: people("曹操退回长安，刘备取得汉中。再往东看，同年秋天的荆州还有一场危局。",
    "Cao Cao withdrew to Chang’an and Liu Bei held Hanzhong. Another crisis followed in Jing Province that autumn."),
  changes: [place("汉中", "Hanzhong", ["汉中郡"], toLiu, "蜀汉")],
};
const qishanEntrance: BattleEntrance = {
  mode: "qishan", name: people("第一次北伐", "First Northern Expedition"),
  title: people("诸葛亮第一次北伐 · 推演", "Zhuge Liang’s First Northern Expedition"),
  year: 228, from: 228, end: 228,
  question: people("从汉中出兵，消息来回要走山路。前军等不到你的回信，谁能替你临阵决断？",
    "Beyond the mountains, orders take time. Who can lead the vanguard without waiting for your reply?"),
  seats: [people("诸葛亮", "Zhuge Liang"), people("曹叡", "Cao Rui"), people("马谡", "Ma Su"), people("王平", "Wang Ping"), people("张郃", "Zhang He")],
  site: [105.27, 34.25], view: [106.3, 34, 13], events: [],
  closing: people("蜀军退回汉中。南安、天水、安定一度响应诸葛亮，后来都由魏军平定。",
    "The Shu army withdrew to Hanzhong. Nan’an, Tianshui and Anding rallied to Zhuge Liang before Wei restored control."),
  changes: [["南安", "Nan’an"], ["天水", "Tianshui"], ["安定", "Anding"]].map(([zh, en]) =>
    place(zh, en, [zh + "郡"], people("响应后复归魏", "returned to Wei"), "曹魏")),
};
export const topicCampaigns = [...battleEntrances, hanzhongEntrance, qishanEntrance].sort((a, b) => a.year - b.year);
export const topicBattleInYear = (year: number) => battleInYear(year) ?? topicCampaigns.find(({ from, end }) => from <= year && year <= end);
export const entranceOf = (mode: Battle["mode"]) => topicCampaigns.find(battle => battle.mode === mode)!;
/** A flag on the ordinary map offers one battle or none. */
export const battleInYear = (year: number) => battleEntrances.find(({ from, end }) => from <= year && year <= end);
/** How long the yearly playback stays on a year, in milliseconds. In the year of a flag there is a card to read,
    but a reader who presses play there wants to move on. */
export const playbackDelay = (year: number, playedFrom: number | null) =>
  year !== playedFrom && battleEntrances.some(battle => battle.year === year) ? 6000 : 1500;
export const battleOfEvent = (eventId: string) => battleEntrances.find(({ events }) => events.includes(eventId));

// A campaign can span several years. A gold outline marks a result of the campaign,
// even if that place has no documented handover in its final year.
export function battleMapResult(battle: BattleEntrance | undefined, yearChanges: ReadonlyMap<string, MapYearChange>) {
  if (!battle?.changes.length) return;
  const blocks = new Map(battle.changes.flatMap(change => change.blocks.map(id => [id, change] as const)));
  const inBattle = new Set<string>();
  const other = new Set<string>();
  for (const [id, change] of yearChanges) {
    if (change.kind !== "handover") continue;
    (blocks.has(id) ? inBattle : other).add(id);
  }
  return { blocks, inBattle, other };
}
export type BattleMapResult = NonNullable<ReturnType<typeof battleMapResult>>;

export function battleResultKeys(result: BattleMapResult, byFaction: boolean) {
  const keys = [{
    id: "battle-result", label: `本战战果 · ${result.blocks.size} 块`,
    ids: [...result.blocks.keys()],
    note: byFaction && result.inBattle.size ? "斜纹底色为易手后势力" : "",
  }];
  if (byFaction && result.other.size) {
    keys.push({ id: "other-handover", label: `同年其他易手 · ${result.other.size} 块`,
      ids: [...result.other], note: "斜纹底色为易手前势力" });
  }
  return keys;
}

export function battleView({ view: [lon, lat, width] }: BattleEntrance, project: (lon: number, lat: number) => [number, number]) {
  const [x, y] = project(lon, lat);
  return [x - width / 2, y - width * .4, width, width * .8].join(" ");
}
