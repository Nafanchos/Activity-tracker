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
            cursor={{ fill: "rgba(119,0,255,0.12)" }}
            content={({ active, payload }) => {
              if (!active || !payload?.[0]) return null;
              const item = payload[0].payload as ActivityItem;
              if (tooltipRenderer) return <>{tooltipRenderer(item)}</>;
              const types: { name: string; count: number }[] = item.meta?.types || [];
              return (
                <div className="bg-[#13151E]/95 border border-[#7700FF]/60 rounded-xl p-3 text-xs text-[#F2F4F8] shadow-[0_8px_24px_rgba(0,0,0,0.65)] max-w-xs">
                  <div className="font-bold text-[#C4B5FD] mb-1.5">{item.label}</div>
                  {types.length > 0 ? (
                    <div className="space-y-1">
                      {types.map((t) => (
                        <div key={t.name} className="flex justify-between items-start gap-3">
                          <span className="text-[#E2E8F0] break-words">{t.name}</span>
                          <span className="font-bold text-emerald-300 shrink-0">{t.count}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div>Задач: <strong className="text-white">{item.value}</strong></div>
                  )}
                </div>
              );
            }}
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
      if (!["key", "label", "year", "week", "_userTypes", "_deptTypes"].includes(k)) {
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
      meta: { breakdown, types: Object.entries(d._deptTypes || {}).map(([name, count]) => ({ name, count: count as number })).sort((a, b) => b.count - a.count) },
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
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (total === 0) return <p className="text-[#6F7891] text-sm text-center py-6">Нет данных</p>;

  const renderInnerPercent = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    const pct = Math.round((percent || 0) * 100);
    if (pct < 4) return null;
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text
        x={x}
        y={y + 4}
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize={12}
        fontWeight={700}
        style={{ textShadow: "0 0 8px rgba(0,0,0,0.95)" }}
      >
        {pct}%
      </text>
    );
  };

  const renderCallout = ({ cx, cy, midAngle, outerRadius, percent, name }: any) => {
    const pct = Math.round((percent || 0) * 100);
    if (pct < 2) return null;
    const RADIAN = Math.PI / 180;
    const sin = Math.sin(-midAngle * RADIAN);
    const cos = Math.cos(-midAngle * RADIAN);
    const sx = cx + (outerRadius + 2) * cos;
    const sy = cy + (outerRadius + 2) * sin;
    const mx = cx + (outerRadius + 15) * cos;
    const my = cy + (outerRadius + 15) * sin;
    const ex = mx + (cos >= 0 ? 14 : -14);
    const ey = my;
    const textAnchor = cos >= 0 ? "start" : "end";
    const shortName = String(name || "").split(" ")[0];

    return (
      <g>
        <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke="rgba(255,255,255,0.65)" strokeWidth={1} fill="none" />
        <circle cx={sx} cy={sy} r={2} fill="#FFFFFF" />
        <text
          x={ex + (cos >= 0 ? 4 : -4)}
          y={ey + 3.5}
          textAnchor={textAnchor}
          fill="#E2E8F0"
          fontSize={11}
          fontWeight={500}
        >
          {shortName}
        </text>
      </g>
    );
  };

  return (
    <div className="w-full h-[250px] bg-transparent">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <defs>
            <filter id="whiteSectorGlow" x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#FFFFFF" floodOpacity="0.65" />
            </filter>
          </defs>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={36}
            outerRadius={78}
            paddingAngle={5}
            cornerRadius={3}
            labelLine={false}
            label={renderInnerPercent}
            stroke="#FFFFFF"
            strokeWidth={1.75}
            style={{ filter: "url(#whiteSectorGlow)" }}
          >
            {data.map((_, idx) => (
              <Cell
                key={idx}
                fill={idx % 2 === 0 ? "rgba(255, 255, 255, 0.06)" : "rgba(154, 64, 255, 0.09)"}
              />
            ))}
          </Pie>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={40}
            outerRadius={74}
            paddingAngle={5}
            cornerRadius={2}
            fill="none"
            stroke="rgba(255,255,255,0.7)"
            strokeWidth={1}
            labelLine={false}
            label={renderCallout}
            isAnimationActive={false}
          />
          <Tooltip
            formatter={(value: any, name: any) => {
              const num = Number(value) || 0;
              const pct = total > 0 ? Math.round((num / total) * 100) : 0;
              return [`${pct}%`, name];
            }}
            contentStyle={{
              backgroundColor: "rgba(19, 21, 30, 0.95)",
              borderColor: "rgba(255, 255, 255, 0.5)",
              borderRadius: "12px",
              color: "#F2F4F8",
              boxShadow: "0 0 18px rgba(255,255,255,0.18)",
            }}
            itemStyle={{ color: "#FFFFFF", fontWeight: 600 }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
