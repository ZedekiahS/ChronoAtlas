import { hzSource as cite } from "./hanzhongTypes.ts";
import type { QishanSide, Source } from "./qishanTypes.ts";

export type GroundPlace = {
  id: string;
  name: string;
  fact: string;
  sources: Source[];
  value: string;
  risk: string;
};

export const names = {
  qishan: "祁山", jigu: "箕谷", changan: "长安", tianshui: "天水", mei: "郿县",
  anding: "安定", nanan: "南安", jieting: "街亭", hanzhong: "汉中", hill: "南山", town: "山下的城", water: "取水路",
};

export const groundSources: Record<string, Source> = {
  oldGuard: cite(25, "杨阜传", 3, "叙遂进兵入卤，昂、奉守祁山。", "裴注引《皇甫谧列女传》"),
  depot: cite(40, "魏延传", 4, "横门邸阁与散民之谷足周食也", "裴注引《魏略》"),
  base: cite(35, "诸葛亮传", 4, "五年，率诸军北驻汉中"),
  claim: cite(35, "诸葛亮传", 4, "扬声由斜谷道取郿"),
  diversion: cite(35, "诸葛亮传", 4, "使赵云、邓芝为疑军，据箕谷"),
  main: cite(35, "诸葛亮传", 4, "亮身率诸军攻祁山"),
  response: cite(3, "明帝纪", 2, "天水、南安、安定三郡吏民叛应亮"),
  shut: cite(44, "姜维传", 2, "於是夜亡保上邽。维等觉太守去，追迟，至城门，城门已闭，不纳"),
  garrison: cite(9, "曹真传", 5, "帝遣真督诸军军郿"),
  vanguard: cite(35, "诸葛亮传", 4, "亮使马谡督诸军在前，与郃战于街亭"),
  slope: cite(17, "张郃传", 4, "谡依阻南山，不下据城。"),
  climb: cite(43, "王平传", 2, "谡舍水上山"),
  cut: cite(17, "张郃传", 4, "郃绝其汲道，击，大破之。"),
  scattered: cite(43, "王平传", 2, "众尽星散，惟平所领千人"),
  rally: cite(43, "王平传", 2, "於是平徐徐收合诸营遗迸，率将士而还。"),
  withdraw: cite(39, "马良传附马谡", 2, "亮进无所据，退军还汉中。"),
  hold: cite(36, "赵云传", 4, "云、芝兵弱敌强，失利於箕谷，然敛众固守，不至大败。"),
  rear: cite(36, "赵云传", 4, "云身自断后，军资什物，略无所弃", "裴注引《云别传》"),
  families: cite(35, "诸葛亮传", 5, "亮拔西县千馀家，还于汉中"),
};

// Withhold the excerpt as well as the fact when the only available account
// names the chosen commander, deployment or result. See docs/qishan-geography.md.
function place(id: keyof typeof names, value: string, risk: string, evidence?: [string, Source, ...Source[]]): GroundPlace {
  const [fact, ...sources] = evidence ?? [""];
  return { id, name: names[id], value, risk, fact, sources };
}

export function groundQuestion(index: number, side: QishanSide): string {
  switch (index) {
    case 0: return "隔着秦岭，哪一路能等到接应？";
    case 1: return side === "rui" ? "出兵救陇右，谁守关中的谷口？" : "三郡都有人响应，兵能分多远？";
    case 2: return "隔着山路，谁能替主力守住前方？";
    case 3: return side === "ping" ? "跟主将上山，还是先去看取水路？" : "能看清来敌的地方，能养住全军吗？";
    case 4: return side === "ping" ? "山下已乱，散兵往哪儿找你？" : "逼蜀军下山，还是迎坡抢攻？";
    default: return "两路都败了，为什么退法不同？";
  }
}

function front(side: QishanSide, broken: boolean): GroundPlace[] {
  const s = groundSources;
  const wei = side === "he";
  return [
    place("jieting", wei ? "击退街亭的蜀军，祁山主力就得分心照看这一面。" :
      broken ? "从这里把人带回去，主力便多一支能接应退军的队伍。" : "前军多守一阵，丞相就多一阵攻祁山的时间。",
      wei ? "若在山下耗得太久，陇右几座城还能撑多久？" :
        broken ? "若在山下等齐所有人，魏兵会不会追上来？" : "各营若彼此隔开，魏兵从一面逼近，谁来接应？",
      broken ? ["张郃击破了街亭前军。", s.vanguard, s.cut] : ["马谡率前军在街亭与张郃相遇。", s.vanguard]),
    place("qishan", wei ? "祁山城若能守住，就能牵住山下的蜀军。" : "若能站稳祁山，就有地方接应天水一带的吏民。",
      wei ? "若蜀军从围城的人马里抽出一支，街亭的兵够用吗？" : "若主力掉头来援，山城里的守军就能喘口气。",
      ["诸葛亮亲率诸军攻祁山。", s.main]),
    place("hanzhong", wei ? "蜀军要从汉中添兵，得先翻山。你有机会抢在援兵前接战。" : "汉中是大军出发的地方。留住成队的人马，才好护送辎重走山路。",
      wei ? "山岭也挡住了你的视线。若援兵早就上路了呢？" : "兵一旦在山道上走散，后队很难辨明前队的去向。",
      ["诸葛亮在前一年就已率军驻汉中。", s.base]),
  ];
}

export function groundAt(index: number, side: QishanSide, revealed: boolean, overview = false): GroundPlace[] {
  const s = groundSources;
  if (overview && (index === 3 || index === 4)) return front(side, index === 4 && (revealed || side === "ping"));
  switch (index) {
    case 0:
      return [
        place("qishan", "祁山俯临西汉水河谷。若站稳，便有了向北进逼天水的落脚处。", "山上有城。若久攻不下，军粮还得沿山路往前送。",
          revealed ? ["诸葛亮亲率诸军攻祁山。", s.main] : ["早在马超争夺陇右时，赵昂、尹奉就曾守祁山。", s.oldGuard]),
        place("jigu", "东边若有兵在谷中露面，魏军就得掂量蜀军会不会出山攻郿。", "两路隔着山岭，谷中若遇强敌，西边的人马很难赶来。",
          revealed ? ["赵云、邓芝率疑军据箕谷。", s.diversion] : undefined),
        place("changan", "抢在魏军集结前穿过秦岭，或能夺城就粮，等主力会合。", "若城门紧闭，翻山带来的粮又能吃几日？",
          ["裴注引《魏略》说，魏延把城中仓粮和民粮都算进了计划。", s.depot]),
        place("hanzhong", "山南的汉中盆地能屯兵备粮。翻过秦岭，军需就得分批向前送。",
          "若两支人马从不同的谷道出发，哪一路缺粮，另一边都很难救急。"),
      ];
    case 1: {
      const wei = side === "rui";
      return [
        wei
          ? place("tianshui", "天水在祁山以北。守住当地城池，便能让蜀军逐城费力。", "有吏民响应蜀军，派援兵前得先知道哪座城还肯接应。",
            ["魏廷得报，天水等三郡有吏民响应诸葛亮。", s.response])
          : place("tianshui", "祁山往北就是天水。若有人开城接应，你就能把粮草往前送。", "一处有人来迎，下一道城门仍可能紧闭。",
            ["《姜维传》记，上邽关门，没让赶来的姜维一行进城。", s.shut]),
        place("mei", wei ? "郿县靠近斜谷北口。在这里留兵，可以盯住出山的蜀军。" : "郿县靠近斜谷北口。魏军若守在这里，就难把兵全调往陇右。",
          wei ? "留得太多，西边各郡就要多等一阵。" : "魏军若倾力来迎，箕谷这支兵得独自支撑。",
          revealed ? ["曹叡派曹真统兵驻郿。", s.garrison] : ["蜀军扬言要从斜谷道攻郿。", s.claim]),
        place("anding", wei ? "安定在天水东北。若当地仍听调遣，可从另一面牵制蜀军。" : "安定远在天水东北。若能接应，当地吏民就有了坚持下去的凭借。",
          wei ? "隔着山地，援军赶到前，当地守军可能已经倒向蜀军。" : "兵越往东北走，祁山前方一旦告急，越难赶回。",
          ["与天水、南安一道响应的，还有安定的吏民。", s.response]),
        place("nanan", wei ? "南安在天水以西。若能保住这里，蜀军就得提防西边。" : "南安在天水以西。若两地能互相接应，粮队就多一处落脚的地方。",
          wei ? "从关中往西救援，还得先弄清天水一带的道路能不能走。" : "人马向西分出去，东面迎击魏兵的人就少了。",
          ["《明帝纪》把南安列入响应诸葛亮的三郡。", s.response]),
        ...(wei ? [place("changan", "长安在郿县以东。守住关中腹地，朝廷就能从这里往西送兵。",
          "可援军若都停在长安，陇右还要等多久？")] : []),
      ];
    }
    case 2:
      return [
        place("jieting", "若前军能在这里挡住魏兵，主力就有时间在陇右立足。", "山路上传令要来回跑。敌军逼近时，前军主将等得起回令吗？",
          revealed ? ["诸葛亮让马谡统率前军，马谡在街亭与张郃交战。", s.vanguard] : undefined),
        place("qishan", "主力正对着山城。前军挡得住，便能腾出手来继续攻城。", "若得抽兵去救前军，围城的兵就少了。",
          ["诸葛亮亲自率军攻祁山。", s.main]),
        place("hanzhong", "汉中在秦岭以南。守住后方，军粮和援兵才有地方集结。", "从汉中调人要走山路，前军遇急，更要靠各营彼此照应。",
          ["建兴五年，诸葛亮已率军北驻汉中。", s.base]),
      ];
    case 3: {
      const ping = side === "ping";
      return [
        place("hill", ping ? "跟着主将登高，能同他一起看清山下的动静。" : "居高看得远，来攻的魏兵还得仰着坡往上走。",
          ping ? "若等诸营都上了山再改令，谁去山下接应？" : "若魏兵守在坡下不动，你的兵仍得下山。",
          revealed ? ["马谡依南山险势布阵。", s.slope] : undefined),
        place("town", ping ? "若能说动主将留兵在城边，山下就多一处接应。" : "城墙若还能用，各营就有一处可共同依托的屏障。",
          ping ? "你受主将节制，不能自己调别营去守城。" : "若魏军先登高，出城调兵可能被看个正着。",
          revealed ? ["《张郃传》记马谡没有下山据城。", s.slope] : undefined),
        place("water", ping ? "沿路走一趟，能看出汲水的人在哪段最需要护送。" : "守住上下山的取水路，才好把水一趟趟送回各营。",
          ping ? "走得越远，越难赶回主将身边劝他改令。" : "护送的人手从哪营抽？每天都得有人来回走。",
          revealed ? ["《王平传》记马谡离开水源上山。", s.climb] : undefined),
      ];
    }
    case 4:
      if (side === "ping") return [
        place("water", "散兵若还往熟悉的取水路跑，得有人提醒他们改道。", "去路边接人，你的兵也可能撞上魏军。",
          ["张郃截断汲道，进攻击破前军。", s.cut]),
        place("hill", "若各营从不同山路退下来，听到同一处的鼓声，就知道往哪里靠。", "山下的魏军也能循声找来。",
          revealed ? ["王平逐渐收拢各营散卒，带队撤回。", s.rally] : ["诸营溃散，王平手里还有千人。", s.scattered]),
        place("town", "山下的城容易认。若用它指路，几路人马便有共同的去向。", "前军没有据城，谁能保证城下还能通行？",
          ["马谡此前没有据城。", s.slope]),
      ];
      return [
        place("water", "盯住取水路，或能让蜀军自己走下险坡。", "山上还存着多少水？等得久了，蜀军也有时间整队。",
          revealed ? ["张郃先断汲道，再进攻击破前军。", s.cut] : ["马谡已经离开水源上山。", s.climb]),
        place("hill", "抢到山脚，趁各营还在安顿时压上去，或能逼他们仓促应战。", "若山上的阵势已稳，仰攻的人得先挨打。",
          ["马谡依托南山。", s.slope]),
        place("town", "蜀军没把城当作据点，你可以先探城边，防他们下山后有处落脚。", "若把人手留在城边，能派去争山脚的兵就少了。",
          ["《张郃传》记马谡没有据城。", s.slope]),
      ];
    default:
      return [
        place("hanzhong", "回到山南，能重整各营，也得为随军迁出的人家留粮。", "若只清点还营的兵，随军而行的家口由谁照应？",
          ["诸葛亮从西县迁出千余家，退回汉中。", s.families]),
        place("jigu", "谷道狭窄，后队能挡一阵，前队就有时间把人和军资带出去。", "若各队争先上路，山谷里很难再转身接应。",
          ["赵云、邓芝失利后仍能收拢部众。裴注引《云别传》说赵云亲自断后。", s.hold, s.rear]),
        place("jieting", "前军一散，祁山主力往前走，就得自己提防魏军来攻。", "若为保住攻势再分兵补缺，谁能接应退下来的各营？",
          ["街亭兵败，诸葛亮进军失去依托，退回汉中。", s.withdraw]),
      ];
  }
}
