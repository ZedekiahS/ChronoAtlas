import { normalizeMapView, readerLinkForBlock, type ReaderMapLink } from "./navigation.ts";

type RouteStep = { year: number; featureId: string; title: string };
type ReadingRoute = { title: string; steps: RouteStep[] };

const routes: ReadingRoute[] = [
  { title: "北方 · 从下邳到邺城", steps: [
    { year: 199, featureId: "下邳郡", title: "刘备取下邳" },
    { year: 200, featureId: "下邳郡", title: "关羽降于下邳" },
    { year: 200, featureId: "河南尹", title: "官渡相持，乌巢失守" },
    { year: 201, featureId: "汝南郡", title: "曹操南向汝南" },
    { year: 202, featureId: "魏郡", title: "袁绍身后，袁尚继位" },
    { year: 203, featureId: "魏郡", title: "曹操进至邺城，五月还许" },
    { year: 203, featureId: "平原郡", title: "袁谭在平原求援" },
    { year: 204, featureId: "魏郡", title: "八月邺城开门" },
  ] },
  { title: "长江 · 从赤壁到夷陵", steps: [
    { year: 208, featureId: "南郡", title: "赤壁交战，曹仁留守江陵" },
    { year: 209, featureId: "南郡", title: "曹仁撤离，周瑜屯江陵" },
    { year: 219, featureId: "襄阳郡", title: "关羽围樊，曹仁守城" },
    { year: 219, featureId: "南郡", title: "公安、江陵易手" },
    { year: 221, featureId: "建平郡", title: "蜀军进至秭归" },
    { year: 222, featureId: "宜都郡", title: "夷陵两岸与猇亭之战" },
    { year: 222, featureId: "建平郡", title: "刘备退经秭归" },
    { year: 222, featureId: "巴东郡", title: "退至鱼复，白帝议和" },
  ] },
  { title: "蜀汉灭亡 · 从汉中到永安", steps: [
    { year: 263, featureId: "汉中郡", title: "阳安关口失守，汉、乐二城被围" },
    { year: 263, featureId: "梓潼郡", title: "姜维守剑阁，钟会受阻" },
    { year: 263, featureId: "阴平郡", title: "邓艾从阴平绕向江油" },
    { year: 263, featureId: "蜀郡", title: "绵竹战败，刘禅在成都降魏" },
    { year: 263, featureId: "巴东郡", title: "成都已降，罗宪仍守永安" },
  ] },
];

export type PublishedStep = RouteStep & ReaderMapLink;
export type PublishedRoute = { title: string; steps: PublishedStep[] };

export function publishedReadingRoutes(links: readonly ReaderMapLink[] | null): PublishedRoute[] {
  return routes.map(route => ({
    title: route.title,
    steps: route.steps.flatMap(step => {
      const link = readerLinkForBlock(links, step.featureId, step.year);
      return link ? [{ ...step, ...link }] : [];
    }),
  })).filter(route => route.steps.length);
}

export function stepKey(step: Pick<RouteStep, "year" | "featureId">) {
  return `${step.year}/${step.featureId}`;
}

export function focusedReadingView(view: string, [x, y]: [number, number]): string {
  const [, , width, height] = normalizeMapView(view).split(" ").map(Number);
  const scale = Math.min(1, 44 / width);
  const w = width * scale, h = height * scale;
  return normalizeMapView(`${x - w / 2} ${y - h / 2} ${w} ${h}`);
}

/** Keep the existing zoom and pan unless the location is outside the usable view. */
export function revealMapPoint(view: string, [x, y]: [number, number]): string {
  const [left, top, width, height] = view.split(" ").map(Number);
  if (x >= left + width * .08 && x <= left + width * .92 && y >= top + height * .08 && y <= top + height * .92) return view;
  return normalizeMapView(`${x - width / 2} ${y - height / 2} ${width} ${height}`);
}
