interface BarChartProps {
  data: Array<{ label: string; value: number }>;
  color?: string;
}

export function SimpleBarChart({ data, color = '#2563eb' }: BarChartProps) {
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="flex h-56 items-end gap-3 pt-4">
      {data.map((item) => (
        <div key={item.label} className="flex flex-1 flex-col items-center gap-2">
          <span className="text-xs font-medium text-slate-600">{item.value}</span>
          <div
            className="w-full rounded-t-md transition-all"
            style={{
              height: `${(item.value / max) * 100}%`,
              minHeight: item.value > 0 ? '8px' : '0',
              backgroundColor: color,
            }}
          />
          <span className="text-center text-xs text-slate-500">{item.label}</span>
        </div>
      ))}
    </div>
  );
}

interface LineChartProps {
  data: Array<{ label: string; value: number }>;
  color?: string;
}

export function SimpleLineChart({ data, color = '#2563eb' }: LineChartProps) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const width = 100;
  const height = 100;
  const padding = 4;

  const points = data.map((item, index) => {
    const x =
      padding +
      (index / Math.max(data.length - 1, 1)) * (width - padding * 2);
    const y = height - padding - (item.value / max) * (height - padding * 2);
    return `${x},${y}`;
  });

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-56 w-full">
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="2"
          points={points.join(' ')}
        />
        {data.map((item, index) => {
          const x =
            padding +
            (index / Math.max(data.length - 1, 1)) * (width - padding * 2);
          const y = height - padding - (item.value / max) * (height - padding * 2);
          return (
            <circle key={item.label} cx={x} cy={y} r="2.5" fill={color} />
          );
        })}
      </svg>
      <div className="mt-2 flex justify-between text-xs text-slate-500">
        {data.map((item) => (
          <span key={item.label}>{item.label}</span>
        ))}
      </div>
    </div>
  );
}
