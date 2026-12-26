// A relief sketch for the appointments. The two roads share the bends of
// closeAt(2); the staging ground, relay and granaries are illustrative.
export default function VanguardLandscape() {
  return <g aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
    <defs>
      <linearGradient id="vg-haze" x2="0" y2="1">
        <stop stopColor="var(--jt-sky)" /><stop offset="1" stopColor="var(--jt-land)" />
      </linearGradient>
      <linearGradient id="vg-scree" x1=".1" y1=".05" x2=".78" y2="1">
        <stop stopColor="var(--jt-lit)" /><stop offset=".68" stopColor="var(--jt-flank)" />
        <stop offset="1" stopColor="var(--jt-tree)" />
      </linearGradient>
      <pattern id="vg-slate" width="5" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">
        <path d="M0 0V12M2 2V6" stroke="var(--jt-deep)" strokeWidth=".9" opacity=".5" />
      </pattern>
      <g id="vg-bluff">
        <path id="vg-face" d="M-66 5L-44 -27L-35 -55L-21 -63L-14 -80L-2 -85L10 -63L22 -66L36 -32L45 -27L58 -3L37 1L24 -4L11 4L-5 -2L-32 9L-46 4Z" fill="url(#vg-scree)" />
        <use href="#vg-face" fill="url(#vg-slate)" />
        <path d="M-2 -85L10 -63L22 -66L36 -32L45 -27L58 -3L38 1L24 -20L27 -6L8 -31L6 -52L-6 -42L1 -68Z" fill="var(--jt-deep)" opacity=".56" />
        <path d="M-66 5L-44 -27L-35 -55L-21 -63L-14 -80L-2 -85L-8 -67L-15 -57L-17 -40L-30 -30L-23 -47L-34 -38L-43 -16ZM-34 4L-24 -15L-11 -24L-10 -36L0 -44L-4 -19L-18 -12Z" fill="var(--jt-lit)" />
        <path d="M-46 -27L-34 -53L-18 -62L-12 -77L-2 -84M-20 -38L-16 -55M9 -62L20 -65L28 -45M-43 -12L-24 -26" fill="none" stroke="var(--jt-route)" opacity=".67" strokeWidth="1.45" />
        <path d="M-58 2L-38 -19L-34 -31M-31 3L-27 -6L-11 -17L-4 -31M-19 0L-5 -10L1 -22L13 -7M-2 -6L1 -14L7 -6M3 -72L7 -62L6 -56M15 -57L22 -36L30 -27L36 -9M22 -53L33 -29L42 -20L48 -7" fill="none" stroke="var(--jt-deep)" opacity=".7" />
      </g>
      <g id="vg-pines">
        <path d="M-14 1L7 5L21 3L8 -1Z" fill="var(--jt-deep)" opacity=".26" />
        <path d="M-10 -15L-15 -6H-13L-17 1H-4L-7 -5H-5ZM0 -28L-6 -16H-4L-9 -8H-5L-12 2H11L5 -8H9L4 -16H6ZM10 -18L5 -9H8L3 1H18L12 -9H15Z" fill="var(--jt-tree)" />
        <path d="M0 -28L-6 -16H-4L-9 -8H-5L-12 2L-1 -3L-4 -6L1 -10L-2 -12ZM-10 -15L-15 -6H-13L-17 1L-10 -3ZM10 -18L5 -9H8L4 -1L10 -5Z" fill="var(--jt-lit)" opacity=".8" />
        <path d="M0 -8V5M10 -6V3M-10 -6V3" fill="none" stroke="var(--jt-deep)" strokeWidth="1.5" />
      </g>
      <g id="vg-post">
        <path d="M-10 0L-8 -7V-19H8V-7L10 0Z" fill="var(--jt-stone)" stroke="var(--jt-deep)" strokeWidth="1.5" />
        <path d="M-13 -18Q-6 -18 -4 -25H4Q6 -18 13 -18L9 -15H-9Z" fill="var(--jt-deep)" />
        <path d="M-5 -12V-7M0 -12V-7M5 -12V-7M-8 -5H8" stroke="var(--jt-deep)" strokeWidth="2" />
        <path d="M-8 -18H8M-4 -24H4" stroke="var(--jt-lit)" strokeWidth="1.6" />
      </g>
      <g id="vg-store">
        <path d="M-8 -3V2M0 -3V3M8 -3V2" stroke="var(--jt-deep)" strokeWidth="2.5" />
        <path d="M-11 -19H11V-4Q0 1 -11 -4Z" fill="var(--jt-stone)" stroke="var(--jt-deep)" strokeWidth="1.4" />
        <path d="M-7 -14V-6M-3 -13V-5M1 -14V-5M5 -14V-5M8 -15V-6" stroke="var(--jt-flank)" />
        <path d="M-11 -11Q0 -7 11 -11M-11 -5Q0 -1 11 -5" stroke="var(--jt-deep)" strokeWidth="1.4" fill="none" />
        <path d="M-14 -18L0 -29L14 -18Q0 -12 -14 -18Z" fill="var(--jt-tree)" stroke="var(--jt-deep)" />
        <path d="M-11 -18L0 -28L-3 -17ZM-1 -17L1 -25L4 -17Z" fill="var(--jt-lit)" />
      </g>
      <g id="vg-tent" stroke="var(--jt-deep)" strokeWidth="1.3">
        <path d="M-14 1L-5 -14L5 -16L15 -2L4 2Z" fill="var(--jt-route)" />
        <path d="M-5 -14L4 2L15 -2L5 -16Z" fill="var(--jt-stone)" />
        <path d="M-9 0L-5 -8L-2 1Z" fill="var(--jt-deep)" />
      </g>
      <path id="vg-stream" d="M729 119Q656 142 612 128Q593 127 570 150T504 189Q442 203 448 224T407 255Q356 260 322 238T264 222Q237 231 268 251T216 286Q175 299 136 267T47 251L-12 246" />
      <path id="vg-way" d="M125 163L158 166Q198 197 277 151Q329 112 394 134Q446 148 487 112L508 104Q600 114 668 79L724 74M604 255L575 257Q458 273 399 214Q346 172 258 189L161 169" />
    </defs>
    <rect width="720" height="320" fill="url(#vg-haze)" />
    <path d="M0 12L59 25L105 1L153 22L193 9L244 34L353 6L415 19L459 14L488 29L552 8L622 21L690 1L720 13V99H0Z" fill="var(--jt-flank)" opacity=".33" />
    <g opacity=".53">
      {[6, 78, 138, 236, 387, 441, 511, 583, 647, 701].map(x =>
        <use key={x} href="#vg-bluff" transform={`translate(${x} 65) scale(.87 .55)`} />)}
    </g>
    <path d="M0 69Q135 59 251 79T477 71Q519 56 620 67T720 52V320H0Z" fill="url(#vg-haze)" />
    <path d="M21 52L108 47L192 51ZM387 65L453 58L525 62ZM570 48L655 43L719 48Z" fill="var(--jt-sky)" opacity=".8" />
    {[[0, 124, 1.5, 1.3], [81, 101, .93, .82], [144, 95, 1, .95], [212, 109, 1.05, 1.22],
      [257, 109, .86, 1.05], [307, 86, 1.22, 1.25], [366, 74, .97, 1.05], [401, 77, .72, .68],
      [44, 168, .95, 1.27], [168, 133, .93, .81], [244, 139, .68, .7],
      [327, 115, .55, .42], [390, 122, .79, .42], [694, 58, 1, .84]].map(([x,y,w,h]) =>
      <use key={x} href="#vg-bluff" transform={`translate(${x} ${y}) scale(${w} ${h})`} />)}
    <path d="M427 121L455 98L497 82L545 86L577 99L601 112L555 126L535 141L472 145L442 137Z" fill="var(--jt-lit)" />
    <path d="M437 117L482 99L541 94L574 107L532 126L477 129Z" fill="var(--jt-land)" />
    <g fill="none" stroke="var(--jt-flank)" opacity=".63">
      <path d="M461 145L537 147L550 135M471 149L532 153M476 154L517 160M585 88Q635 83 672 65M601 91L642 84M604 122Q652 132 699 109" />
      <path d="M449 251Q499 232 566 238T701 217M468 251Q512 240 555 245M490 273L556 267M256 210L291 202L361 210M81 228Q138 211 190 222" />
    </g>
    <g fill="none">
      <use href="#vg-stream" stroke="var(--jt-flank)" strokeWidth="18" opacity=".25" />
      <use href="#vg-stream" stroke="var(--jt-foam)" strokeWidth="11" />
      <use href="#vg-stream" stroke="var(--jt-river)" strokeWidth="8" />
      <use href="#vg-stream" stroke="var(--jt-foam)" strokeDasharray="6 12 22 16" transform="translate(0 2)" opacity=".75" />
      <use href="#vg-way" stroke="var(--jt-flank)" strokeWidth="13" opacity=".42" />
      <use href="#vg-way" stroke="var(--jt-route)" strokeWidth="10" />
      <use href="#vg-way" stroke="var(--jt-stone)" strokeWidth="6" />
      <path d="M199 258L248 226L320 151M429 244L350 157M282 157L307 141L333 135" stroke="var(--jt-route)" strokeWidth="3.4" />
    </g>
    <g transform="translate(438 241) rotate(24)">
      <path d="M-16 -6H16V6H-16Z" fill="var(--jt-stone)" stroke="var(--jt-deep)" strokeWidth="1.6" />
      <path d="M-12 -5V5M-8 -5V5M-4 -5V5M0 -5V5M4 -5V5M8 -5V5M12 -5V5" stroke="var(--jt-deep)" />
    </g>
    <use href="#vg-bluff" transform="translate(304 174) scale(.48 .34)" />
    <use href="#vg-bluff" transform="translate(351 180) scale(.52 .4)" />
    <use href="#vg-bluff" transform="translate(398 193) scale(.73 .52)" />
    <use href="#vg-bluff" transform="translate(477 222) scale(.52 .65)" />
    <use href="#vg-bluff" transform="translate(698 224) scale(1.67 1.13)" />
    <use href="#vg-bluff" transform="translate(549 219) scale(.89 .6)" />
    <use href="#vg-bluff" transform="translate(18 229) scale(1.1 1.02)" />
    <g transform="translate(125 163)">
      <path d="M-60 -7L-43 -35L-22 -47L17 -31L33 -11L-5 3Z" fill="url(#vg-scree)" />
      <path d="M-50 -30L-25 -42L14 -35L-6 -21V-10L-50 -19Z" fill="var(--jt-stone)" stroke="var(--jt-deep)" strokeWidth="1.5" />
      <path d="M-6 -21L14 -35V-22L-6 -10Z" fill="var(--jt-tree)" stroke="var(--jt-deep)" />
      <path d="M-50 -30L-6 -21L14 -35" fill="none" stroke="var(--jt-deep)" strokeWidth="4" strokeDasharray="3 3" />
      <use href="#vg-post" transform="translate(-27 -25) scale(1.04)" />
      <use href="#vg-post" transform="translate(13 -32) scale(.57)" />
      <use href="#vg-post" transform="translate(-51 -27) scale(.66)" />
      <path d="M-65 9L-38 -3L27 3L37 25L-27 34L-62 26Z" fill="var(--jt-stone)" stroke="var(--jt-tree)" strokeWidth="2" strokeDasharray="2 3" />
      <use href="#vg-tent" x="-35" y="11" /><use href="#vg-tent" x="15" y="18" />
      <use href="#vg-tent" x="-43" y="24" /><use href="#vg-tent" x="-15" y="27" />
    </g>
    <g transform="translate(604 255)">
      <path d="M-44 9L-19 -15L38 -21L63 1L47 15L-16 23Z" stroke="var(--jt-deep)" strokeWidth="2.5" strokeDasharray="2 3" fill="var(--jt-stone)" />
      <use href="#vg-store" x="-12" y="-8" /><use href="#vg-store" x="14" y="-11" />
      <use href="#vg-store" x="39" y="-4" /><use href="#vg-store" y="9" />
      <use href="#vg-tent" x="-27" y="11" /><use href="#vg-tent" x="29" y="13" />
    </g>
    <use href="#vg-post" transform="translate(260 145) scale(.72)" />
    <use href="#vg-post" transform="translate(374 215) scale(.65)" />
    {[[14, 309, 1.6, 1.14], [106, 328, 1.24, 1], [145, 331, .78, .61], [256, 337, .98, .46],
      [336, 321, 1.3, .8], [414, 336, .92, .88], [482, 330, .96, .63], [698, 328, 1.03, 1.16]].map(([x,y,w,h]) =>
      <use key={x} href="#vg-bluff" transform={`translate(${x} ${y}) scale(${w} ${h})`} />)}
    {[[33, 146, .97], [58, 142, .78], [151, 131, .83], [207, 126, .83], [233, 139, .61], [276, 114, .76],
      [339, 116, .59], [370, 117, .84], [418, 109, .64], [461, 91, .52], [552, 84, .85], [615, 73, .78],
      [707, 112, .9], [9, 214, 1.1], [43, 225, .87], [87, 202, .64], [161, 213, .89], [258, 179, .52],
      [318, 177, .71], [386, 184, .61], [417, 197, .88], [476, 211, .81], [523, 230, .92], [566, 239, .72],
      [634, 204, .98], [659, 221, 1.07], [681, 244, 1.12], [182, 297, 1.1], [217, 308, .77], [306, 304, 1.02],
      [447, 303, .99], [510, 301, .86], [540, 309, 1.22], [671, 308, 1.11], [709, 290, 1.35]].map(([x,y,s]) =>
      <use key={x} href="#vg-pines" transform={`translate(${x} ${y}) scale(${s})`} />)}
  </g>;
}
