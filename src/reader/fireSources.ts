import { chaisangSources, cite, mirror } from "./chaisangSources.ts";
import { jianglingSources } from "./jianglingSources.ts";

// Excerpts follow the library transcription, including its variant characters.
const jiangbiao = "裴注引《江表传》";
const { discord, granary, letter: threat, marriage, elder, fodder, illness, request } = chaisangSources;
const { stores, fleet, sick: southWind } = jianglingSources;

export const fireSources = {
  // Both banks.
  clash: cite("周瑜传", 2, "初一交战，公军败退，引次江北。瑜等在南岸。"),
  ill: cite("周瑜传", 2, "时曹公军众已有疾病"),
  together: cite("吴主传", 2, "与备俱进，遇於赤壁"),
  stores, fleet, threat, marriage,

  // The south bank.
  request, illness, fodder, discord, granary, elder,
  few: cite("周瑜传", 2, "今寇众我寡，难与持久。然观操军船舰首尾相接，可烧而走也。"),
  load: cite("周瑜传", 2, "乃取蒙冲斗舰数十艘，实以薪草，膏油灌其中，裹以帷幕，上建牙旗，先书报曹公，欺以欲降。"),
  served: cite("黄盖传", 1, "坚薨，盖随策及权，擐甲周旋，蹈刃屠城。"),
  stern: cite("黄盖传", 1, "盖姿貌严毅，善於养众，每所征讨，士卒皆争为先。"),
  generals: cite("吴主传", 2, "瑜、普为左右督，各领万人，与备俱进"),
  bullied: cite("周瑜传", 3, "普颇以年长，数陵侮瑜。瑜折节容下，终不与校。", jiangbiao),
  tooFew: cite("先主传", 3, '问曰："今拒曹公，深为得计。战卒有几？"瑜曰："三万人。"备曰："恨少。"', jiangbiao),
  trusted: cite("周瑜传", 2, "卿能办之者诚快，邂逅不如意，便还就孤，孤当与孟德决之。", jiangbiao),
  wenpin: cite("武帝纪", 10, "以刘表大将文聘为江夏太守，使统本兵"),

  // The north bank.
  letter: cite("周瑜传", 2, "盖受孙氏厚恩，常为将帅，见遇不薄。然顾天下事有大势，用江东六郡山越之人，以当中国百万之众，众寡不敌，海内所共见也。东方将吏，无有愚智，皆知其不可，惟周瑜、鲁肃偏怀浅戆，意未解耳。今日归命，是其实计。瑜所督领，自易摧破。交锋之日，盖为前部，当因事变化，效命在近。", jiangbiao),
  favour: cite("周瑜传", 2, "盖受孙氏厚恩，常为将帅，见遇不薄。", jiangbiao),
  numbers: cite("周瑜传", 2, "用江东六郡山越之人，以当中国百万之众，众寡不敌，海内所共见也。", jiangbiao),
  minds: cite("周瑜传", 2, "东方将吏，无有愚智，皆知其不可，惟周瑜、鲁肃偏怀浅戆，意未解耳。", jiangbiao),
  vanguard: cite("周瑜传", 2, "交锋之日，盖为前部，当因事变化，效命在近。", jiangbiao),
  xuyou: cite("武帝纪", 7, "绍谋臣许攸贪财，绍不能足，来奔，因说公击琼等。左右疑之，荀攸、贾诩劝公。"),
  zhanghe: cite("荀攸传", 7, '郃之来，洪疑不敢受，攸谓洪曰："郃计不用，怒而来，君何疑？"乃受之。'),
  zhangxiu: cite("张绣传", 10, "太祖拒袁绍於官渡，绣从贾诩计，复以众降。"),
  tian: cite("武帝纪", 4, "太祖围濮阳，濮阳大姓田氏为反间，太祖得入城。烧其东门，示无反意。及战，军败。", "裴注引袁暐《献帝春秋》"),
  armoured: cite("张绣传", 10, '绣又曰："车少而重，乞得使兵各被甲。"太祖信绣，皆听之。绣乃严兵入屯，掩太祖。太祖不备，故败。', "裴注引《吴书》"),
  son: cite("武帝纪", 5, "张绣降，既而悔之，复反。公与战，军败，为流矢所中，长子昂、弟子安民遇害。"),

  // Sealed until both banks have given their orders.
  reply: cite("周瑜传", 2, '曹公特见行人，密问之，口敕曰："但恐汝诈耳。盖若信实，当授爵赏，超於前后也。"', jiangbiao),
  gazing: cite("周瑜传", 2, "又豫备走舸，各系大船后，因引次俱前。曹公军吏士皆延颈观望，指言盖降。盖放诸船，同时发火。时风盛猛，悉延烧岸上营落。"),
  ten: cite("周瑜传", 2, "至战日，盖先取轻利舰十舫，载燥荻枯柴积其中，灌以鱼膏，赤幔覆之，建旌旗龙幡於舰上。时东南风急，因以十舰最著前，中江举帆，盖举火白诸校，使众兵齐声大叫曰：\"降焉！\"操军人皆出营立观。去北军二里馀，同时发火", jiangbiao),
  retreat: cite("武帝纪", 10, "公至赤壁，与备战，不利。於是大疫，吏士多死者，乃引军还。"),
  shipsByLiu: cite("武帝纪", 10, "公船舰为备所烧，引军从华容道步归，遇泥泞，道不通", "裴注引《山阳公载记》"),
  peer: cite("武帝纪", 10, "刘备，吾俦也。但得计少晚；向使早放火，吾徒无类矣。", "裴注引《山阳公载记》"),
  remaining: cite("吴主传", 2, "公烧其馀船引退，士卒饥疫，死者大半。"),
  excuse: cite("周瑜传", 3, "赤壁之役，值有疾病，孤烧船自退，横使周瑜虚获此名。", jiangbiao),
  baqiu: cite("郭嘉传", 4, "后太祖征荆州还，於巴丘遇疾疫，烧船"),
  southWind,
  rescued: cite("黄盖传", 1, '赤壁之役，盖为流矢所中，时寒堕水，为吴军人所得，不知其盖也，置厕床中。盖自强以一声呼韩当，当闻之，曰："此公覆声也。"向之垂涕，解易其衣，遂以得生。', "裴注引《吴书》"),
  linked: mirror("操軍方連船艦，首尾相接，可燒而走也。", 10),
} as const;

export type FireSource = keyof typeof fireSources;
