import { normalizeMapView } from "./navigation.ts";

/** Preview a drag directly on the SVG; publish its final viewport to React and browser history. */
export function attachMapPan(svg: SVGSVGElement, onPanStart: () => void, commit: (view: string) => void) {
  const browser = svg.ownerDocument.defaultView!;
  let stopGesture: (() => void) | null = null;
  let suppressClick = false;

  function start(down: PointerEvent) {
    if (!down.isPrimary || down.button !== 0 || stopGesture) return;
    suppressClick = false;
    const initialView = svg.getAttribute("viewBox")!;
    const [x, y, width, height] = initialView.split(" ").map(Number);
    const rect = svg.getBoundingClientRect();
    const unit = Math.max(width / rect.width, height / rect.height);
    let painted = initialView;
    let next: string | null = null;
    let frame: number | null = null;
    const listeners = new AbortController();
    const options = { signal: listeners.signal };

    function stop() {
      listeners.abort();
      if (frame !== null) browser.cancelAnimationFrame(frame);
      stopGesture = null;
    }
    stopGesture = stop;

    function paint() {
      frame = null;
      // A bookmark or another control can replace the viewport during a gesture.
      if (svg.getAttribute("viewBox") !== painted) { stop(); return; }
      if (next !== null) {
        svg.setAttribute("viewBox", next);
        painted = next;
      }
    }
    function update(event: PointerEvent) {
      const dx = event.clientX - down.clientX, dy = event.clientY - down.clientY;
      if (next === null) {
        if (Math.abs(dx) + Math.abs(dy) < 5) return;
        suppressClick = true;
        onPanStart();
        if (event.type === "pointermove") svg.setPointerCapture(event.pointerId);
      }
      next = normalizeMapView(`${x - dx * unit} ${y - dy * unit} ${width} ${height}`);
    }
    function finish() {
      stop();
      if (next !== null && svg.getAttribute("viewBox") === painted) {
        svg.setAttribute("viewBox", next);
        commit(next);
      }
    }
    // Browsers may release capture before the button comes up. Keep tracking this
    // pointer on the window, including when it moves beyond the map.
    browser.addEventListener("pointermove", event => {
      if (event.pointerId !== down.pointerId) return;
      if (!(event.buttons & 1)) { finish(); return; }
      update(event);
      if (next !== null && frame === null) frame = browser.requestAnimationFrame(paint);
    }, options);
    browser.addEventListener("pointerup", event => {
      if (event.pointerId !== down.pointerId) return;
      update(event);
      finish();
    }, options);
    browser.addEventListener("pointercancel", event => {
      if (event.pointerId === down.pointerId) finish();
    }, options);
    browser.addEventListener("blur", finish, options);
  }

  function click(event: MouseEvent) {
    if (!suppressClick || event.detail === 0) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }
  svg.addEventListener("pointerdown", start);
  svg.addEventListener("click", click, true);
  return () => {
    stopGesture?.();
    svg.removeEventListener("pointerdown", start);
    svg.removeEventListener("click", click, true);
  };
}
