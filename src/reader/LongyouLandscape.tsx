// Oblique stage for the second council. The five anchors locate the decisions,
// not county seats, gates known to be open, or surveyed routes through the hills.
export default function LongyouLandscape() {
  return <g strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    <defs>
      <linearGradient id="ly-air" x2="0" y2="1">
        <stop stopColor="var(--jt-sky)" /><stop offset=".62" stopColor="var(--jt-land)" />
        <stop offset="1" stopColor="var(--jt-stone)" />
      </linearGradient>
      <linearGradient id="ly-cliff" x1=".15" y1="0" x2=".35" y2="1">
        <stop stopColor="var(--jt-stone)" /><stop offset="1" stopColor="var(--jt-flank)" />
      </linearGradient>
      <linearGradient id="ly-peak" x1=".2" y1=".1" x2=".65" y2=".9">
        <stop stopColor="var(--jt-lit)" /><stop offset=".63" stopColor="var(--jt-flank)" />
        <stop offset="1" stopColor="var(--jt-tree)" />
      </linearGradient>
      <pattern id="ly-hatch" width="5" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(33)">
        <path d="M0 0V8" stroke="var(--jt-deep)" opacity=".48" strokeWidth="1.4" />
      </pattern>
      <g id="ly-cedar">
        <path d="M-6 0L6 3L15 2L5 -1Z" fill="var(--jt-deep)" opacity=".22" />
        <path d="M0 -17L-5 -8H-3L-7 -3H-4L-8 1L0 0L8 1L4 -3H7L3 -8H5Z" fill="var(--jt-tree)" />
        <path d="M0 -17L-5 -8H-3L-7 -3L-3 -5L-8 1L1 -3L-2 -4L1 -8H-1Z" fill="var(--jt-lit)" opacity=".68" />
        <path d="M0 2V-5" stroke="var(--jt-deep)" />
      </g>
      <g id="ly-trees">
        <use href="#ly-cedar" transform="translate(-11 0) scale(.78)" />
        <use href="#ly-cedar" transform="translate(1 -2) scale(1.13)" />
        <use href="#ly-cedar" x="12" y="2" />
        <use href="#ly-cedar" transform="translate(-3 5) scale(.69)" />
      </g>
      <g id="ly-terrace">
        <path d="M0 39L17 13L53 2L98 7L132 1L159 17L178 39L134 35L116 44L71 36L48 43Z" fill="url(#ly-cliff)" />
        <path d="M0 39L17 13L53 2L98 7L132 1L159 17L160 24L127 12L104 19L47 16L34 28L17 26Z" fill="var(--jt-lit)" />
        <path d="M17 13L53 2L98 7L132 1L159 17L127 10L99 16L47 13L34 24L16 22Z" fill="var(--jt-land)" />
        <path d="M8 35L19 25L34 26L46 15L85 17M45 19L39 31L32 36M49 16L47 28L40 39M55 17L59 25L52 32M77 18L73 28L78 34M86 18L84 27L95 36M101 18L109 29L107 37M117 16L114 26L119 34M125 15L136 31M138 17L143 27L160 34"
          stroke="var(--jt-flank)" opacity=".8" fill="none" />
        <path d="M23 18L51 9L99 12L133 6M36 20L46 13L74 15M97 18L129 11L143 15" fill="none" stroke="var(--jt-route)" opacity=".7" />
      </g>
      <g id="ly-crag">
        <path id="ly-face" d="M-60 8L-42 -12L-36 -26L-20 -34L-12 -50L0 -57L13 -37L21 -38L32 -20L42 -14L58 7L18 2L8 11L-11 2L-33 10L-42 5Z" fill="url(#ly-peak)" />
        <use href="#ly-face" fill="url(#ly-hatch)" />
        <path d="M0 -57L13 -37L21 -38L32 -20L42 -14L58 7L29 -2L14 -21L21 -5L2 -19L-6 -28L3 -45Z" fill="var(--jt-deep)" opacity=".52" />
        <path d="M0 -57L-12 -50L-20 -34L-36 -26L-42 -12L-60 8L-34 -8L-31 -20L-12 -29L-7 -42ZM-10 -24L-27 -11L-33 7L-11 -7L-17 -7ZM3 -42L-2 -33L6 -29L11 -19L8 -35Z" fill="var(--jt-lit)" />
        <path d="M-47 -8L-37 -22L-17 -33L-9 -48L0 -57M-29 -9L-14 -20M12 -33L20 -35L27 -24" fill="none" stroke="var(--jt-route)" opacity=".78" strokeWidth="1.25" />
        <path d="M-29 4L-10 -6L-6 -17L6 -11L11 -1M-19 3L-6 -4L-4 -11L3 -5M23 -26L28 -16L38 -9L44 -1M3 -49L6 -42" fill="none" stroke="var(--jt-deep)" opacity=".62" />
      </g>
      <g id="ly-fields">
        <path d="M0 0H72L92 26H17Z" fill="var(--jt-lit)" />
        <path d="M24 0H47L68 26H44Z" fill="var(--jt-stone)" />
        <path d="M7 4H72M9 8H76M13 14H81M16 18H84M19 22H86" fill="none" stroke="var(--jt-flank)" opacity=".45" />
        <path d="M24 0L44 26M47 0L68 26M9 11H80" fill="none" stroke="var(--jt-sky)" strokeWidth="2" />
      </g>
      <path id="ly-wei" d="M-8 130Q40 121 77 141T144 153Q178 140 211 167T283 180T337 168Q359 178 391 174T465 157Q528 155 549 130T613 91Q644 93 672 74T729 65" />
      <path id="ly-roads" d="M169 255Q159 224 190 210T234 160M91 108Q130 105 162 124T232 149Q286 125 317 120T357 89M246 151Q275 143 301 151T364 142Q371 135 389 139T424 137Q440 134 445 145T466 151L478 162Q485 186 510 193T580 160Q601 144 644 132M477 272Q455 249 489 224T513 192" />
      <g id="ly-tower">
        <path d="M-6 0L-5 -5V-12H5V-5L6 0Z" fill="var(--jt-stone)" stroke="var(--jt-deep)" />
        <path d="M-10 -13Q-5 -13 -3 -18H3Q5 -13 10 -13L6 -10H-6Z" fill="var(--jt-deep)" />
        <path d="M-6 -13H6M-3 -17H3" stroke="var(--jt-lit)" />
        <path d="M-2 -8V-5M2 -8V-5" stroke="var(--jt-deep)" strokeWidth="1.7" />
      </g>
      <g id="ly-town">
        <path d="M-29 6L6 21L40 7L14 -4Z" fill="var(--jt-deep)" opacity=".32" />
        <path d="M-29 -4L-5 -13L29 -5L5 6Z" fill="var(--jt-land)" stroke="var(--jt-deep)" strokeWidth="1.7" />
        <use href="#ly-tower" transform="translate(-5 -6) scale(.83)" />
        <path d="M-19 -4L-11 -7L-6 -3L-13 0ZM2 -6L7 -9L16 -6L10 -3Z" fill="var(--jt-tree)" />
        <path d="M-29 -4L5 6V17L-29 6Z" stroke="var(--jt-deep)" strokeWidth="1.2" fill="var(--jt-stone)" />
        <path d="M5 6L29 -5V5L5 17Z" fill="var(--jt-tree)" stroke="var(--jt-deep)" />
        <path d="M-28 -3L5 7L28 -4" fill="none" stroke="var(--jt-route)" strokeWidth="3" />
        <path d="M-28 -3L5 7L28 -4" fill="none" stroke="var(--jt-deep)" strokeWidth="3.4" strokeDasharray="2 3" />
        <use href="#ly-tower" transform="translate(-28 -1) scale(.64)" />
        <use href="#ly-tower" transform="translate(28 -2) scale(.64)" />
        <use href="#ly-tower" transform="translate(-9 5) scale(1.1)" />
        <path d="M-14 11V3H-4V14Z" fill="var(--jt-deep)" />
        <path d="M-12 10V5H-6V12Z" fill="var(--jt-flank)" />
      </g>
    </defs>
    <rect width="720" height="320" fill="url(#ly-air)" />
    <g opacity=".42">
      <path d="M0 16L31 28L86 7L128 27L152 23L207 3L255 18L303 6L340 16L423 0L510 30L540 10L587 23L625 5L672 19L720 3V81H0Z" fill="var(--jt-flank)" />
      {[0, 90, 161, 284, 537, 590, 668].map(x => <use key={x} href="#ly-crag" transform={`translate(${x} 49) scale(.96 .53)`} />)}
    </g>
    <path d="M0 62Q122 40 248 61T464 60Q581 36 720 51V320H0Z" fill="url(#ly-air)" />
    <path d="M0 36H116L51 41H0ZM213 47L277 43L370 48ZM478 33L549 29L628 34Z" fill="var(--jt-sky)" opacity=".76" />
    <g opacity=".86">
      {[
        [-41, 39, 1.2, .9], [106, 37, .97, 1.2], [248, 31, .85, .6], [114, 75, 1.2, .85],
        [-53, 89, .68, 1], [284, 99, .62, .65], [-39, 145, 1.14, 1.2], [96, 174, .63, 1],
        [-50, 201, 1.26, 1.25], [218, 202, .82, .87], [203, 242, 1.34, 1.33],
      ].map(([x, y, w, h]) => <use key={x} href="#ly-terrace" transform={`translate(${x} ${y}) scale(${w} ${h})`} />)}
    </g>
    <g opacity=".72">
      {[[503, 76], [577, 57], [537, 195], [610, 172], [682, 150], [556, 224], [630, 200], [697, 179]].map(([x,y]) =>
        <use key={x} href="#ly-fields" transform={`translate(${x} ${y}) rotate(-17) scale(.9)`} />)}
    </g>
    <g fill="none" stroke="var(--jt-flank)" opacity=".6">
      <path d="M0 119Q43 108 80 125T147 141M5 115Q38 104 79 119M270 158Q300 161 319 149T363 150M287 195Q321 177 355 193M289 199Q323 182 342 194" />
      <path d="M500 134Q537 137 562 103T616 79M499 128Q533 127 549 108M544 164Q582 134 603 136T691 107L720 84M560 162Q612 129 640 144T720 117" />
    </g>
    <use href="#ly-crag" transform="translate(439 65) scale(1.06 1.24)" />
    <use href="#ly-crag" transform="translate(478 94) scale(.93 1.27)" />
    <use href="#ly-crag" transform="translate(422 125) scale(1.08 1.46)" />
    <use href="#ly-crag" transform="translate(457 143) scale(.92 .75)" />
    <use href="#ly-crag" transform="translate(384 135) scale(.66 .57)" />
    <use href="#ly-crag" transform="translate(396 237) scale(1.56 .82)" />
    <use href="#ly-crag" transform="translate(349 267) scale(1 1.05)" />
    <use href="#ly-crag" transform="translate(402 283) scale(1.38 1.33)" />
    {[[0, 277, 1.3], [72, 282, 1], [546, 279, .84], [613, 272, .95], [675, 283, 1.48], [730, 265, 1.1],
      [22, 326, 1.36], [104, 331, 1.2], [169, 344, .92], [281, 330, .92], [348, 338, 1.3], [429, 338, 1.1],
      [529, 325, .91], [592, 329, 1.4], [680, 326, 1.06], [735, 343, 1.44]].map(([x,y,s]) =>
      <use key={x} href="#ly-crag" transform={`translate(${x} ${y}) scale(${s})`} />)}
    <g fill="none">
      <use href="#ly-wei" stroke="var(--jt-flank)" strokeWidth="18" opacity=".28" />
      <use href="#ly-wei" stroke="var(--jt-foam)" strokeWidth="12" />
      <use href="#ly-wei" stroke="var(--jt-river)" strokeWidth="9.2" />
      <use href="#ly-wei" stroke="var(--jt-foam)" strokeDasharray="31 8 4 17" transform="translate(3 -2)" opacity=".75" />
      <use href="#ly-wei" stroke="var(--jt-foam)" strokeDasharray="7 17 23 16" transform="translate(4 2)" opacity=".7" />
      <use href="#ly-roads" stroke="var(--jt-stone)" strokeWidth="6" />
      <use href="#ly-roads" stroke="var(--jt-route)" strokeWidth="3.2" />
    </g>
    {[[17, 87, .8], [50, 106, .57], [125, 90, .8], [147, 112, .76], [211, 104, .51], [192, 140, .84],
      [308, 80, .67], [330, 101, .51], [379, 128, .65], [398, 116, .85], [435, 93, .61], [475, 115, .73],
      [511, 93, .72], [542, 102, .6], [570, 73, .72], [706, 115, .83], [683, 138, .59], [602, 116, .77],
      [85, 217, .77], [119, 229, .72], [240, 200, .81], [275, 211, .65], [311, 161, .54], [352, 206, .8],
      [409, 211, .66], [441, 224, .74], [489, 242, .82], [521, 257, .68], [568, 273, .86], [648, 261, .94],
      [11, 303, 1.17], [45, 316, 1.35], [202, 302, .89], [227, 313, .95], [455, 312, .86], [710, 297, 1.2]].map(([x,y,s]) =>
      <use key={x} href="#ly-trees" transform={`translate(${x} ${y}) scale(${s})`} />)}
    {[[92, 96, .87], [232, 148, .94], [360, 79, .82], [513, 184, .88], [645, 116, 1.25]].map(([x,y,s]) =>
      <use key={x} href="#ly-town" transform={`translate(${x} ${y}) scale(${s})`} />)}
  </g>;
}
