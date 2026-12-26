/** Diagram coordinates in percent. Paths use zero-based point indices. */
export type SiteIcon = "fort"|"camp"|"gate"|"ridge"|"boats"|"store"|"bridge"|"ford"|"road"|"watch"|"palace"|"village"|"court";
export type TablePoint = [name:string, symbol:SiteIcon, x:number, y:number, why:string];
export type TablePlan = {
  name:string;
  path:number[];
  intent:string;
  supply:string;
  risk:string;
  at:number;
  supplyPath:number[];
};
export type Table = {
  title:string;
  terrain:"river"|"fleet"|"flood"|"hills"|"pass"|"plain"|"city"|"grove"|"woodedBank"|"camp";
  points:TablePoint[];
  mist:string;
  plans:[TablePlan, TablePlan, ...TablePlan[]];
};
export type TableAct = Table | Record<string,Table>;

/** Never fall back to a different commander's view. */
export function tableFor(act: TableAct, side: string): Table | undefined {
  return Array.isArray(act.points) ? act as Table : (act as Record<string, Table>)[side];
}
