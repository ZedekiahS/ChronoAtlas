// Oblique terrain sketch for the opening council. The three valley floors
// follow the scenario's landmarks, not a survey of the ancient roads.
import { roads } from "./qishanClose";

const passes = [roads.jigu + roads.xie, roads.ziwu, roads.qishan];

function Ridges({ peaks }: { peaks: number[][] }) {
  return <g>{peaks.map(([x, y, width, height]) =>
    <use key={x} href="#ql-crag" transform={`translate(${x} ${y}) scale(${width / 100} ${height / 100})`} />)}</g>;
}

export default function QinlingLandscape() {
  return <g aria-hidden="true">
    <defs>
      <linearGradient id="ql-ground" x2="0" y2="1">
        <stop stopColor="var(--jt-sky)" />
        <stop offset=".32" stopColor="var(--jt-land)" />
        <stop offset=".58" stopColor="var(--jt-flank)" />
        <stop offset=".84" stopColor="var(--jt-land)" />
        <stop offset="1" stopColor="var(--jt-lit)" />
      </linearGradient>
      <linearGradient id="ql-sun" x1="0" y1="0" x2=".5" y2="1">
        <stop stopColor="var(--jt-route)" /><stop offset=".32" stopColor="var(--jt-lit)" />
        <stop offset="1" stopColor="var(--jt-flank)" />
      </linearGradient>
      <linearGradient id="ql-shadow" x2="0" y2="1">
        <stop stopColor="var(--jt-flank)" /><stop offset=".72" stopColor="var(--jt-deep)" />
        <stop offset="1" stopColor="var(--jt-tree)" />
      </linearGradient>
      <pattern id="ql-hatch" width="4" height="6" patternTransform="rotate(-27)" patternUnits="userSpaceOnUse">
        <path d="M0 0V6" stroke="var(--jt-deep)" strokeWidth="1.8" />
      </pattern>
      <path id="ql-wei" d="M-9 65Q82 33 161 57T281 61Q353 43 401 61T481 64Q521 45 581 57T731 51" />
      <path id="ql-han" d="M-12 286Q69 248 151 272T285 289Q354 267 432 287T558 283Q622 256 734 291" />
      <g id="ql-crag" strokeLinejoin="round">
        <path d="M-53 94L-41 74 -39 61 -32 59 -24 39 -21 38 -13 14 -10 18 0 0 7 12 12 16 19 34 24 30 30 46 34 53 41 75 56 95 23 98 4 91 -16 100 -32 94Z"
          fill="url(#ql-sun)" stroke="var(--jt-flank)" strokeWidth="1.25" />
        <path fill="url(#ql-shadow)" d="M0 0L7 12 12 16 19 34 24 30 30 46 34 53 41 75 56 95 23 98 4 91 -16 100 -4 77 8 63 1 52 4 45 -3 27 2 17Z" />
        <path fill="url(#ql-hatch)" opacity=".48" d="M0 0L14 23 28 45 37 63 53 93 25 96 1 56 3 34Z" />
        <path fill="var(--jt-flank)" opacity=".85" d="M-13 14L-11 29 -21 44 -16 42 -32 65 -47 83 -30 55 -22 40ZM-7 44L-9 67 -39 98 -18 69 -19 59Z" />
        <path fill="var(--jt-lit)" opacity=".63" d="M24 30L22 44 28 59 20 56 38 83 25 61 31 65ZM1 33L6 43 7 57 15 63 9 48ZM10 70L-4 85 12 74 20 81Z" />
        <path fill="none" stroke="var(--jt-deep)" opacity=".62" d="M-12 18L-18 38 -28 49M-44 84L-26 68 -20 53M-34 89L-11 63 -8 52 -3 47M-18 89L1 68 3 55M-28 88L-11 70M-16 46L-3 27M-35 67L-32 62" />
        <path fill="var(--jt-route)" opacity=".8" d="M-17 34L-13 15 -10 19 0 1 2 16 -2 9 -8 25 -9 22ZM-31 75L-20 62 -12 44 -13 55ZM-6 43L-2 21 -1 29Z" />
      </g>
      <g id="ql-fir">
        <path fill="var(--jt-deep)" d="M0 -17L-5 -9H-3L-6 -5H-3L-8 1H-1V4H1V1H7L3 -5H6L3 -9H5Z" />
        <path fill="var(--jt-lit)" opacity=".68" d="M0 -17L-5 -9H-3L-6 -5H-3L-8 1L-1 -3 -3 -3 0 -8Z" />
      </g>
      <g id="ql-pines">
        <ellipse cx="6" cy="3" rx="22" ry="3" fill="var(--jt-deep)" opacity=".35" />
        <use href="#ql-fir" x="-11" y="1" /><use href="#ql-fir" transform="translate(-3 -4) scale(1.3)" />
        <use href="#ql-fir" x="6" y="2" /><use href="#ql-fir" transform="translate(15 0) scale(.87)" />
      </g>
      <g id="ql-fields" fill="var(--jt-stone)" stroke="var(--jt-route)" strokeWidth="1.3">
        <path d="M0 0L32 -10 67 -5 33 6Z" />
        <path fill="var(--jt-lit)" d="M33 6L67 -5 94 0 59 11ZM0 0L33 6 12 14 -20 7Z" />
        <path d="M33 6L59 11 36 19 12 14Z" />
        <path stroke="var(--jt-flank)" fill="none" opacity=".6" strokeWidth=".7" d="M9 0L36 -8M16 1L43 -7M24 2L50 -6M31 3L57 -5M23 14L37 8M31 15L45 10M39 16L52 11" />
      </g>
      <g id="ql-watch" stroke="var(--jt-deep)" strokeWidth="1.4" strokeLinejoin="round">
        <path fill="var(--jt-stone)" d="M-7 0H7V-13H-7Z" />
        <path fill="var(--jt-deep)" d="M-11 -11Q-5 -13 -4 -18H4Q5 -13 11 -11L7 -10H-7Z" />
        <path d="M-4 -9V-4M0 -9V-4M4 -9V-4M-7 -18H7" />
      </g>
      <g id="ql-city" stroke="var(--jt-deep)" strokeWidth="1.6" strokeLinejoin="round">
        <path fill="var(--jt-deep)" opacity=".38" stroke="none" d="M-49 4L17 19 69 1 27 -9Z" />
        <path fill="var(--jt-stone)" d="M-49 -8L-11 -22 49 -12 10 3Z" />
        <path fill="var(--jt-flank)" d="M-49 -8V4L10 16V3Z" />
        <path fill="var(--jt-deep)" d="M10 3V16L49 0V-12ZM-24 9V4Q-19 -4 -15 5V11" />
        <use href="#ql-watch" x="-10" y="-21" />
        <use href="#ql-watch" x="9" y="-12" />
        <path d="M-47 -6L10 5 47 -10" stroke="var(--jt-route)" strokeDasharray="2 3" fill="none" />
        <use href="#ql-watch" x="-48" y="-7" /><use href="#ql-watch" x="10" y="3" /><use href="#ql-watch" x="48" y="-12" />
      </g>
      <g id="ql-tent" stroke="var(--jt-deep)" strokeWidth="1.3" strokeLinejoin="round">
        <path fill="var(--jt-route)" d="M-11 0L-2 -14 5 -14 14 0Z" />
        <path fill="var(--jt-stone)" d="M-2 -14L5 -14 14 0H7Z" />
        <path fill="var(--jt-deep)" d="M-6 0L-2 -8 2 0Z" />
      </g>
    </defs>
    <rect width="720" height="320" fill="url(#ql-ground)" />
    <path fill="var(--jt-flank)" opacity=".3" d="M0 4L52 19 98 0 190 22 259 0 360 20 478 0 577 19 685 0 720 8V-1H0Z" />
    <path fill="var(--jt-tree)" opacity=".32" d="M0 0L69 31 99 20 135 30 172 17 225 36 292 15 326 26 401 8 482 29 547 11 623 28 712 4 720 13V-2H0Z" />
    <g opacity=".55">
      {[14, 143, 253, 335, 422, 509, 593, 682].map((x, i) =>
        <use key={x} href="#ql-fields" transform={`translate(${x} ${i % 2 ? 38 : 47}) scale(.85 .49)`} />)}
    </g>
    <g fill="none">
      {["#ql-wei", "#ql-han"].map(id => <g key={id}>
        <use href={id} stroke="var(--jt-flank)" opacity=".26" strokeWidth="16" />
        <use href={id} stroke="var(--jt-foam)" strokeWidth="12" />
        <use href={id} stroke="var(--jt-river)" strokeWidth="9" />
        <use href={id} stroke="var(--jt-foam)" strokeWidth="1.3" strokeDasharray="3 16 29 9" transform="translate(8 2)" />
      </g>)}
    </g>
    <g opacity=".6">
      <Ridges peaks={[[2, 34, 165, 95], [160, 70, 95, 91], [224, 57, 125, 98], [324, 59, 144, 112], [474, 83, 101, 88], [675, 91, 134, 101]]} />
    </g>
    <Ridges peaks={[[42, 71, 137, 120], [164, 94, 95, 94], [208, 77, 113, 102], [269, 36, 156, 156], [344, 89, 101, 113],
      [460, 71, 101, 129], [495, 101, 76, 95], [595, 120, 133, 92], [682, 99, 184, 127]]} />
    <Ridges peaks={[[6, 125, 136, 118], [72, 150, 109, 85], [188, 111, 119, 103], [243, 131, 111, 89], [296, 98, 105, 129],
      [329, 160, 50, 62], [408, 147, 87, 72], [442, 119, 88, 101], [486, 158, 53, 56],
      [568, 160, 104, 77], [645, 152, 123, 96], [706, 155, 144, 90]]} />
    <g fill="var(--jt-sky)" opacity=".44">
      <path d="M180 106Q221 99 288 108L240 111H184L140 116 144 111ZM326 127L411 122 382 130H303ZM514 141L633 139 684 145 565 143 526 148Z" />
    </g>
    <g opacity=".84">
      {[[47, 244], [142, 243], [225, 262], [404, 266], [511, 253], [601, 256], [691, 263], [67, 297], [169, 305], [298, 310], [397, 304], [522, 313], [631, 302]].map(([x,y]) =>
        <use key={x} href="#ql-fields" x={x} y={y} />)}
    </g>
    <g fill="none" strokeLinecap="round">
      {passes.map(path => <g key={path}>
        <path d={path} stroke="var(--jt-deep)" opacity=".25" strokeWidth="11" />
        <path d={path} stroke="var(--jt-land)" strokeWidth="8" />
        <path d={path} stroke="var(--jt-route)" strokeWidth="3.5" />
      </g>)}
    </g>
    {[[24,180], [93,131], [89,176], [126,149], [129,212], [162,196], [207,211], [259,222], [293,221],
      [328,210], [366,210], [358,167], [381,137], [429,140], [388,197], [438,224], [475,212], [512,224],
      [543,175], [574,140], [616,216], [673,242], [711,202], [128,276], [247,272], [301,265], [403,283], [584,267], [674,301]].map(([x,y], i) =>
        <use key={x} href="#ql-pines" transform={`translate(${x} ${y}) scale(${.42 + (i % 4) * .1})`} />)}
    <path d="M65 109L78 83 128 80 148 100 124 118 84 114Z" fill="var(--jt-lit)" stroke="var(--jt-flank)" strokeWidth="2" />
    <use href="#ql-city" transform="translate(107 102) scale(.64)" />
    <use href="#ql-city" transform="translate(605 90)" />
    <g transform="translate(350 265)">
      <path d="M-45 -2L-5 -19 45 -8 8 10Z" fill="var(--jt-stone)" stroke="var(--jt-deep)" strokeWidth="2" />
      <use href="#ql-tent" x="-23" y="-6" /><use href="#ql-tent" x="16" y="-9" />
      <use href="#ql-tent" transform="translate(-2 3) scale(1.24)" />
      <path d="M-44 -3L8 9 43 -9" fill="none" stroke="var(--jt-deep)" strokeWidth="8" strokeDasharray="2 3" />
    </g>
    <g opacity=".86">
      <Ridges peaks={[[9, 258, 134, 84], [80, 294, 116, 45], [641, 286, 142, 64], [718, 240, 133, 112]]} />
    </g>
  </g>;
}
