import { northeastPeoples } from "./northeastPeoples";

/** The names form one key on the combined outline. Their positions aren't historical coordinates. */
export default function NortheastMapLabels({ center, scale, year, selectedId, onSelect }: {
  center: [number, number]; scale: number; year: number; selectedId: string | null; onSelect: (id: string) => void;
}) {
  return <g className="northeast-map-key" role="group" aria-label="扶余、高句丽、挹娄合绘区"
    transform={`translate(${center[0]} ${center[1]}) scale(${scale})`}>
    {northeastPeoples.map((people, index) => {
      const events = people.events.filter(event => event.year === year);
      const description = events.map(event => event.title).join("、");
      return <g key={people.id} className="northeast-map-name" transform={`translate(-13.6 ${(index - 1) * 3.5})`}
        role="button" tabIndex={0} aria-pressed={people.id === selectedId}
        aria-label={`阅读${people.name}` + (description ? ` · ${year} 年：${description}` : "")}
        onClick={event => { event.stopPropagation(); onSelect(people.id); }}
        onKeyDown={event => {
          if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(people.id); }
        }}>
        <title>{description || people.name}</title>
        <rect className="northeast-map-tag" x="0" y="-1.5" width="13.7" height="3.1" rx=".55" />
        <circle cx="1.4" cy="0" r=".72" fill={people.color} />
        <text x="2.8" y=".67">{people.name}</text>
        {events.length > 0 && <text className="northeast-map-activity" x="9.7" y=".56">纪事</text>}
      </g>;
    })}
  </g>;
}
