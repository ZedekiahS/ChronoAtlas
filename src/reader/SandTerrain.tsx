import type { SiteIcon, Table } from "./sandTable";

// The terrain is an illustration, not a reconstruction of a historical riverbed.
// Keep the middle band open for the scene's paths and named sites.
export function SandTerrain({ table }: { table: Table }) {
  const { terrain: kind, points } = table;
  const fleet = kind === "fleet";
  const water = kind === "river" || kind === "flood" || fleet;
  const mountains = kind === "pass" || kind === "hills";
  const town = kind === "city";
  const flood = kind === "flood";
  const forest = kind === "grove" || kind === "woodedBank";
  const channel = fleet ? 228 : flood ? 135 : 81;
  return <g>
    <defs>
      <linearGradient id="bt-land" x1=".1" x2=".35" y2="1">
        <stop stopColor="#b9c6aa" /><stop offset=".46" stopColor={forest ? "#c2cb96" : "#eee2b9"} />
        <stop offset="1" stopColor={flood ? "#87ada1" : "#c6bd8c"} />
      </linearGradient>
      <linearGradient id="bt-slope" x1=".3" x2=".5" y2="1">
        <stop stopColor="#416858"/><stop offset="1" stopColor="#a4ad75"/>
      </linearGradient>
      <linearGradient id="bt-channel" x2="0" y2="1">
        <stop stopColor="#81bdbd"/><stop offset=".38" stopColor="#488990"/><stop offset=".8" stopColor="#39808d"/><stop offset="1" stopColor="#89c1c1"/>
      </linearGradient>
      <pattern id="bt-hatch" width="4" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(36)">
        <path d="M0 0V7" stroke="#143e3a" opacity=".36" strokeWidth="1.4"/>
      </pattern>
      <pattern id="bt-grain" width="47" height="32" patternUnits="userSpaceOnUse">
        <path d="M1 11h4m5 -5h1m16 17h7m-21 5h2m19 -17h5" stroke="#566740" opacity=".23"/>
        <path d="M9 20h3m34 -14h-2m-23 5h4m-20 4h2" stroke="#fffbe2" opacity=".65"/>
      </pattern>
      <g id="bt-peak" strokeLinejoin="round">
        <path d="M-118 1L-78 -29L-63 -48L-50 -44L-19 -81L-11 -80L1 -100L27 -67L35 -69L54 -48L74 -35L79 -23L123 0Q74 1 47 9L-32 13Z" fill="url(#bt-slope)"/>
        <path d="M-118 1L-78 -29L-63 -48L-50 -44L-19 -81L-11 -80L1 -100L-7 -61L-39 -33L-15 -45L-32 -19L-92 -4L-73 -17ZM35 -69L31 -46L43 -27L17 -48Z" fill="#c7cc93"/>
        <path d="M1 -99L26 -66L13 -71L13 -61L54 -14L8 -45L19 -23L-7 -50L3 -76L-7 -61ZM36 -66L54 -47L72 -35L79 -23L113 -4L74 -13L51 -34L46 -33Z" fill="#20473e" opacity=".8"/>
        <path d="M-81 -13L-25 -55L-37 -34L-8 -48L-31 -14ZM3 -82L29 -48L84 -19L55 -14L38 5L-7 -29Z" fill="url(#bt-hatch)"/>
        <path d="M-78 -29L-63 -48L-50 -44L-19 -81L-11 -80L1 -100L27 -67L35 -69L54 -48M-90 -6L-54 -29L-19 -73M-61 -6L-9 -36L-27 -13M69 -21L43 -43L60 -16" fill="none" stroke="#fff5c1" strokeWidth="1.4" opacity=".7"/>
      </g>
      <g id="bt-tree">
        <ellipse cx="5" rx="10" ry="2.5" fill="#435434" opacity=".4"/>
        <path d="M-1 0v-6h2v6Z" fill="#584e32"/>
        <path d="M-9 -3L-4 -11H-7L-2 -20H-4L0 -29L6 -18H4L8 -10H5L10 -3L0 -2Z" fill="#315448"/>
        <path d="M-9 -3L-4 -11H-7L-2 -20H-4L0 -29L1 -11L4 -9L-1 -10L0 -5Z" fill="#75935b"/>
      </g>
      <g id="bt-woods">
        {[0,1,2,3,4,5,6].map(i => <use href="#bt-tree" key={i} transform={`translate(${(i * 25) % 64} ${i * 3}) scale(${.6 + i % 4 * .17})`} />)}
      </g>
      <g id="bt-roofs">
        <path d="M0 0L15 -8H49L61 0L49 5H11Z" fill="#585940" opacity=".3"/>
        <path d="M8 -5H48V1H8Z" fill="#be9460"/>
        <path d="M0 -4L12 -11H43L55 -4Z" fill="#646856"/><path d="M2 -4H54M12 -11H43" stroke="#ffebc6" />
      </g>
      <path id="bt-river" d="M-40 206C55 129 124 178 207 183S330 135 413 167S535 216 606 181S718 146 821 166" />
      <g id="bt-farm" stroke="#fff0c5" strokeWidth="1.8" fill="none">
        <path d="M0 0L76 -7L150 33L66 44Z" fill="#a4ae6e" />
        <path d="M15 10L90 1M34 21L114 12M55 34L135 24M24 -2L94 41M51 -5L121 36" />
      </g>
    </defs>
    <rect width="780" height="360" fill="url(#bt-land)"/>
    <g fill="none" stroke="#808357" strokeWidth="1.2" opacity=".5">
      {[0,10,21,37,60].map(y => <path key={y} transform={`translate(0 ${y})`} d="M-20 61Q123 -8 212 27T385 50Q482 19 591 55T803 5M-11 293Q114 254 234 296T496 281T800 244"/>)}
    </g>
    {town ? <>
      <g opacity=".78">{Array.from({length: 8}, (_,i) => <g key={i} transform={`translate(${i * 100 + 9} 12)`}>
        {[12,40,66,97,247,275,304,338].map(y=><use key={y} href="#bt-roofs" x={y % 3 * 10} y={y}/>)}
      </g>)}</g>
      <path d="M0 124H780M0 231H780M242 0V360M548 0V360" stroke="#f5e7bf" strokeWidth="14" opacity=".8"/>
      <path d="M160 0V136M160 209V360M656 0V136M656 209V360" stroke="#50594b" strokeWidth="21"/>
      <path d="M155 0V136M155 209V360M651 0V136M651 209V360" stroke="#999577" strokeWidth="10" strokeDasharray="7 3"/>
    </> : <>
      <g opacity=".48">{[0,135,259,370,548,662,737].map((x,i) =>
        <use key={x} href="#bt-peak" transform={`translate(${x} ${mountains ? 88 : 36}) scale(1.3 ${.5 + i % 4 * .21})`} />)}</g>
      {!mountains && !flood && !forest && !fleet && <g opacity=".75">
        <use href="#bt-farm" x="-30" y="66"/><use href="#bt-farm" x="640" y="40"/>
        <use href="#bt-farm" x="163" y="319"/><use href="#bt-farm" x="527" y="291"/>
      </g>}
      {water && <g fill="none">
        {flood && <><path d="M-20 16Q96 116 258 180T426 382M578 185Q651 290 800 300" stroke="#85b5ab" strokeWidth="102" opacity=".86"/>
          <path d="M-20 16Q96 116 258 180T426 382M578 185Q651 290 800 300" stroke="#579899" strokeWidth="51" opacity=".78"/></>}
        <use href="#bt-river" stroke="#738a65" strokeWidth={channel + 12} opacity=".6"/>
        <use href="#bt-river" stroke="#d5f2df" strokeWidth={channel + 5} />
        <use href="#bt-river" stroke="url(#bt-channel)" strokeWidth={channel} />
        {Array.from({length: Math.floor(channel / 12)}, (_,i) => <use key={i} href="#bt-river" y={i * 12 + 10 - channel / 2} opacity=".65" stroke="#e1f3db" strokeDasharray={`${10 + i % 6 * 7} 18 5 39 3 17`}/>)}
        {flood && <g strokeLinejoin="round">
          <path d="M222 105L353 48L490 89V136L361 182L222 152Z" fill="#b5ae81" stroke="#6c6b4d" strokeWidth="10"/>
          <path d="M222 105V153L361 182L490 136V89L361 135Z" fill="#77755d" stroke="#464e43" strokeWidth="3"/>
          <path d="M222 105L361 135L490 89" stroke="#e8d39b" strokeDasharray="8 3" strokeWidth="9"/>
          <path d="M204 153L346 186M365 190L503 140" stroke="#f6f5d6" strokeDasharray="30 5" strokeWidth="3"/>
        </g>}
      </g>}
      {mountains && <>
        {[[12,136,1.5],[166,104,.8],[284,92,1],[486,84,.85],[594,122,1.2],[763,103,1],
          [15,376,1.3],[202,380,1],[673,399,1.6],[821,347,.9]].map(([x,y,s]) =>
          <use key={x} href="#bt-peak" transform={`translate(${x} ${y}) scale(${s})`}/>)}
        {kind === "pass" && <><use href="#bt-peak" transform="translate(414 137) scale(.92 1.2)"/>
          <use href="#bt-peak" transform="translate(364 382) scale(1.06 1.65)"/></>}
      </>}
      {kind === "camp" && <g fill="none" stroke="#866b44">
        <path d="M-20 28H224L333 88H461L563 28H820M-20 327H224L333 267H461L563 327H820" strokeWidth="13" strokeDasharray="3 2" />
        <path d="M-20 28H224L333 88H461L563 28H820M-20 327H224L333 267H461L563 327H820" strokeWidth="2"/>
      </g>}
    </>}
    {Array.from({length: forest ? 56 : town ? 5 : 18}, (_,i) => {
      const x = (i * 113) % 823 - 46;
      const y = (i * 47) % (forest ? 125 : fleet ? 25 : 68);
      return <use href="#bt-woods" key={i} transform={`translate(${x} ${i%2 ? 351 - y : 22 + y}) scale(${.5 + i%6 * .13})`}/>;
    })}
    {kind === "woodedBank" && <g fill="none">
      <path d="M-20 344Q142 260 357 321T812 282V380H-20Z" fill="#518d90" stroke="#faf4ce" strokeWidth="4"/>
      <path d="M-20 361Q142 277 357 338T812 299" stroke="#dff5e9" strokeWidth="2" strokeDasharray="30 6 11 19"/>
    </g>}
    {points.map(([name,icon,x,y]) => {
      const anchor = `translate(${x*7.8} ${y*3.6})`;
      if (mountains && icon === "gate") return <g key={name} transform={anchor}>
        <use href="#bt-peak" transform="translate(-95 14) scale(.66 1.05)"/>
        <use href="#bt-peak" transform="translate(92 26) scale(-.63 1.25)"/>
        <path d="M-59 24L-31 13L-13 7H15L51 19" fill="none" stroke="#4a4633" strokeWidth="8"/>
        <path d="M-59 20L-31 9L-13 3H15L51 15" fill="none" stroke="#e6c373" strokeWidth="5" strokeDasharray="5 2"/>
      </g>;
      if (icon === "ridge") return <use key={name} href="#bt-peak" transform={anchor + " translate(0 38) scale(.75 .88)"}/>;
      if (!water && (icon === "boats" || icon === "ford" || icon === "bridge")) {
        return <g key={name} transform={anchor} fill="none">
          <path d="M-86 23Q-60 9 -34 15T28 9T90 6" stroke="#387683" strokeWidth="22"/>
          <path d="M-86 23Q-60 9 -34 15T28 9T90 6" stroke="#cfe2cc" strokeDasharray="18 4 6 9" strokeWidth="2"/>
        </g>;
      }
      if (kind === "river" && (icon === "camp" || icon === "fort" || icon === "store" || icon === "court") && Math.abs(y-50) < 8) {
        return <path key={name} transform={anchor} d="M-58 73L-49 45L-23 36L-5 6L10 4L22 27L53 46L58 73"
          fill="#d6ca97" stroke="#f2ecd2" strokeWidth="2"/>;
      }
    })}
    <rect width="780" height="360" fill="url(#bt-grain)"/>
  </g>;
}

function Piece({ type }: { type: SiteIcon }) {
  switch (type) {
    case "ridge": return <>
      <path d="M-25 12L-9 -12L-2 -6L6 -20L25 12Z" fill="#80a467" />
      <path d="M6 -20L8 1L14 12H25Z" fill="#3b6657"/>
      <path d="M-6 2L6 -20L13 -8L6 -11Z" />
    </>;
    case "boats": return <>
      <path d="M-25 3L-18 13H13L25 1L13 4H-16Z" fill="#a15932"/>
      <path d="M-5 4V-21M-4 -19Q12 -17 15 -3H-4Z"/>
      <path d="M-6 -16L-16 -6H-6Z" fill="#eab453"/>
      <path d="M-25 14L-10 16L1 14L15 16L22 13" stroke="#e0faff" fill="none"/>
    </>;
    case "bridge": case "ford": return <>
      <path d="M-25 7Q-20 3 -13 7T2 7T17 7T24 7M-22 14Q-15 10 -8 14T6 14T20 14" fill="none" stroke="#146177" strokeWidth="4"/>
      {type === "bridge" ? <path d="M-24 -6Q0 -25 24 -6V5H15Q0 -13 -15 5H-24Z" /> : <path d="M-17 1H10L20 -4L13 6H-13ZM0 0V-19L14 -14L0 -10Z"/>}
    </>;
    case "watch": return <><path d="M-12 15L-7 -4H7L12 15M-9 6H9M-6 -4L9 15M6 -4L-9 15"/><path d="M-11 -3V-13H11V-3ZM-15 -13L0 -23L15 -13Z"/></>;
    case "camp": return <>
      <path d="M0 10L13 -6L25 10ZM-26 12L-7 -13L12 12Z" fill="#f6d284"/>
      <path d="M-7 -13V-24L9 -20L-7 -16Z" fill="#bc4d2a"/>
      <path d="M-15 12L-7 -2L0 12Z" fill="#674326"/>
    </>;
    case "store": return <><path d="M-19 11V-8H19V11ZM-23 -8L0 -20L23 -8Z" fill="#dfaa50"/><path d="M-13 -6v16M-6 -6v16M2 -6v16M10 -6v16M-18 3H18"/></>;
    case "road": return <><path d="M-3 15V-21H3V15Z"/><path d="M-14 -18H14L23 -11L14 -5H-14ZM12 -2H-12L-20 4L-12 10H12Z" fill="#e9b963"/></>;
    case "court": case "palace": return <><path d="M-19 -1H19V12H-19ZM-12 -13H12V-3H-12Z"/><path d="M-24 -1L-13 -8H13L24 -1ZM-17 -13L-5 -21H5L17 -13Z" fill="#973d29"/><path d="M-13 0V12M-6 0V12M6 0V12M13 0V12"/></>;
    case "village": return <><path d="M-4 -6H19V7H-4ZM-20 0H4V12H-20Z"/><path d="M-8 -6L7 -16L23 -6ZM-24 0L-8 -12L9 0Z" fill="#ae7345"/><path d="M-10 6V12H-5V6Z"/></>;
    case "gate": case "fort": return <>
      {type === "fort" && <path d="M-24 12V-4H-19V0H-14V-4H13V0H18V-4H24V12Z" fill="#a99b74"/>}
      <path d="M-14 12V-6H14V12H5V4Q0 -3 -5 4V12ZM-10 -6V-13H10V-6Z"/>
      <path d="M-17 -13Q-9 -13 -6 -21H6Q9 -13 17 -13L13 -11H-13Z" fill="#9d442b"/>
    </>;
  }
}

export function SitePiece({ type }: { type: SiteIcon }) {
  return <svg viewBox="-29 -26 58 46" aria-hidden="true">
    <ellipse cx="1" cy="13" rx="23" ry="5" fill="#173b34" opacity=".34" />
    <g stroke="#1b3933" fill="#fff2be" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><Piece type={type}/></g>
  </svg>;
}
