import type { QishanSide } from "./qishanTypes.ts";
import type { names } from "./qishanGround.ts";

export const closeTitles = ["秦岭近景", "陇右近景", "前军近景", "街亭近景", "街亭近景", "归营近景"];

// Draw the land and its overlays from the same curves. Stop arrows outside
// the settlements so the endpoint is visible on a small screen.
export const roads = {
  jigu: "M348 239 Q358 223 353 199 C341 184 392 182 384 158",
  xie: "C376 134 407 146 401 124 Q396 113 415 92",
  ziwu: "M381 252 Q406 244 429 246 T488 223 Q498 218 495 204 T517 184 Q532 181 528 160 T545 137 Q561 131 553 114 Q556 104 574 103",
  qishan: "M313 249 Q304 240 284 243 T220 225 Q211 220 177 221 T145 196 Q145 182 120 177 C84 168 119 153 107 144 S112 131 109 124",
  west: "M100 81 C130 96 83 105 100 122 S142 129 124 147 C96 175 184 160 175 186 S207 195 228 210 C252 226 272 218 280 240 Q286 247 308 251",
  east: "M580 89 C547 110 615 125 560 157 S577 202 510 227 Q490 232 466 244",
};

export type Track = "shu" | "wei" | "grain" | "feint" | "order" | "threat";
type Piece = "shu" | "wei" | "column" | "escort" | "grain" | "family" | "camp" | "dispatch" | "block" | "sacks";
type Pin = [site: keyof typeof names, x: number, y: number, labelX: number, labelY: number];
type Inscription = [text: string, x: number, y: number];
type View = {
  pins: Pin[];
  routes: [Track, string][];
  pieces: [Piece, number, number][];
  notes: Inscription[];
  mist?: Inscription;
  risk?: Inscription;
  result: string;
};

// The drawing coordinates are illustrative. A pin refers to the same source
// card as its strategic counterpart, never to a new archaeological site.
export function closeAt(index: number, side: QishanSide, plan: number, trial: boolean, supplies: boolean, record: boolean): View {
  const v: View = { pins: [], routes: [], pieces: [], notes: [], result: "" };
  const stores = !record && supplies;
  const probe = !record && trial;
  const first = plan === 0;
  const move = (kind: "shu" | "wei", line: string) => v.routes.push([stores ? "grain" : kind, line]);
  const troops = (x: number, y: number) => v.pieces.push([stores ? "grain" : "column", x, y]);
  if (index === 0) {
    v.pins = [["qishan",107,102,107,39], ["jigu",384,158,280,153],
      ["changan",605,90,605,33], ["hanzhong",350,265,350,296]];
    if (record) v.result = "主力攻祁山，疑军据箕谷。谷道与营位示意。";
    const raid = !record && first;
    v.pieces.push(["shu",311,269]);
    if (raid) {
      move("shu", roads.jigu + roads.xie + " Q488 71 554 89");
      move("shu", roads.ziwu);
      troops(360,203);
      v.pieces.push([stores ? "sacks" : "column",495,221]);
      v.notes.push([stores ? "后队接粮" : "主力出斜谷",325,63],[stores ? "偏师自携粮" : "偏师走子午",568,266]);
      if (probe) {
        v.pieces.push(["block",580,105]);
        v.risk = ["若无粮可取",601,156];
      } else v.mist = ["守将会走吗？",594,152];
    } else {
      move("shu", roads.qishan);
      move("shu", roads.jigu);
      if (!stores) v.routes.push(["feint","M384 158" + roads.xie]);
      troops(185,215);
      v.pieces.push([stores ? "grain" : "shu",384,168]);
      v.notes.push([stores ? "西线运粮" : "主力西进",148,262],[stores ? "谷中留粮" : "扬言取郿",507,121]);
      if (probe) {
        v.routes.push(["threat","M460 79 Q276 34 139 90"]);
        v.risk = ["若魏军西援",294,43];
      } else if (!record) v.mist = ["魏军往哪走？",298,59];
    }
  } else if (index === 1) {
    const wei = side === "rui";
    v.pins = [["nanan",92,96,92,38], ["tianshui",232,148,203,86],
      ["anding",360,79,360,29], ["mei",513,184,593,198]];
    if (wei) v.pins.push(["changan",645,116,632,54]);
    if (record) {
      v.result = "曹真军郿，张郃奉命出战。三郡有人响应，守城情况各异。";
      v.pieces.push(["wei",490,194]);
      v.notes.push(["曹真驻郿",491,240], ["张郃奉命迎击",340,179], ["三郡吏民响应",178,254]);
    } else if (wei) {
      move("wei","M627 135 Q596 144 580 160 T537 192");
      v.pieces.push([stores ? "grain" : "escort",574,164], ["wei",495,196]);
      v.notes.push([stores ? "留守军粮" : "守谷口",563,264]);
      if (!first) {
        move("wei","M499 189 Q483 180 478 162 L466 151 Q450 155 445 145 T424 137 Q407 141 389 139 T364 142 Q340 154 301 151 L273 150");
        v.pieces.push([stores ? "grain" : "escort",399,146]);
        v.notes.push([stores ? "翻山送粮" : "分兵西援",498,59]);
        if (probe) {
          v.routes.push(["threat","M446 291 Q464 238 501 208"]);
          v.risk = ["若谷口增兵",332,249];
        } else v.mist = ["谷中虚实？",380,253];
      } else if (probe) {
        v.risk = ["若西线告急",237,235];
        v.pieces.push(["block",247,162]);
      } else v.mist = ["能守多久？",231,217];
    } else {
      v.pieces.push(["shu",145,255]);
      if (first) {
        move("shu","M148 230 Q82 183 92 118");
        move("shu","M173 235 Q186 188 224 168");
        move("shu","M193 241 Q312 223 354 101");
        troops(101,179); troops(315,177);
        if (probe) {
          v.pieces.push(["block",227,164]);
          v.risk = ["若城门紧闭",393,220];
        } else v.mist = ["谁肯开城？",398,207];
      } else {
        move("shu","M189 243 Q230 210 310 191");
        troops(268,212);
        v.pieces.push(["camp",328,195]);
        if (probe) {
          v.routes.push(["threat","M503 160 Q494 78 386 86"]);
          v.risk = ["若绕道安定",520,55];
        } else v.mist = ["援军从何来？",506,86];
      }
      v.notes.push([first ? stores ? "分路送粮" : "分三路接应" : stores ? "前军屯粮" : "合兵待援",185,286]);
    }
  } else if (index === 2) {
    v.pins = [["qishan",125,163,112,96], ["jieting",504,104,505,36], ["hanzhong",604,255,599,296]];
    v.pieces.push(["shu",119,171], ["camp",510,108]);
    move("shu","M158 166 Q198 197 277 151 Q329 112 394 134 Q446 148 487 112");
    if (record) {
      v.result = "马谡统率前军。诸营位置与传令路线示意。";
      v.notes.push(["主力攻祁山",132,230], ["马谡领前军",566,152]);
    } else {
      v.notes.push([["拟派马谡","拟派魏延","拟派吴壹"][plan],313,48]);
      if (stores) {
        move("shu","M575 257 Q458 273 399 214 Q346 172 258 189 L161 169");
        v.pieces.push(["grain",419,238], ["sacks",238,187]);
        v.notes.push([["接粮兼传令","追远难接应","诸营合运"][plan],246,256]);
      } else if (first) {
        v.routes.push(["order","M475 92 Q355 71 280 122 T158 144"]);
        v.pieces.push(["dispatch",313,106]);
        v.notes.push(["等主力回令",253,223]);
      } else if (plan === 1) {
        v.routes.push(["order","M546 106 Q600 113 668 79"]);
        v.pieces.push(["column",598,108]);
        v.notes.push(["临机追击",605,152]);
      } else {
        v.pieces.push(["camp",207,252], ["camp",402,221]);
        v.routes.push(["order","M235 240 L322 154"],["order","M383 201 L352 153"]);
        v.notes.push(["诸营会合",298,289]);
      }
      if (probe) {
        const [x,y] = [[302,135],[642,89],[329,174]][plan];
        v.pieces.push(["block",x,y]);
        v.risk = [ ["若军令迟到","若前将追远","若各营失联"][plan],454,179];
      } else v.mist = [["回令何时到？","追多远？","能否会齐？"][plan],451,180];
    }
  } else if (index === 5) {
    v.pins = [["jieting",100,81,106,33], ["jigu",580,89,578,34], ["hanzhong",350,261,350,295]];
    if (record) v.result = "两路退还汉中。迁民、车队与交接位置示意。";
    // The retreat has already happened. Only the commander's duties are in question.
    move("shu", roads.west);
    move("shu", roads.east);
    v.pieces.push(["family",182,186], ["grain",535,199], ["shu",565,147], ["column",113,132]);
    v.notes.push([stores ? "给迁民分粮" : "西线带回迁民",142,246],[stores ? "清点辎重" : "箕谷收兵",573,257]);
    if (!record) {
      v.pieces.push([first ? "dispatch" : "column",304,257]);
      v.notes.push([first ? "撤权留任" : "移交军务",351,152]);
      if (probe) v.risk = [first ? "若诸将不服" : "若幕府缺人",344,69];
      else v.mist = [first ? "军令有信？" : "谁来接手？",350,72];
    } else v.notes.push(["诸葛亮上疏请罪",351,112]);
  }
  return v;
}
