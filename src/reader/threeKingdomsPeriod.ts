export const focusRange = { start: 193, end: 284 } as const;
export const focusMilestones = [
  { year: focusRange.start, zh: "群雄", en: "Warlords" },
  { year: 200, zh: "官渡", en: "Guandu" },
  { year: 208, zh: "赤壁", en: "Red Cliffs" },
  { year: 220, zh: "魏立", en: "Wei" },
  { year: 235, zh: "三世纪危机", en: "Rome in crisis" },
  { year: 249, zh: "高平陵", en: "Gaoping" },
  { year: 263, zh: "蜀亡", en: "Shu falls" },
  { year: focusRange.end, zh: "戴克里先即位", en: "Diocletian" },
];
export const focusYears = focusMilestones.map(mark => mark.year);
export const romeMilestones = [
  { year: focusRange.start, zh: "塞维鲁", en: "Severus" },
  { year: 211, zh: "帝位更替", en: "Succession" },
  { year: 235, zh: "危机开始", en: "Crisis" },
  { year: 260, zh: "帝国分裂", en: "Division" },
  { year: 274, zh: "再统一", en: "Reunion" },
  { year: focusRange.end, zh: "戴克里先", en: "Diocletian" },
];
export type FocusRegion = "china" | "rome";
type Period = { from: number; zh: [string, string]; en: [string, string] };

// Each entry describes a phase beginning in the given year, including its transition.
const phases: Record<FocusRegion, Period[]> = {
  china: [
    { from: 193, zh: ["汉末群雄割据", "汉献帝在位。袁绍、曹操、袁术等各据一方，争夺郡县和人口。"], en: ["Rival warlords under the Han", "Emperor Xian remained on the throne. Regional leaders including Yuan Shao, Cao Cao and Yuan Shu competed over land and people."] },
    { from: 208, zh: ["赤壁与荆州之争", "208 年孙刘联军在赤壁击败曹军，江陵等地随后仍反复争夺。"], en: ["Red Cliffs and Jing Province", "Sun Quan and Liu Bei defeated Cao Cao at Red Cliffs in 208. Jiangling remained contested after the battle."] },
    { from: 220, zh: ["曹魏建立", "曹丕于 220 年代汉称帝。刘备次年在成都称帝，孙权仍据江东。"], en: ["The rise of Wei", "Cao Pi replaced the Han in 220. Liu Bei proclaimed himself emperor the next year, while Sun Quan held the lower Yangtze."] },
    { from: 229, zh: ["魏、蜀、吴鼎立", "229 年孙权称帝。魏据北方，蜀以成都为都，吴控制长江中下游。"], en: ["Three rival empires", "Sun Quan claimed the imperial title in 229. Wei held the north, Shu ruled from Chengdu, and Wu held the middle and lower Yangtze."] },
    { from: 263, zh: ["魏灭蜀", "263 年刘禅在成都降魏。蜀汉灭亡，吴仍立于江东。"], en: ["The fall of Shu", "Liu Shan surrendered at Chengdu in 263. Wei absorbed Shu, while Wu remained in the southeast."] },
    { from: 265, zh: ["魏晋更替，晋吴对峙", "司马炎受魏禅建立晋朝。晋掌握北方和蜀地，吴仍据长江中下游。"], en: ["Jin faces Wu", "Sima Yan succeeded Wei and founded Jin. Jin held the north and former Shu territory, while Wu retained the lower Yangtze."] },
    { from: 280, zh: ["晋灭吴，三国结束", "晋军进入建业，孙皓投降。长江下游并入西晋，三国时期结束。"], en: ["Jin conquers Wu", "Jin entered Jianye and Sun Hao surrendered, bringing the Three Kingdoms period to a close."] },
    { from: 281, zh: ["西晋统一初期", "吴亡后，南北同属西晋。晋武帝司马炎在洛阳执政。"], en: ["Early Western Jin", "After Wu's surrender, northern and southern China were under Jin rule. Emperor Wu, Sima Yan, ruled from Luoyang."] },
  ],
  rome: [
    { from: 193, zh: ["塞维鲁王朝", "193 年数人争夺帝位，塞普蒂米乌斯·塞维鲁入主罗马。军队成为新王朝的重要支柱。"], en: ["The Severan dynasty", "After several claimants contested the throne in 193, Septimius Severus took Rome with the backing of his army."] },
    { from: 208, zh: ["塞维鲁王朝", "赤壁交战的同一年，塞普蒂米乌斯·塞维鲁渡海赴不列颠。他在 211 年病逝于约克。"], en: ["The Severan dynasty", "In the year of Red Cliffs, Septimius Severus crossed to Britain. He died at York in 211."] },
    { from: 211, zh: ["塞维鲁王朝的继承", "塞维鲁去世后，帝位传给卡拉卡拉与盖塔。卡拉卡拉随后独掌权力。"], en: ["The Severan succession", "Caracalla and Geta succeeded their father. Caracalla soon became sole ruler."] },
    { from: 217, zh: ["马克里努斯即位", "217 年卡拉卡拉遇刺，马克里努斯成为皇帝。次年塞维鲁家族重新掌权。"], en: ["Macrinus takes power", "After Caracalla was assassinated in 217, Macrinus became emperor. The Severan family returned the following year."] },
    { from: 218, zh: ["塞维鲁王朝复位", "埃拉伽巴路斯于 218 年取得帝位。曹丕在 220 年代汉时，罗马仍在他的统治之下。"], en: ["The Severans restored", "Elagabalus took power in 218. He was still emperor when Cao Pi replaced the Han in 220."] },
    { from: 222, zh: ["塞维鲁王朝末期", "亚历山大·塞维鲁于 222 年即位。他在 235 年遇害，王朝终结。"], en: ["The last Severan", "Severus Alexander became emperor in 222. His assassination in 235 ended the dynasty."] },
    { from: 235, zh: ["三世纪危机", "235 年后，军队频繁拥立新帝。罗马同时面对莱茵河、多瑙河和波斯边境的压力。"], en: ["The third-century crisis", "From 235, armies repeatedly elevated rival emperors as Rome faced pressure on the Rhine, Danube and Persian frontiers."] },
    { from: 260, zh: ["三世纪危机中的分裂", "260 年瓦勒良被波斯俘虏，西部出现独立的高卢政权。东方的帕尔米拉也逐渐扩张。"], en: ["The empire fragments", "The Persians captured Valerian in 260. A breakaway empire emerged in Gaul, and Palmyra's power grew in the east."] },
    { from: 272, zh: ["奥勒良收复失地", "272 年奥勒良收复帕尔米拉，西部的高卢政权此时仍在。"], en: ["Aurelian recovers the east", "Aurelian took Palmyra in 272. The breakaway Gallic Empire still held territory in the west."] },
    { from: 274, zh: ["帝国重归统一", "274 年高卢政权归降，奥勒良重建了帝国的统一。"], en: ["The empire reunited", "The Gallic Empire surrendered in 274, restoring imperial unity under Aurelian."] },
    { from: 276, zh: ["普罗布斯在位", "普罗布斯于 276 年即位，着力整顿边防。晋灭吴时，罗马已经重新统一。"], en: ["The reign of Probus", "Probus became emperor in 276 and campaigned on the frontiers. Rome was already reunited when Jin conquered Wu."] },
    { from: 282, zh: ["卡鲁斯即位", "282 年普罗布斯遇害，卡鲁斯继位。次年他率军东征波斯。"], en: ["Carus becomes emperor", "After Probus was killed in 282, Carus became emperor. The following year he campaigned in Persia."] },
    { from: 283, zh: ["卡鲁斯两子执政", "卡鲁斯在波斯战役中去世。卡里努斯掌权于西部，努梅里安率东征军回师。"], en: ["The sons of Carus", "Carus died during the Persian campaign. Carinus held power in the west, while Numerian led the eastern army home."] },
    { from: 284, zh: ["戴克里先即位", "努梅里安死后，东部军队拥立戴克里先。卡里努斯此时仍掌握西部。史家通常以这一年作为三世纪危机的终点。"], en: ["Diocletian's accession", "After Numerian died, the eastern army proclaimed Diocletian emperor. Carinus still held the west. This year conventionally marks the end of the third-century crisis."] },
  ],
};

export function focusPeriodForYear(region: FocusRegion, year: number) {
  if (!Number.isInteger(year) || year < focusRange.start || year > focusRange.end) return undefined;
  const entries = phases[region];
  for (let index = entries.length - 1; index >= 0; index--) {
    if (year >= entries[index].from) return entries[index];
  }
}
