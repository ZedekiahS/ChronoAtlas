import { useLayoutEffect } from "react";

/** Room for a 13 px name. A middle dot or a space takes less than half a character. */
export function plateWidth(label: string) {
  return 16 + [...label].reduce((sum, letter) => sum + (letter === " " || letter === "·" ? 6 : 13), 0);
}

type Box = { left: number; right: number; top: number; bottom: number };
const meet = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const moved = ({ left, right, top, bottom }: Box, [x, y]: Shift): Box => ({ left: left + x, right: right + x, top: top + y, bottom: bottom + y });
type Shift = [x: number, y: number];

/** How far each plate has to move to stand inside the frame, clear of the plates before it.
 *  Null means that its place is out of view, so the plate goes too. */
export function placePlates(signs: { dot: [x: number, y: number]; plate: Box }[], frame: Box): (Shift | null)[] {
  const gap = 4;
  const into = (from: number, to: number, low: number, high: number) => from < low + gap ? low + gap - from : to > high - gap ? high - gap - to : 0;
  const seen = signs.map(({ dot: [x, y] }) => x >= frame.left && x <= frame.right && y >= frame.top && y <= frame.bottom);
  const inside = (plate: Box): Shift =>
    [into(plate.left, plate.right, frame.left, frame.right), into(plate.top, plate.bottom, frame.top, frame.bottom)];
  // Plates that already stand clear keep their places. Only the ones at the edge or over another look for room.
  const settled: (Box | null)[] = [];
  signs.forEach((sign, i) => settled.push(seen[i] && inside(sign.plate).every(step => step === 0) && !settled.some(other => other && meet(sign.plate, other)) ? sign.plate : null));
  return signs.map((sign, i) => {
    if (!seen[i]) return null;
    if (settled[i]) return [0, 0];
    const [x, y] = inside(sign.plate);
    const { plate, dot } = sign;
    const [width, center, middle] = [plate.right - plate.left, (plate.left + plate.right) / 2, (plate.top + plate.bottom) / 2];
    // First where it was meant to stand, then above, below and beside its dot, then a row further away.
    const choices = [[x, y], ...[-25, 25].map(step => [x, dot[1] + step - middle]),
      ...[-1, 1].map(way => [dot[0] + way * (12 + width / 2) - center, dot[1] - middle]),
      ...[-50, 50].map(step => [x, dot[1] + step - middle])].map(([across, down]): Shift => {
        const [u, v] = inside(moved(plate, [across, down]));
        return [across + u, down + v];
      });
    const open = choices.find(step => !settled.some(other => other && meet(moved(plate, step), other))) ?? choices[0];
    settled[i] = moved(plate, open);
    return open;
  });
}

/** Once the camera rests, no name on a battle map may be cut by the edge. On a phone most views hold a place near it. */
export function usePlatesInView(layer: SVGGElement) {
  useLayoutEffect(() => {
    const svg = layer.ownerSVGElement;
    if (!svg) return;
    let timer = 0;
    function settle() {
      const signs = [...layer.querySelectorAll<SVGGElement>("[data-battle-place]")].flatMap(sign => {
        const plate = sign.querySelector<SVGGElement>(".battle-plate");
        const at = sign.getScreenCTM();
        return plate && at ? [{ sign, plate, at }] : [];
      });
      for (const { plate } of signs) plate.style.transform = "";
      const steps = placePlates(signs.map(({ plate, at }) => ({ dot: [at.e, at.f], plate: plate.getBoundingClientRect() })), svg!.getBoundingClientRect());
      signs.forEach(({ sign, plate }, i) => {
        const step = steps[i];
        sign.style.visibility = step ? "" : "hidden";
        if (step?.some(Boolean)) plate.style.transform = `translate(${step[0]}px, ${step[1]}px)`;
      });
    }
    function wait() {
      clearTimeout(timer);
      timer = window.setTimeout(settle, 120);
    }
    const watch = new MutationObserver(wait);
    watch.observe(svg, { attributes: true, attributeFilter: ["viewBox"] });
    // The signs keep their size on screen through a unit set on the layer. New signs arrive inside it.
    watch.observe(layer, { attributes: true, attributeFilter: ["style"], childList: true });
    const size = new ResizeObserver(wait);
    size.observe(svg);
    wait();
    return () => { clearTimeout(timer); watch.disconnect(); size.disconnect(); };
  });
}
