// Illustrative camp and approaches. The two roads converge in the forecourt.
import { roads } from "./qishanClose";
export default function RetreatLandscape() {
  return <g strokeLinejoin="round" strokeLinecap="round">
    <defs>
      <linearGradient id="rt-floor" x2="0" y2="1">
        <stop stopColor="var(--jt-sky)" /><stop offset=".39" stopColor="var(--jt-lit)" />
        <stop offset=".73" stopColor="var(--jt-land)" /><stop offset="1" stopColor="var(--jt-stone)" />
      </linearGradient>
      <linearGradient id="rt-slope" x1=".16" y1=".32" x2=".62" y2="1">
        <stop stopColor="var(--jt-lit)" /><stop offset=".7" stopColor="var(--jt-flank)" />
        <stop offset="1" stopColor="var(--jt-tree)" />
      </linearGradient>
      <pattern id="rt-hatch" width="5" height="8" patternTransform="rotate(39)" patternUnits="userSpaceOnUse">
        <path d="M0 0V8" stroke="var(--jt-deep)" strokeWidth="1.4" opacity=".48" />
      </pattern>
      <pattern id="rt-furrows" width="9" height="10" patternTransform="rotate(58)" patternUnits="userSpaceOnUse">
        <path d="M0 0V10" stroke="var(--jt-tree)" strokeWidth="3" opacity=".6" />
        <path d="M3 0V10" stroke="var(--jt-route)" strokeWidth="2" opacity=".75" />
      </pattern>
      <g id="rt-ridge">
        <path fill="url(#rt-slope)" stroke="var(--jt-flank)"
          d="M-140 87L-117 56 -101 49 -57 10 -33 22 -3 -6 14 6 27 4 70 42 85 33 110 55 135 92 78 106 41 96 8 112 -23 98 -54 103 -95 89Z" />
        <path fill="var(--jt-deep)" opacity=".58"
          d="M-3 -6L14 6 27 4 70 42 85 33 110 55 135 92 94 73 76 87 35 62 56 95 23 70 7 40 -6 30ZM-57 10L-33 22 -46 43 -32 65 -57 47Z" />
        <path fill="var(--jt-lit)" d="M-3 -5L-14 31 -37 39 -46 60 -12 47 -22 72 -54 92 -76 84 -39 49 -76 64 -49 33ZM-57 10L-61 34 -101 66 -72 32 -112 59Z" />
        <path fill="url(#rt-hatch)" d="M-120 78L-60 33 -51 11 -34 27 -2 -5 14 7 76 69 86 35 106 56 129 92 44 95 1 109 -44 98 -111 86Z" />
        <g stroke="var(--jt-deep)" fill="none" opacity=".55">
          <path d="M-129 79L-94 69 -63 40M-100 80L-71 60 -51 59 -24 26 -7 13M-80 85L-55 72 -19 51 4 22 32 54 48 61 84 89" />
          <path d="M-47 91L-13 62 1 39 12 56 29 68 41 85M-33 94L-6 73 4 60 24 83M-23 96L2 79 18 94M-3 99L9 92M73 55L97 76 117 85" />
        </g>
        <path d="M-93 44L-57 11 -48 17M-32 24L-5 -2 6 6M21 8L27 6 50 27M-11 35L-30 45 -38 56M-85 74L-50 44" fill="none" stroke="var(--jt-route)" strokeWidth="2" opacity=".63" />
      </g>
      <g id="rt-fir">
        <ellipse cx="5" cy="1" rx="10" ry="2.3" fill="var(--jt-deep)" opacity=".27" />
        <path d="M0 -29L-6 -17 -3 -18 -8 -10 -4 -11 -9 -3 -1 -5V1H1V-5L9 -3 4 -11 8 -10 3 -18 6 -17Z" fill="var(--jt-tree)" stroke="var(--jt-deep)" />
        <path d="M0 -28L-5 -18 -2 -19 -7 -11 -3 -13 -8 -4 0 -10Z" fill="var(--jt-lit)" />
      </g>
      <g id="rt-wood">
        <use href="#rt-fir" transform="translate(-11 0) scale(.82)" />
        <use href="#rt-fir" transform="translate(13 -2) scale(.7)" />
        <use href="#rt-fir" transform="translate(0 4) scale(1.24)" />
        <use href="#rt-fir" transform="translate(10 8) scale(.86)" />
      </g>
      <g id="rt-store" stroke="var(--jt-deep)" strokeWidth="1.6">
        <path d="M-15 0L0 5 29 0 14 -5Z" fill="var(--jt-deep)" stroke="none" opacity=".36" />
        <path d="M-11 -9V0M0 -8V3M11 -8V0" strokeWidth="3" />
        <path d="M-15 -22V-6Q0 0 15 -6V-22" fill="var(--jt-stone)" />
        <path d="M5 -22V-4L15 -6V-22Z" fill="var(--jt-flank)" stroke="none" />
        <path d="M-15 -11Q0 -6 15 -11M-15 -17Q0 -12 15 -17" fill="none" />
        <path d="M-19 -20L0 -37 19 -20Q0 -12 -19 -20Z" fill="var(--jt-deep)" />
        <path d="M-16 -21L0 -35 -5 -19ZM-3 -19L0 -34 4 -19Z" fill="var(--jt-stone)" stroke="none" />
        <path d="M-9 -15H-3V-9H-9Z" fill="var(--jt-deep)" />
      </g>
      <g id="rt-tent">
        <path d="M-20 0L3 7 34 2 25 -6Z" fill="var(--jt-deep)" opacity=".32" />
        <path d="M-20 0L-6 -22 8 3Z" fill="var(--jt-route)" stroke="var(--jt-deep)" strokeWidth="1.6" />
        <path d="M-6 -22L13 -26 27 -3 8 3Z" fill="var(--jt-stone)" stroke="var(--jt-deep)" strokeWidth="1.6" />
        <path d="M-11 1L-6 -15 0 2Z" fill="var(--jt-deep)" />
        <path d="M-2 -20L10 0M6 -23L19 -3" stroke="var(--jt-route)" />
      </g>
      <path id="rt-west" d={roads.west + " L350 261"} />
      <path id="rt-east" d={roads.east + " Q435 263 350 261"} />
      <path id="rt-stream" d="M-16 209Q45 190 81 221T156 244Q208 240 232 270T316 304Q368 306 395 330" />
    </defs>
    <rect width="720" height="320" fill="url(#rt-floor)" />
    <g opacity=".48">
      {[10, 193, 362, 520, 691].map(x => <use key={x} href="#rt-ridge" transform={`translate(${x} ${x % 18 - 16}) scale(.92 .74)`} />)}
    </g>
    <path d="M0 39L143 49 12 52ZM188 37L368 21 253 39ZM456 48L681 33 618 47Z" fill="var(--jt-sky)" opacity=".72" />
    <use href="#rt-ridge" transform="translate(267 31) scale(1.16 1.16)" />
    <use href="#rt-ridge" transform="translate(424 23) scale(1 1.26)" />
    <use href="#rt-ridge" transform="translate(344 79) scale(1.26 .86)" />
    <use href="#rt-ridge" transform="translate(10 57) scale(.56 1.08)" />
    <use href="#rt-ridge" transform="translate(217 87) scale(.59 .86)" />
    <use href="#rt-ridge" transform="translate(492 69) scale(.49 1.14)" />
    <use href="#rt-ridge" transform="translate(686 49) scale(.64 1.27)" />
    <use href="#rt-ridge" transform="translate(647 109) scale(.53 .81)" />
    <path fill="var(--jt-land)" opacity=".53" d="M0 174Q157 201 259 175T511 184T720 173V320H0Z" />
    <g stroke="var(--jt-flank)" fill="none" opacity=".52">
      <path d="M28 169Q95 180 105 189T149 199M120 192Q168 204 174 215T234 227M202 184Q276 162 320 173T391 176M370 188Q429 161 492 181M443 186Q486 181 514 195M575 206Q624 209 739 179M583 212L716 198" />
      <path d="M168 263Q198 265 205 284T257 310M182 280L206 309 238 318M422 297Q476 294 516 271T644 255" />
    </g>
    <g fill="var(--jt-lit)" stroke="var(--jt-flank)" strokeWidth="1.5">
      <path id="rt-fields" d="M-8 229L57 235 91 271 38 288 -8 274ZM56 295L107 277 162 298 113 320H73ZM506 305L594 261 663 280 588 323ZM626 320L687 286 732 302V320ZM596 237L661 210 726 211V246L679 261Z" />
      <use href="#rt-fields" fill="url(#rt-furrows)" />
    </g>
    <g fill="none">
      <use href="#rt-stream" stroke="var(--jt-flank)" strokeWidth="22" opacity=".48" />
      <use href="#rt-stream" stroke="var(--jt-foam)" strokeWidth="15" />
      <use href="#rt-stream" stroke="var(--jt-river)" strokeWidth="12" />
      <use href="#rt-stream" stroke="var(--jt-foam)" strokeWidth="1.6" strokeDasharray="22 11 4 8" transform="translate(0 3)" />
      <use href="#rt-west" stroke="var(--jt-flank)" strokeWidth="16" opacity=".58" />
      <use href="#rt-east" stroke="var(--jt-deep)" strokeWidth="10" opacity=".46" />
      <use href="#rt-west" stroke="var(--jt-route)" strokeWidth="12" />
      <use href="#rt-east" stroke="var(--jt-route)" strokeWidth="7" />
      <use href="#rt-west" stroke="var(--jt-stone)" strokeWidth="3" strokeDasharray="18 6" />
      <path d="M644 268L563 240 510 227M132 310L180 235 228 210" stroke="var(--jt-route)" strokeWidth="5" />
    </g>
    <path d="M162 255L176 235 190 233 174 258Z" fill="var(--jt-stone)" stroke="var(--jt-deep)" strokeWidth="2" />
    <path d="M168 248H181M171 243H184M174 238H187" stroke="var(--jt-deep)" />
    <g>
      {[[55,113,.87],[75,139,.78],[42,174,1],[86,183,.65],[155,132,.78],[188,158,.66],
        [205,179,.86],[238,189,.65],[271,182,.7],[317,176,.78],[393,168,.84],[451,179,.73],
        [490,190,.78],[536,134,.6],[608,133,.75],[587,178,.84],[620,197,.92],[686,188,.76],
        [27,300,1.2],[103,253,.8],[129,266,.85],[215,319,1.05],[475,308,1.24],[542,264,.8],[701,276,1.15]]
        .map(([x,y,s]) => <use key={x} href="#rt-wood" transform={`translate(${x} ${y}) scale(${s})`} />)}
    </g>
    <path d="M253 199L383 167 473 198V232L399 283 301 273Z" fill="var(--jt-stone)" opacity=".48" />
    <path d="M276 227L250 203 383 169 475 201 472 231M304 270L384 287 433 268" stroke="var(--jt-deep)" strokeWidth="8" strokeDasharray="2 3" fill="none" />
    <path d="M276 227L250 203 383 169 475 201 472 231M304 270L384 287 433 268" stroke="var(--jt-deep)" strokeWidth="1.8" fill="none" />
    <use href="#rt-tent" transform="translate(321 194) scale(.77)" />
    <use href="#rt-tent" transform="translate(288 205) scale(.84)" />
    <use href="#rt-tent" transform="translate(303 225) scale(.84)" />
    <use href="#rt-store" x="439" y="220" />
    <use href="#rt-store" x="403" y="226" />
    <g transform="translate(350 243)" stroke="var(--jt-deep)" strokeWidth="1.8">
      <path fill="var(--jt-deep)" opacity=".3" d="M-32 0L5 9 63 -3 12 -22Z" />
      <path fill="var(--jt-flank)" d="M-2 0L32 -10V-27L-2 -21Z" />
      <path fill="var(--jt-route)" d="M-30 -4L0 3 24 -5V-22L-4 -36 -30 -24Z" />
      <path fill="var(--jt-stone)" d="M0 3L24 -5V-25L0 -17Z" />
      <path fill="var(--jt-deep)" d="M-19 -2L-10 -19 -2 2Z" />
      <path fill="var(--jt-stone)" d="M-37 -22Q-16 -27 -9 -49Q7 -32 32 -29L37 -25 1 -17Z" />
      <path fill="var(--jt-route)" d="M-37 -22Q-16 -27 -9 -49L1 -17Z" />
      <path d="M-29 -17L-41 -2M22 -18L36 -6M2 -13L9 2M-9 -52V-46" fill="none" />
      <path d="M-6 -43L16 -23 2 -20Z" fill="var(--jt-flank)" stroke="none" />
      <path d="M-28 -14L-2 -9 24 -16" fill="none" stroke="var(--jt-wei)" strokeWidth="3" />
    </g>
  </g>;
}
