"use client";

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, Line, ComposedChart
} from "recharts";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];

export function StatusChart({ data }: { data: any[] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Bar dataKey="value" name="Документов" radius={[4, 4, 0, 0]}>
            {data.map((entry, index) => {
              const color = entry.name === "Сделано" ? "#10b981" : entry.name === "В работе" ? "#f59e0b" : "#ef4444";
              return <Cell key={`cell-${index}`} fill={color} />;
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DocTypeChart({ data, isYearly = false }: { data: any[], isYearly?: boolean }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={isYearly}
            label={(props: any) => {
              const name = props.name || "";
              const percent = props.percent || 0;
              const value = props.value || 0;
              return isYearly ? `${name} (${(percent * 100).toFixed(0)}%)` : `${name}: ${value}`;
            }}
            outerRadius={70}
            fill="#8884d8"
            dataKey="value"
          >
            {data.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
          </Pie>
          <Tooltip />
          {isYearly && <Legend verticalAlign="bottom" height={36} />}
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ProjectChart({ data }: { data: any[] }) {
  return (
    <div style={{ height: Math.max(300, data.length * 45), width: "100%" }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" />
          <YAxis dataKey="name" type="category" width={150} tick={{ fontSize: 12 }} />
          <Tooltip />
          <Bar dataKey="value" name="Документов" fill="#3b82f6" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function EmployeeChart({ data }: { data: any[] }) {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
          <YAxis />
          <Tooltip />
          <Legend />
          <Bar dataKey="done" name="Сделано" stackId="a" fill="#10b981" />
          <Bar dataKey="inProgress" name="В работе" stackId="a" fill="#f59e0b" />
          <Bar dataKey="stopped" name="Стоп" stackId="a" fill="#ef4444" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ===== Универсальный график активности: столбики + опциональная линия средней =====
type ActivityItem = {
  label: string;
  value: number;
  average?: number;
  key?: string;
  meta?: any;
};

export function ActivityBarChart({
  data,
  selectedKey,
  onSelect,
  showAverage,
  tooltipRenderer,
}: {
  data: ActivityItem[];
  selectedKey?: string | null;
  onSelect?: (key: string) => void;
  showAverage?: boolean;
  tooltipRenderer?: (payload: ActivityItem) => React.ReactNode;
}) {
  return (
    <div className="h-72 lg:h-80 xl:h-96 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 5, right: 10, left: -15, bottom: 0 }}
          onClick={(e: any) => {
            if (onSelect && e?.activePayload?.[0]?.payload?.key) {
              onSelect(e.activePayload[0].payload.key);
            }
          }}
        >
          <defs>
            <linearGradient id="actBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#ffffff" />
            </linearGradient>
            <linearGradient id="actBarGradSel" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#67e8f9" />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.15)" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: "#dbeafe" }}
            stroke="rgba(255,255,255,0.3)"
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fontSize: 10, fill: "#dbeafe" }}
            stroke="rgba(255,255,255,0.3)"
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(34,211,238,0.1)" }}
            content={
              tooltipRenderer
                ? ({ active, payload }) => {
                    if (!active || !payload?.[0]) return null;
                    return <>{tooltipRenderer(payload[0].payload as ActivityItem)}</>;
                  }
                : undefined
            }
            contentStyle={
              !tooltipRenderer
                ? {
                    backgroundColor: "rgba(15,23,42,0.95)",
                    border: "1px solid rgba(96,165,250,0.5)",
                    borderRadius: 8,
                    fontSize: 12,
                    color: "#fff",
                  }
                : undefined
            }
            labelStyle={!tooltipRenderer ? { color: "#93c5fd", fontWeight: 600 } : undefined}
          />
          <Bar
            dataKey="value"
            radius={[3, 3, 0, 0]}
            maxBarSize={32}
            cursor={onSelect ? "pointer" : "default"}
            className="activity-bar"
          >
            {data.map((entry, i) => (
              <Cell
                key={i}
                fill={entry.key && entry.key === selectedKey ? "url(#actBarGradSel)" : "url(#actBarGrad)"}
              />
            ))}
          </Bar>
          {showAverage && (
            <Line
              type="monotone"
              dataKey="average"
              stroke="#fbbf24"
              strokeWidth={2}
              strokeDasharray="6 4"
              dot={false}
              name="Средняя по отделу"
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

// Оставляем старый WeeklyActivityChart как обёртку над ActivityBarChart
export function WeeklyActivityChart({
  data,
  employees,
}: {
  data: any[];
  employees: { id: string; name: string }[];
}) {
  const chartData: ActivityItem[] = data.map((d) => {
    let total = 0;
    const breakdown: { name: string; count: number }[] = [];
    for (const k of Object.keys(d)) {
      if (!["key", "label", "year", "week"].includes(k)) {
        const c = (d[k] as number) || 0;
        total += c;
        const empName = employees.find((e) => e.id === k)?.name;
        if (empName && c > 0) breakdown.push({ name: empName, count: c });
      }
    }
    breakdown.sort((a, b) => b.count - a.count);
    return {
      label: d.label,
      value: total,
      key: d.key,
      meta: { breakdown },
    };
  });

  return (
    <ActivityBarChart
      data={chartData}
      tooltipRenderer={(p) => (
        <div className="bg-slate-900/95 border border-cyan-400/50 rounded-lg p-2.5 text-xs text-white shadow-xl">
          <div className="font-bold text-cyan-300 mb-1.5">Неделя {p.label}</div>
          <div className="mb-1.5">
            Всего: <strong className="text-cyan-300">{p.value}</strong>
          </div>
          {p.meta?.breakdown?.length > 0 && (
            <div className="space-y-0.5 border-t border-cyan-400/20 pt-1.5">
              {p.meta.breakdown.map((b: any) => (
                <div key={b.name} className="flex justify-between gap-3">
                  <span className="text-blue-100">{b.name}</span>
                  <span className="font-medium text-cyan-200">{b.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    />
  );
}

// ===== Утилизация: SVG-бублик с % и выравниванием влево =====
export function UtilizationChart({ data }: { data: { name: string; value: number }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) return null;

  const width = 500;
  const height = 380;
  const cx = width / 2;
  const cy = height / 2;
  const innerRadius = 60;
  const maxValue = Math.max(...data.map(d => d.value));

  function getColor(value: number) {
    const t = 0.25 + 0.75 * (value / maxValue);
    const r = Math.round(191 + (30 - 191) * t);
    const g = Math.round(219 + (64 - 219) * t);
    const b = Math.round(254 + (175 - 254) * t);
    return `rgb(${r},${g},${b})`;
  }

  type Seg = {
    path: string;
    color: string;
    value: number;
    percent: string;
    valueX: number;
    valueY: number;
    lineStartX: number;
    lineStartY: number;
    lineEndX: number;
    lineEndY: number;
    labelX: number;
    labelY: number;
    labelAnchor: "start" | "end";
    sign: 1 | -1;
    name: string;
    words: string[];
  };

  let startAngle = -Math.PI / 2;
  const segs: Seg[] = [];

  for (const d of data) {
    const angle = (d.value / total) * Math.PI * 2;
    const endAngle = startAngle + angle;
    const thickness = 22 + (d.value / maxValue) * 55;
    const outerRadius = innerRadius + thickness;

    const x1 = cx + innerRadius * Math.cos(startAngle);
    const y1 = cy + innerRadius * Math.sin(startAngle);
    const x2 = cx + innerRadius * Math.cos(endAngle);
    const y2 = cy + innerRadius * Math.sin(endAngle);
    const x3 = cx + outerRadius * Math.cos(endAngle);
    const y3 = cy + outerRadius * Math.sin(endAngle);
    const x4 = cx + outerRadius * Math.cos(startAngle);
    const y4 = cy + outerRadius * Math.sin(startAngle);
    const largeArc = angle > Math.PI ? 1 : 0;
    const path = `M ${x1} ${y1} A ${innerRadius} ${innerRadius} 0 ${largeArc} 1 ${x2} ${y2} L ${x3} ${y3} A ${outerRadius} ${outerRadius} 0 ${largeArc} 0 ${x4} ${y4} Z`;

    const midAngle = startAngle + angle / 2;
    const midCos = Math.cos(midAngle);
    const midSin = Math.sin(midAngle);
    const sign: 1 | -1 = midCos >= 0 ? 1 : -1;

    const valueR = (innerRadius + outerRadius) / 2;
    const valueX = cx + valueR * midCos;
    const valueY = cy + valueR * midSin;

    const lineStartX = cx + (outerRadius + 8) * midCos;
    const lineStartY = cy + (outerRadius + 8) * midSin;
    const lineEndX = cx + sign * (cx - 110);
    const lineEndY = lineStartY;

    segs.push({
      path,
      color: getColor(d.value),
      value: d.value,
      percent: ((d.value / total) * 100).toFixed(0),
      valueX,
      valueY,
      lineStartX,
      lineStartY,
      lineEndX,
      lineEndY,
      labelX: lineEndX + sign * 8,
      labelY: lineEndY,
      labelAnchor: sign > 0 ? "start" : "end",
      sign,
      name: d.name,
      words: d.name.split(" "),
    });

    startAngle = endAngle;
  }

  const minGap = 44;
  const adjust = (arr: Seg[]) => {
    arr.sort((a, b) => a.labelY - b.labelY);
    for (let i = 1; i < arr.length; i++) {
      if (arr[i].labelY - arr[i - 1].labelY < minGap) {
        arr[i].labelY = arr[i - 1].labelY + minGap;
        arr[i].lineEndY = arr[i].labelY;
      }
    }
  };
  adjust(segs.filter(s => s.sign > 0));
  adjust(segs.filter(s => s.sign < 0));

  return (
    <div className="flex justify-start py-2 pl-2">
      <svg
        viewBox={`-100 -30 ${width + 200} ${height + 60}`}
        className="w-full max-w-[560px] h-auto"
        style={{ overflow: "visible" }}
      >
        {segs.map((s, i) => {
          const lineCount = s.words.length;
          const lineHeight = 16;
          const totalLabelH = lineCount * lineHeight;
          const startY = s.labelY - totalLabelH / 2 + lineHeight / 2;

          return (
            <g key={i}>
              <path d={s.path} fill={s.color} stroke="#e0f2fe" strokeWidth={1.5} />
              <text
                x={s.valueX}
                y={s.valueY - 6}
                fill="#ffffff"
                fontSize={20}
                fontWeight={700}
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {s.value}
              </text>
              <text
                x={s.valueX}
                y={s.valueY + 12}
                fill="#ffffff"
                fontSize={11}
                fontWeight={500}
                textAnchor="middle"
                dominantBaseline="middle"
                opacity={0.85}
              >
                {s.percent}%
              </text>
              <polyline
                points={`${s.lineStartX},${s.lineStartY} ${s.lineEndX},${s.lineEndY}`}
                fill="none"
                stroke="#93c5fd"
                strokeWidth={1.2}
              />
              <circle cx={s.lineStartX} cy={s.lineStartY} r={2.5} fill="#93c5fd" />
              <text
                x={s.labelX}
                y={startY}
                fill="#ffffff"
                fontSize={14}
                fontWeight={600}
                textAnchor={s.labelAnchor}
              >
                {s.words.map((w, wi) => (
                  <tspan key={wi} x={s.labelX} dy={wi === 0 ? 0 : lineHeight}>
                    {w}
                  </tspan>
                ))}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}