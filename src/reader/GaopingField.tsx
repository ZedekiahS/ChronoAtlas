import type { ReactNode } from "react";
import PassageTable from "./PassageTable";
import type { Table } from "./sandTable";
import type { PassageView } from "./passageTypes";
import { cityFrame, riverFrame, gaoping, gaopingMove, guard, escort, envoy } from "./gaopingTerrain";
import ground from "../assets/luoyang/ground.webp";
import closed from "../assets/luoyang/closed.webp";
import barracks from "../assets/luoyang/camp-xi.webp";
import bridge from "../assets/luoyang/bridge.webp";
import camp from "../assets/luoyang/camp.webp";

type Track = { d: string; at: number };
function OnRoad({d, at, arrow, children}: Track & {arrow?: boolean; children: ReactNode}) {
  return <g className={arrow ? "dj-arrow" : "dj-march"} style={{offsetPath: 'path("' + d + '")', offsetDistance: at + "%"}}>{children}</g>;
}

function Road({d, color, dash, scale, limit}: {
  d: string; color: string; dash?: boolean; scale: number; limit: number;
}) {
  return <g fill="none" strokeLinejoin="round" strokeLinecap="round">
    <path d={d} stroke="#382410" opacity=".45" strokeWidth={7 * scale}/>
    <path d={d} stroke="#fff3d2" strokeWidth={5.8 * scale}/>
    <path d={d} stroke={color} strokeWidth={3.6 * scale} strokeDasharray={dash ? "6 6" : undefined}/>
    {limit < 100 && <path d={d} pathLength="100" stroke="#e7ddc5" strokeWidth={6 * scale} strokeDasharray={"0 " + limit + " 100 0"}/>}
    {(dash ? [62] : [31, 78]).filter(n => n < limit).map(n => <OnRoad key={n} d={d} at={n} arrow>
      <path transform={"scale(" + scale + ")"} d="M-6 -6L9 0L-6 6L-3 0Z" fill={color} stroke="#fff3d2" strokeWidth="1.5"/>
    </OnRoad>)}
  </g>;
}

function Rider({color}: {color: string}) {
  return <g stroke="#311f19" strokeWidth="1.2" strokeLinejoin="round">
    <ellipse rx="10" ry="2.6" fill="#523829" opacity=".55"/>
    <path d="M-6 0L-4 -8H3L6 0" fill="none" strokeWidth="3"/>
    <path d="M-6 -13Q0 -18 6 -13L8 -3H-8Z" fill={color}/>
    <path d="M-6 -9H6" stroke="#ffca70" strokeWidth="2"/>
    <circle cy="-18" r="4.3" fill="#ffdc9e"/>
    <path d="M-6 -18L-3 -23H3L6 -18Z" fill="#473e30"/>
    <path d="M-11 -1V-29" strokeWidth="1.7"/>
    <path d="M-11 -29Q-4 -32 5 -27L-2 -25L4 -22L-11 -23Z" fill={color} stroke="#fff3ca"/>
  </g>;
}

function Cart({royal}: {royal?: boolean}) {
  return <g stroke="#351e13" strokeWidth="1.6" strokeLinejoin="round">
    <ellipse rx="15" ry="3" fill="#523829" opacity=".55"/>
    <path d="M-11 -4V-16H11V-4Z" fill={royal ? "#ac3922" : "#8b673a"}/>
    <path d="M-11 -8H11M-6 -4V-16M6 -4V-16" stroke="#ffd87a"/>
    {royal
      ? <path d="M-15 -15Q-10 -18 -3 -23L0 -27L3 -23Q10 -18 15 -15Z" fill="#ffcf65"/>
      : <path d="M-12 -12Q-13 -21 -1 -21H7L12 -12Z" fill="#b9debc"/>}
    {[-7,7].map(x => <circle key={x} cx={x} cy="-3" r="3.7" fill="#d1aa65" strokeWidth="2.2"/>)}
  </g>;
}

function City({open}: {open: boolean}) {
  return <>
    <image href={barracks} x="480" y="212" width="60" height="52"/>
    <image href={closed} x="455" y="330" width="236" height="40"/>
    <g stroke="#392519" strokeWidth="1">
      <path d="M560 284H590V293H560Z" fill="#ffe7ae"/>
      <path d="M571 293V285H579V293" fill="#693421"/>
      <path d="M555 284Q563 283 565 276H585Q587 283 595 284Z" fill="#3a5046"/>
      <path d="M555 285H595" stroke="#ffcc73"/>
      {open && <path d="M600 362V353Q605 348 610 353V362L605 356Z" fill="#302618"/>}
    </g>
    {[-1, 1].map(side => <g key={side} transform={"translate(" + (605 + 15 * side) + " 361) scale(.56)"}>
      <Rider color={guard}/>
    </g>)}
  </>;
}

function River({yi}: {yi: boolean}) {
  return <>
    <image href={bridge} x="480" y="374" width="124" height="58"/>
    <image href={camp} x="536" y="596" width="150" height="92"/>
    <g textAnchor="middle" fontSize="20" fontWeight="bold" fill="#0a3b41" stroke="#c5e5de" strokeWidth="3.5" paintOrder="stroke">
      <text x="391" y="447">洛 水</text><text transform="translate(478 623) rotate(-22)">伊 水</text>
    </g>
    {yi && <g transform="translate(590 394)"><Rider color={guard}/></g>}
    <g fill="#193e5d" stroke="#d9b16a" strokeWidth="1.3">
      {[512,567].map(x => <path key={x} transform={"translate(" + x + " 414)"} d="M-9 0V-11L0 -17L9 -11V0Z"/>)}
    </g>
  </>;
}

function Checkpoint({at, gap, scale, upright}: {at: number[]; gap: boolean; scale: number; upright: boolean}) {
  return <g transform={"translate(" + at.join(" ") + ") scale(" + scale + ") rotate(" + (upright ? 90 : 0) + ")"}>
    <path d={gap ? "M-18 0H-5M5 0H18" : "M-14 0H14"} stroke="#fff4ce" strokeWidth="8"/>
    <path d={gap ? "M-18 0H-5M5 0H18" : "M-14 0H14"} stroke="#82331c" strokeWidth="5"/>
    {[-1, 1].map(side => <path key={side} transform={"translate(" + side * (gap ? 15 : 11) + " 0)"}
      d="M-3 -6L3 6M3 -6L-3 6" stroke="#482618" strokeWidth="2.6"/>)}
  </g>;
}

export function GaopingField(v: PassageView) {
  const fan = v.seat === "fan", yi = v.seat === "yi", cart = v.seat === "shuang";
  const [x, y, width] = fan ? cityFrame : riverFrame;
  const {main, aid, barrier, doubt} = gaopingMove(v);
  const supply = v.layer === "supply", risk = v.layer === "risk";
  const c = yi ? guard : envoy, scale = fan ? .92 : 1.55;
  const hold = barrier && (fan || (cart && v.plan === 1));
  const wagon = yi && v.plan === 0;
  return <svg className="dj-art" viewBox="0 0 1200 800" role="img" aria-label={"情境推想 · " + gaoping[v.seat].brief(v)}>
    <g transform={"scale(" + 1200 / width + ") translate(" + -x + " " + -y + ")"}>
      <image href={ground} width="1200" height="768"/>
      {fan ? <City open={v.phase === 3 && v.plan === 1 && !hold}/> : <River yi={yi}/>}
      {risk && <g transform={"translate(" + doubt.join(" ") + ") scale(" + scale + ")"}>
        <circle r="25" fill="#63221e" fillOpacity=".22" stroke="#863019" strokeDasharray="4 3" strokeWidth="1.6"/>
        <circle cx="-19" cy="-17" r="10" fill="#7d2818" stroke="#fff4ce" strokeWidth="1.5"/>
        <text x="-19" y="-12" fontSize="16" fill="#fff4ce" fontWeight="bold" textAnchor="middle">?</text>
      </g>}
      <g opacity={supply ? .35 : 1}>
        <Road d={main.d} color={c} scale={scale} limit={hold ? main.at : 100}/>
      </g>
      {supply && <Road d={aid.d} color={escort} dash scale={scale} limit={barrier && (fan || cart || wagon) ? aid.at : 100}/>}
      {barrier && <Checkpoint at={barrier} scale={scale} gap={yi} upright={!yi && !v.plan}/>}
      {cart && [15, 8].map(lag => <OnRoad key={lag} d={main.d} at={Math.max(0, main.at - lag)}>
        <g opacity={main.at > lag ? .95 : 0} transform="scale(.85)"><Rider color={c}/></g>
      </OnRoad>)}
      <OnRoad {...main}>
        <g transform={"scale(" + scale + ")"} opacity={supply ? .48 : 1}>
          {cart ? <Cart royal/> : <Rider color={c}/>}
        </g>
      </OnRoad>
      {(supply || (wagon && v.phase > 0)) && <OnRoad {...aid}>
        <g transform={"scale(" + scale * .78 + ")"}>
          {wagon ? <Cart/> : <Rider color={escort}/>}
        </g>
      </OnRoad>}
    </g>
  </svg>;
}

export default function GaopingTable({seat, table}: {seat: string; table: Table}) {
  return <PassageTable key={seat} seat={seat} table={table} scenario={gaoping[seat]} Field={GaopingField}/>;
}
