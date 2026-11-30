import type { TaskMix } from "@/lib/metrics";

export function LineChart({ values, labels, label }: { values: number[]; labels: string[]; label: string }) {
  const width = 640;
  const height = 220;
  const padX = 12;
  const padY = 16;
  const max = 100;
  const step = values.length > 1 ? (width - padX * 2) / (values.length - 1) : 0;
  const y = (value: number) => padY + (1 - value / max) * (height - padY * 2);
  const points = values.map((value, index) => [padX + step * index, y(value)] as const);
  const line = points.map((point, index) => `${index === 0 ? "M" : "L"}${point[0].toFixed(1)} ${point[1].toFixed(1)}`).join(" ");
  const area = `${line} L${points[points.length - 1]?.[0] ?? padX} ${height - padY} L${padX} ${height - padY} Z`;
  const shown = labels
    .map((text, index) => ({ text, index }))
    .filter((item) => item.index === 0 || item.index === labels.length - 1 || item.index === Math.floor(labels.length / 2));

  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className="h-52 w-full">
      {[0, 50, 100].map((mark) => (
        <line key={mark} x1={padX} x2={width - padX} y1={y(mark)} y2={y(mark)} stroke="#e2e8e4" strokeWidth="1" />
      ))}
      <path d={area} fill="#0e7c6b" fillOpacity="0.12" />
      <path d={line} fill="none" stroke="#0e7c6b" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {shown.map((item) => (
        <text key={item.text} x={points[item.index]?.[0] ?? 0} y={height - 2} textAnchor={item.index === 0 ? "start" : item.index === labels.length - 1 ? "end" : "middle"} fontSize="12" fill="#5c6b7a">
          {item.text}
        </text>
      ))}
    </svg>
  );
}

const MIX = [
  { key: "done", label: "Done", color: "#0e7c6b" },
  { key: "inProgress", label: "In progress", color: "#8aa39b" },
  { key: "blocked", label: "Blocked", color: "#a33b34" },
  { key: "todo", label: "To do", color: "#d5e0db" },
] as const;

export function Donut({ mix, label }: { mix: TaskMix; label: string }) {
  const total = mix.done + mix.inProgress + mix.blocked + mix.todo;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const slices = MIX.reduce<Array<(typeof MIX)[number] & { value: number; length: number; offset: number }>>(
    (items, slice) => {
      const used = items.reduce((sum, item) => sum + item.length, 0);
      const value = mix[slice.key];
      const length = total === 0 ? 0 : (value / total) * circumference;
      return [...items, { ...slice, value, length, offset: used }];
    },
    [],
  );

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <svg viewBox="0 0 140 140" role="img" aria-label={label} className="size-36">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="#e6f3ef" strokeWidth="14" />
        {slices.map((slice) =>
          slice.length > 0 ? (
            <circle
              key={slice.key}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={slice.color}
              strokeWidth="14"
              strokeDasharray={`${slice.length} ${circumference - slice.length}`}
              strokeDashoffset={-slice.offset}
              transform="rotate(-90 70 70)"
            />
          ) : null,
        )}
        <text x="70" y="66" textAnchor="middle" fontSize="22" fill="#142033" fontFamily="Georgia, serif">
          {total}
        </text>
        <text x="70" y="84" textAnchor="middle" fontSize="11" fill="#5c6b7a">
          tasks
        </text>
      </svg>
      <ul className="grid w-full gap-2 text-sm">
        {slices.map((slice) => (
          <li key={slice.key} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <span className="size-2.5 rounded-full" style={{ background: slice.color }} aria-hidden />
              {slice.label}
            </span>
            <span className="tabular-nums text-muted">{slice.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SourceBars({
  items,
}: {
  items: { label: string; count: number }[];
}) {
  const max = Math.max(1, ...items.map((item) => item.count));
  return (
    <ul className="grid gap-3">
      {items.map((item) => (
        <li key={item.label}>
          <div className="mb-1 flex items-baseline justify-between text-sm">
            <span>{item.label}</span>
            <span className="text-muted">{item.count === 0 ? "None yet" : `${item.count} ${item.count === 1 ? "project" : "projects"}`}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-mist">
            <div className="h-full origin-left bg-teal" style={{ width: "100%", transform: `scaleX(${item.count / max})` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
