// Both plans play on the same south bank. Distances are fractions of the two
// painted trails, not measurements, elapsed time, troop counts or probabilities.
export const crestToFoot = "M535 253 Q626 253 690 313 T852 441 C947 500 973 551 1027 616 S1123 680 1191 729 Q1284 799 1360 808";
export const campToCrest = "M135 780 C339 687 115 694 81 617 C52 533 347 525 365 452 C367 419 222 418 229 381 S427 299 452 272 Q488 258 535 253";

export type Plan = 0 | 1;
export type Stage = 0 | 1 | 2;
export type Layer = "move" | "sight" | "supply" | "risk";

export function deployment(plan: Plan, stage: Stage) {
  const attack = plan === 0;
  const returning = stage === 2;
  return {
    march: attack ? crestToFoot : campToCrest,
    // After the first descent, either climb against the slope or escort
    // the load back up the hairpins. The rear guard meets it at the bend.
    uphill: returning,
    column: (attack ? [.09, .92, .49] : [.92, .48, .98])[stage],
    haul: (attack ? [.09, .33, .33] : [.09, .44, .87])[stage],
    grain: (attack ? ["粮在营边", "弯道待援", "粮队仍在等"] : ["粮在营边", "弯道交接", "粮近山脊"])[stage],
    next: (attack ? ["试演下坡", "若受阻，试回撤", "重置预演"] : ["调人接粮", "试送粮上山", "重置预演"])[stage],
    position: (attack ? ["黄忠据高待命", "前队抵近山脚", "前队逆坡回撤"] : ["黄忠据高待命", "后队在弯道接粮", "护粮队登上山脊"])[stage],
    move: (attack ? [
      "顺着右坡直下，能抢在来军立足前接敌。若冲得太远，山上的人还来得及接应吗？",
      "黄忠已离开山脊，身后是长坡。假如坡脚遇阻，回营还得沿原路爬升。",
      "往回走，同一段坡变成上坡。前后队拉开了，留在坡下的人最难脱身。",
    ] : [
      "留人守住高处，分一队沿左侧弯道下去接粮。右坡暂时无人出击。",
      "接应的人在半山遇到粮队。两队要在窄弯并成一列，才能一同上山。",
      "粮队绕过了弯道，前军有了接济。再看右坡，对方也有了整队的时间。",
    ])[stage],
    supply: (attack ? [
      "粮从左侧营地上山，兵从右坡下去。若抽走接粮的人，谁来护送粮队过弯？",
      "假设粮队在弯道等人，黄忠却已到了另一侧坡脚。粮要先上山，再往前线送。",
      "弯道仍缺接应。粮队等在后坡，撤回的人要翻过山脊才能接到粮。",
    ] : [
      "粮道仍是左侧那条盘山路。把后队派下去，先接过粮担，再分批往高处送。",
      "粮队和接应的人在弯道相遇。粮担有人接手了，但上山仍要逐弯转运。",
      "粮已接近山脊。接粮的这队人一路护送，无法同时在另一面下坡抢攻。",
    ])[stage],
  };
}
