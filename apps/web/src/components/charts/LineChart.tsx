export interface LineSeries {
  label: string;
  color: string;
  points: number[];
}

interface Props {
  labels: string[];
  series: LineSeries[];
  height?: number;
}

/** Lightweight multi-series line chart (SVG, no dependencies). */
export function LineChart({ labels, series, height = 200 }: Props) {
  const W = 100;
  const H = height;
  const pad = 6;
  const plotW = W - pad * 2;
  const plotH = H - 28;

  const max = Math.max(1, ...series.flatMap((s) => s.points));
  const stepX = labels.length > 1 ? plotW / (labels.length - 1) : plotW;

  const toPath = (points: number[]) =>
    points
      .map((p, i) => {
        const x = pad + i * stepX;
        const y = pad + (plotH - (p / max) * plotH);
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(' ');

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-48 w-full" role="img" aria-label="Submissions trend line chart">
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} x1={pad} x2={W - pad} y1={pad + plotH - plotH * f} y2={pad + plotH - plotH * f} stroke="#EFE7DC" strokeWidth="0.3" />
        ))}
        {series.map((s) => (
          <g key={s.label}>
            <path d={toPath(s.points)} fill="none" stroke={s.color} strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round" />
            {s.points.map((p, i) => {
              const x = pad + i * stepX;
              const y = pad + (plotH - (p / max) * plotH);
              return <circle key={i} cx={x} cy={y} r="0.9" fill={s.color} />;
            })}
          </g>
        ))}
      </svg>
      <div className="mt-1 flex justify-between px-1 text-[10px] text-ink-muted">
        {labels.map((l) => (
          <span key={l} className="flex-1 text-center">{l}</span>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-center gap-4 text-xs text-ink-muted">
        {series.map((s) => (
          <span key={s.label} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}
