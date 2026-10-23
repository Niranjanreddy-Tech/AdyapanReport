export interface BarDatum {
  label: string;
  value: number;
  /** optional second value drawn as a lighter bar behind (e.g. target) */
  secondary?: number;
}

interface Props {
  data: BarDatum[];
  height?: number;
  valuePrefix?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
}

/** Lightweight responsive bar chart (SVG, no dependencies). */
export function BarChart({
  data,
  height = 220,
  valuePrefix = '',
  primaryLabel = 'Value',
  secondaryLabel,
}: Props) {
  if (data.length === 0) {
    return <p className="py-8 text-center text-sm text-ink-muted">No data to chart yet.</p>;
  }

  const max = Math.max(1, ...data.flatMap((d) => [d.value, d.secondary ?? 0]));
  const barAreaHeight = height - 48; // leave room for labels
  const colWidth = 100 / data.length;

  return (
    <div className="w-full overflow-x-auto">
      <div style={{ minWidth: Math.max(data.length * 56, 320) }}>
        <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="h-56 w-full" role="img" aria-label="Team performance bar chart">
          {/* gridlines */}
          {[0.25, 0.5, 0.75, 1].map((f) => (
            <line
              key={f}
              x1="0"
              x2="100"
              y1={barAreaHeight - barAreaHeight * f + 8}
              y2={barAreaHeight - barAreaHeight * f + 8}
              stroke="#EFE7DC"
              strokeWidth="0.3"
            />
          ))}
          {data.map((d, i) => {
            const x = i * colWidth;
            const h = (d.value / max) * barAreaHeight;
            const secH = d.secondary !== undefined ? (d.secondary / max) * barAreaHeight : 0;
            const barW = colWidth * 0.5;
            const secW = colWidth * 0.26;
            return (
              <g key={d.label}>
                {d.secondary !== undefined && (
                  <rect
                    x={x + colWidth * 0.5 - secW / 2 + barW * 0.6}
                    y={barAreaHeight - secH + 8}
                    width={secW}
                    height={Math.max(secH, 0.4)}
                    fill="#FFC89E"
                    rx="0.6"
                  />
                )}
                <rect
                  x={x + colWidth / 2 - barW / 2}
                  y={barAreaHeight - h + 8}
                  width={barW}
                  height={Math.max(h, 0.4)}
                  fill="#FF7417"
                  rx="0.6"
                />
              </g>
            );
          })}
        </svg>
        <div className="mt-1 flex" style={{ minWidth: Math.max(data.length * 56, 320) }}>
          {data.map((d) => (
            <div key={d.label} className="flex-1 text-center">
              <div className="truncate px-0.5 text-[10px] font-semibold text-ink" title={`${valuePrefix}${d.value}`}>
                {valuePrefix}
                {d.value.toLocaleString('en-IN')}
              </div>
              <div className="truncate px-0.5 text-[10px] text-ink-muted" title={d.label}>
                {d.label}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center justify-center gap-4 text-xs text-ink-muted">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-brand-500" />{primaryLabel}</span>
          {secondaryLabel && <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-brand-200" />{secondaryLabel}</span>}
        </div>
      </div>
    </div>
  );
}
