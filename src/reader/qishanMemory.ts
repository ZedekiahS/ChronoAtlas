type RecordBook = Record<string, string>;
export const criteria = [
  { label: "领会军意", question: "军令来不及再发，谁最懂你要他守住什么？", revisit: "谈兵时能领会主帅的意思，如何确保到了阵前仍肯照办？" },
  { label: "临阵独断", question: "若前军和大队失去联络，谁能自己拿定主意？", revisit: "你愿意让前将自行决断，哪一步又是他绝不能越过的？" },
  { label: "统合诸将", question: "几支人马初次共事，谁能让各营听同一个号令？", revisit: "你希望各营听从主将，部将看见险情时又该怎样让他听进去？" },
] as const;

export function appointment(book: RecordBook) {
  const name = book["vanguard-liang"];
  const criterion = criteria.find(c => c.label === book.criterion);
  if (!criterion || (name !== "马谡" && name !== "魏延" && name !== "吴壹")) return null;
  return { name, basis: criterion.label, revisit: criterion.revisit };
}

export function memorialEcho(book: RecordBook) {
  const picked = appointment(book);
  return picked && "三十五年前，你替诸葛亮点将，看重「" + picked.basis + "」，选了" + picked.name + "。如今你坐在刘禅的位置上。远在前线的姜维送来一封急表，你凭什么判断他的眼光？";
}

export function hanzhongEcho(index: number, side: string, book: RecordBook) {
  const { levy, rank, dingjun } = book;
  if (index === 0 && ["立即增发援兵", "先送粮，再分批派兵"].includes(levy))
    return "当年争汉中，你在成都替诸葛亮选了「" + levy + "」。如今轮到你带兵出山，粮道从汉中往哪边延伸？";
  if (index === 2 && ["擢黄忠为后将军", "暂留征西将军，先向关羽说明"].includes(rank))
    return "汉中论功，你替刘备选了「" + rank + "」。那时黄忠已有战功在身。眼前这一仗还没打，你拿什么服众？";
  if (index === 4 && side === "he" && ["趁敌来争，命黄忠出击", "先固营，等敌军再动"].includes(dingjun))
    return "定军山上，你替刘备选了「" + dingjun + "」。这一回你是张郃，站在山下。要顺着对手的阵势打吗？";
  return null;
}
