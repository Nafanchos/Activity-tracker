"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";

const StatusChart = dynamic(() => import("@/app/components/Charts").then(m => m.StatusChart), { ssr: false });
const DocTypeChart = dynamic(() => import("@/app/components/Charts").then(m => m.DocTypeChart), { ssr: false });
const ProjectChart = dynamic(() => import("@/app/components/Charts").then(m => m.ProjectChart), { ssr: false });
const WeeklyActivityChart = dynamic(() => import("@/app/components/Charts").then(m => m.WeeklyActivityChart), { ssr: false });
const UtilizationChart = dynamic(() => import("@/app/components/Charts").then(m => m.UtilizationChart), { ssr: false });
const ActivityBarChart = dynamic(() => import("@/app/components/Charts").then(m => m.ActivityBarChart), { ssr: false });

type ListItem = { name: string; count: number };
type ChartItem = { name: string; value: number };
type NonProjectTask = { name: string; note: string; count: number };
type TaskWithProjects = { name: string; count: number; projects: ListItem[] };
type ProjectWithTasks = { name: string; tasks: ListItem[] };

type Employee = {
  id: string;
  name: string;
  totalProjects: number;
  totalTasks: number;
  totalDocs: number;
  totalSets: number;
  totalNonProjectTasks: number;
  topProjects: ListItem[];
  topTasks: ListItem[];
  allProjects: ProjectWithTasks[];
  allTasks: TaskWithProjects[];
  nonProjectTasks: NonProjectTask[];
  statusStats: { DONE: number; IN_PROGRESS: number; STOPPED: number };
  docTypeStats: ChartItem[];
  projectStats: ChartItem[];
  utilization: ChartItem[];
};

type WeeklyActivity = {
  weeks: any[];
  employees: { id: string; name: string }[];
};

type DashboardData = {
  summary: { totalProjects: number; totalTasks: number; totalDocs: number; totalSets: number };
  employees: Employee[];
  departmentProjects: ProjectWithTasks[];
  departmentTasks: TaskWithProjects[];
  departmentNonProjectTasks: NonProjectTask[];
  departmentCharts: {
    status: ChartItem[];
    docTypes: ChartItem[];
    projects: ChartItem[];
  };
  weeklyActivity?: WeeklyActivity;
  utilization?: ChartItem[];
};

const CIRCUIT_BG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180' viewBox='0 0 180 180'%3E%3Cg fill='none' stroke='%23dbeafe' stroke-width='0.9' opacity='0.35'%3E%3Cpath d='M20 30h30v30h30'/%3E%3Cpath d='M130 30h30'/%3E%3Cpath d='M20 90h40v30'/%3E%3Cpath d='M100 90h60v30'/%3E%3Cpath d='M90 30v20'/%3E%3Cpath d='M60 120v30'/%3E%3Cpath d='M120 150v-30'/%3E%3Ccircle cx='80' cy='60' r='2' fill='%23dbeafe'/%3E%3Ccircle cx='60' cy='90' r='2' fill='%23dbeafe'/%3E%3Ccircle cx='120' cy='90' r='2' fill='%23dbeafe'/%3E%3Ccircle cx='60' cy='120' r='2' fill='%23dbeafe'/%3E%3Crect x='150' y='30' width='6' height='6' stroke='%23dbeafe'/%3E%3Crect x='20' y='150' width='6' height='6' stroke='%23dbeafe'/%3E%3C/g%3E%3C/svg%3E")`;

function ExpandableSection({
  title,
  count,
  items,
  renderItem,
}: {
  title: string;
  count: number;
  items: any[];
  renderItem: (item: any, i: number) => React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? items : items.slice(0, 5);
  return (
    <div className="bg-gradient-to-br from-white via-blue-50/90 to-blue-100/80 border-2 border-blue-300/80 rounded-lg p-3">
      <h3 className="font-semibold text-blue-900 mb-2 border-b border-blue-200 pb-1.5 text-sm">
        {title} {count > 0 && <span className="text-blue-400 font-normal">({count})</span>}
      </h3>
      {items.length === 0 ? (
        <p className="text-xs text-[#6F7891]">Нет</p>
      ) : (
        <ul className="space-y-1 text-xs text-[#CBD5E1]">
          {visible.map((item, i) => (
            <li key={i} className="break-words">{renderItem(item, i)}</li>
          ))}
        </ul>
      )}
      {items.length > 5 && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-2 text-xs text-blue-600 hover:text-blue-800 font-medium"
        >
          {expanded ? "Свернуть" : `Показать все (${items.length})`}
        </button>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const [mounted, setMounted] = useState(false);
  const [year, setYear] = useState<string>("2026");
  const [week, setWeek] = useState<string>("all");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const [isDeptModal, setIsDeptModal] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [expandedTask, setExpandedTask] = useState<string | null>(null);
  const [expandedProject, setExpandedProject] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    setYear(new Date().getFullYear().toString());
  }, []);

  useEffect(() => {
    async function loadData() {
      if (!mounted) return;
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/dashboard?year=${year}&week=${week}`, { cache: "no-store" });
        const json = await res.json();
        if (res.ok) setData(json);
      } catch (err) { console.error(err); } finally { setLoading(false); }
    }
    loadData();
  }, [year, week, mounted]);

  useEffect(() => {
    if (selectedEmployeeId && data && !data.employees.find(e => e.id === selectedEmployeeId)) {
      setSelectedEmployeeId(null);
    }
  }, [data, selectedEmployeeId]);

  const handleYearChange = (val: string) => {
    setYear(val);
    if (val === "all" && week !== "all") setWeek("all");
  };

  const openDepartment = () => {
    setIsDeptModal(true);
    setExpandedTask(null);
    setExpandedProject(null);
  };
  const closeDeptModal = () => {
    setIsDeptModal(false);
    setExpandedTask(null);
    setExpandedProject(null);
  };

  if (!mounted) return null;

  const selectedEmployee = selectedEmployeeId
    ? data?.employees.find(e => e.id === selectedEmployeeId) || null
    : null;

  const weeklyWeeks = data?.weeklyActivity?.weeks ?? [];
  const weeklyEmployees = data?.weeklyActivity?.employees ?? [];
  const utilizationData = data?.utilization ?? [];

  const filters = (
    <div className="flex items-center gap-2">
      <select
        value={year}
        onChange={(e) => handleYearChange(e.target.value)}
        className="border border-white/40 rounded px-2 sm:px-3 py-1.5 text-xs sm:text-sm bg-white/10 text-white hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-cyan-300 backdrop-blur-sm"
      >
        <option value="all" className="text-[#E2E8F0]">За всё время</option>
        {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y} className="text-[#E2E8F0]">{y} год</option>)}
      </select>
      {year !== "all" && (
        <select
          value={week}
          onChange={(e) => setWeek(e.target.value)}
          className="border border-white/40 rounded px-2 sm:px-3 py-1.5 text-xs sm:text-sm bg-white/10 text-white hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-cyan-300 backdrop-blur-sm"
        >
          <option value="all" className="text-[#E2E8F0]">Все недели</option>
          {Array.from({ length: 52 }, (_, i) => i + 1).map(w => <option key={w} value={w} className="text-[#E2E8F0]">Неделя {w}</option>)}
        </select>
      )}
    </div>
  );

  const departmentWeekBars = (data?.employees || []).map(e => ({
    label: e.name,
    value: e.totalTasks,
  }));

  let employeeActivityBars: { label: string; value: number; key?: string; average?: number }[] = [];
  if (selectedEmployee && week === "all") {
    employeeActivityBars = weeklyWeeks.map((w) => {
      let total = 0;
      for (const k of Object.keys(w)) {
        if (!["key", "label", "year", "week"].includes(k)) total += (w[k] as number) || 0;
      }
      const avg = weeklyEmployees.length > 0 ? total / weeklyEmployees.length : 0;
      return {
        label: w.label,
        value: (w[selectedEmployee.id] as number) || 0,
        average: avg,
      };
    });
  }

  const employeeProjectBars = selectedEmployee
    ? selectedEmployee.allProjects.map(p => ({
        label: p.name,
        value: p.tasks.reduce((s, t) => s + t.count, 0),
      }))
    : [];

  const isEmployeeView = !!selectedEmployee;
  const empProjectTasksCount = selectedEmployee
    ? selectedEmployee.allTasks.reduce((s, t) => s + t.count, 0)
    : 0;

  return (
    <div
      className="relative min-h-screen w-full overflow-hidden"
      style={{
        backgroundImage: `${CIRCUIT_BG}, linear-gradient(135deg, #1e3a8a 0%, #1e40af 40%, #1d4ed8 70%, #2563eb 100%)`,
        backgroundSize: "180px 180px, 100% 100%",
        backgroundAttachment: "fixed",
      }}
    >
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
        style={{
          width: "150vmax",
          height: "150vmax",
          minWidth: "1700px",
          minHeight: "1700px",
          backgroundImage: `${CIRCUIT_BG}, radial-gradient(circle at 50% 40%, #60a5fa 0%, #3b82f6 22%, #2563eb 45%, #1d4ed8 72%, #1e40af 100%)`,
          backgroundSize: "180px 180px, 100% 100%",
          boxShadow: "0 0 300px 80px rgba(59,130,246,0.35), inset 0 0 220px rgba(147,197,253,0.25)",
          border: "1px solid rgba(147,197,253,0.15)",
        }}
      />

      <div className="relative z-20 w-full px-3 sm:px-6 lg:px-8 py-3 flex flex-col lg:grid lg:grid-cols-[auto_1fr_auto] lg:items-center gap-3">
        <div className="flex items-center justify-between gap-3 lg:hidden">
          <Link href="/admin" className="text-sm text-blue-100 hover:text-white whitespace-nowrap flex items-center gap-1 shrink-0">
            <span>←</span> К отчетам
          </Link>
          {filters}
        </div>

        <Link href="/admin" className="hidden lg:flex text-sm text-blue-100 hover:text-white whitespace-nowrap items-center gap-1 shrink-0">
          <span>←</span> К отчетам
        </Link>

        {data && (
          <div className="flex justify-center">
            <button
              onClick={openDepartment}
              className="w-full sm:w-auto sm:max-w-[600px] lg:max-w-[800px] xl:max-w-[900px] px-3 sm:px-5 py-2 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-5 hover:scale-[1.01] transition-all duration-300"
            >
              <h1 className="text-xs sm:text-sm lg:text-base font-bold text-white leading-tight text-center sm:text-left uppercase tracking-wider">
                Отдел разработки технической документации
              </h1>
              <div className="flex items-stretch gap-2 sm:gap-3 shrink-0">
                <div className="w-16 sm:w-20 bg-blue-950/60 border border-cyan-400/40 px-2 py-1 rounded-lg text-center">
                  <div className="text-sm sm:text-lg lg:text-xl font-bold text-cyan-300 leading-none">
                    {data.summary.totalProjects}
                  </div>
                  <div className="text-[9px] uppercase tracking-wider text-white/70 mt-0.5">проектов</div>
                </div>
                <div className="w-16 sm:w-20 bg-blue-950/60 border border-cyan-400/40 px-2 py-1 rounded-lg text-center">
                  <div className="text-sm sm:text-lg lg:text-xl font-bold text-cyan-300 leading-none">
                    {data.summary.totalTasks}
                  </div>
                  <div className="text-[9px] uppercase tracking-wider text-white/70 mt-0.5">задач</div>
                </div>
                <div className="w-16 sm:w-20 bg-blue-950/60 border border-cyan-400/40 px-2 py-1 rounded-lg text-center">
                  <div className="text-sm sm:text-lg lg:text-xl font-bold text-cyan-300 leading-none">
                    {data.summary.totalDocs}
                  </div>
                  <div className="text-[9px] uppercase tracking-wider text-white/70 mt-0.5">
                    документов
                  </div>
                </div>
              </div>
            </button>
          </div>
        )}

        <div className="hidden lg:block lg:justify-self-end">{filters}</div>
      </div>

      <div className="relative z-10 w-full px-3 sm:px-6 lg:px-8 pb-10">
        {loading ? (
          <div className="flex justify-center items-center h-64 text-white/80 font-medium">Загрузка данных...</div>
        ) : !data ? (
          <div className="text-center text-red-200 mt-10 font-medium">Ошибка загрузки</div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-4 lg:gap-5">
            <div className="w-full lg:w-[42%] xl:w-[40%] shrink-0 order-2 lg:order-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 auto-rows-fr gap-3">
                {data.employees.map(emp => (
                  <button
                    key={emp.id}
                    onClick={() => setSelectedEmployeeId(emp.id)}
                    className="w-full h-full text-left relative bg-gradient-to-br from-white via-blue-50/90 to-blue-100/80 border-2 border-blue-300/80 rounded-lg shadow-lg shadow-blue-900/40 hover:shadow-[0_0_35px_rgba(34,211,238,0.85)] hover:border-cyan-300 hover:scale-[1.02] hover:z-10 transition-all duration-300 p-3 flex flex-col"
                  >
                    <h3
                      className="font-bold text-[#E2E8F0] text-sm mb-2 border-b border-blue-200 pb-1.5 break-words leading-snug"
                      title={emp.name}
                    >
                      {emp.name}
                    </h3>
                    <div className="space-y-2 text-[11px] text-[#9CA4BA] flex-1">
                      <div>
                        <div className="font-semibold text-blue-900 mb-1">Топ-3 задач:</div>
                        <ul className="space-y-0.5">
                          {emp.topTasks.map((t, i) => (
                            <li key={i} className="break-words leading-snug">• {t.name}</li>
                          ))}
                          {emp.topTasks.length === 0 && <li className="text-gray-400">—</li>}
                        </ul>
                      </div>
                      <div>
                        <div className="font-semibold text-blue-900 mb-1">Топ-3 проектов:</div>
                        <ul className="space-y-0.5">
                          {emp.topProjects.map((p, i) => (
                            <li key={i} className="break-words leading-snug">• {p.name}</li>
                          ))}
                          {emp.topProjects.length === 0 && <li className="text-gray-400">—</li>}
                        </ul>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 min-w-0 order-1 lg:order-2">
              <div className="bg-blue-950/50 backdrop-blur-md border-2 border-cyan-300/30 rounded-xl p-3 sm:p-4 shadow-[0_0_20px_rgba(34,211,238,0.15)] space-y-4">
                <div>
                  <h3 className="text-white font-semibold mb-2 text-sm sm:text-base">
                    {isEmployeeView
                      ? week === "all" ? "Активность сотрудника" : "Проекты за неделю"
                      : week === "all" ? "Активность отдела" : "Активность сотрудников"}
                  </h3>
                  {isEmployeeView ? (
                    week === "all" ? (
                      <ActivityBarChart data={employeeActivityBars} showAverage />
                    ) : (
                      <ActivityBarChart data={employeeProjectBars} />
                    )
                  ) : (
                    week === "all" ? (
                      <WeeklyActivityChart data={weeklyWeeks} employees={weeklyEmployees} />
                    ) : (
                      <ActivityBarChart data={departmentWeekBars} />
                    )
                  )}
                </div>

                <div className="border-t border-cyan-300/20 pt-4">
                  <h3 className="text-white font-semibold mb-2 text-sm sm:text-base">Утилизация</h3>
                  {(() => {
                    const util = isEmployeeView ? selectedEmployee?.utilization || [] : utilizationData;
                    return util.length > 0 ? (
                      <UtilizationChart data={util} />
                    ) : (
                      <p className="text-blue-100/70 text-sm py-8 text-center">Нет данных</p>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {selectedEmployee && (
        <>
          <div
            className="fixed inset-y-0 left-0 w-full lg:w-[46vw] z-40 bg-black/30 lg:bg-black/15 backdrop-blur-sm lg:backdrop-blur-none"
            onClick={() => setSelectedEmployeeId(null)}
          />
          <div className="fixed inset-y-0 left-0 z-50 w-full lg:w-[46vw] lg:max-w-[820px] pointer-events-none lg:p-2">
            <div className="pointer-events-auto h-full bg-gradient-to-br from-white via-blue-50/90 to-blue-100/80 lg:rounded-xl shadow-2xl shadow-blue-900/50 border-2 border-cyan-400/50 flex flex-col overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-cyan-600 text-white px-4 py-3 flex justify-between items-center shrink-0">
                <h2 className="font-bold text-base sm:text-lg truncate">{selectedEmployee.name}</h2>
                <button
                  onClick={() => setSelectedEmployeeId(null)}
                  className="text-white/80 hover:text-white text-2xl leading-none ml-2 shrink-0"
                >
                  ✕
                </button>
              </div>
              <div className="p-3 overflow-y-auto flex-1 space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-white/90 border-2 border-blue-200 rounded-lg p-2 sm:p-2.5 text-center">
                    <div className="text-xl sm:text-2xl font-bold text-blue-700 leading-none">
                      {selectedEmployee.allProjects.length}
                    </div>
                    <div className="text-[10px] text-[#9CA4BA] uppercase tracking-wide mt-1">
                      проектов
                    </div>
                  </div>
                  <div className="bg-white/90 border-2 border-blue-200 rounded-lg p-2 sm:p-2.5 text-center">
                    <div className="text-xl sm:text-2xl font-bold text-blue-700 leading-none">
                      {empProjectTasksCount}
                    </div>
                    <div className="text-[10px] text-[#9CA4BA] uppercase tracking-wide mt-1">
                      задач
                    </div>
                  </div>
                  <div className="bg-white/90 border-2 border-blue-200 rounded-lg p-2 sm:p-2.5 text-center">
                    <div className="text-xl sm:text-2xl font-bold text-blue-700 leading-none">
                      {selectedEmployee.totalDocs}
                    </div>
                    <div className="text-[10px] text-[#9CA4BA] uppercase tracking-wide mt-1">
                      документов
                      {selectedEmployee.totalSets > 0 && (
                        <div className="text-[9px] text-blue-500 normal-case tracking-normal mt-0.5">
                          (в т.ч. {selectedEmployee.totalSets} компл.)
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <ExpandableSection
                  title="Проекты"
                  count={selectedEmployee.allProjects.length}
                  items={selectedEmployee.allProjects}
                  renderItem={(p) => <>• {p.name}</>}
                />
                <ExpandableSection
                  title="Задачи"
                  count={selectedEmployee.allTasks.length}
                  items={selectedEmployee.allTasks}
                  renderItem={(t) => <>• {t.name}</>}
                />
                <ExpandableSection
                  title="Внепроектные задачи"
                  count={selectedEmployee.nonProjectTasks.length}
                  items={selectedEmployee.nonProjectTasks}
                  renderItem={(t) => (
                    <>
                      <div>• {t.name}</div>
                      {t.note && (
                        <div className="text-[#6F7891] italic ml-3 mt-0.5">
                          {t.note}
                        </div>
                      )}
                    </>
                  )}
                />
              </div>
            </div>
          </div>
        </>
      )}

      {isDeptModal && data && (
        <div
          className="fixed inset-0 bg-blue-950/70 backdrop-blur-sm z-50 flex items-center justify-center sm:p-2 lg:p-4"
          onClick={closeDeptModal}
        >
          <div
            className="bg-gradient-to-br from-white via-blue-50 to-blue-100 shadow-2xl shadow-blue-900/50 w-full h-full sm:w-[97vw] sm:h-[96vh] sm:rounded-xl overflow-hidden flex flex-col border-2 border-cyan-400/50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-cyan-600 text-white px-4 sm:px-6 py-3 sm:py-4 shrink-0 border-b-2 border-cyan-300/50">
              <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-8 gap-y-2">
                <h2 className="text-base sm:text-xl font-bold pr-2 truncate max-w-full sm:max-w-[40%]">
                  Отдел разработки технической документации
                </h2>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 ml-0 sm:ml-4">
                  <div className="bg-blue-950/40 border border-cyan-400/40 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded text-center">
                    <span className="font-bold text-base sm:text-lg text-cyan-300">{data.summary.totalProjects}</span>
                    <span className="text-[10px] sm:text-xs opacity-75 ml-1">проектов</span>
                  </div>
                  <div className="bg-blue-950/40 border border-cyan-400/40 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded text-center">
                    <span className="font-bold text-base sm:text-lg text-cyan-300">{data.summary.totalTasks}</span>
                    <span className="text-[10px] sm:text-xs opacity-75 ml-1">задач</span>
                  </div>
                  <div className="bg-blue-950/40 border border-cyan-400/40 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded text-center">
                    <span className="font-bold text-base sm:text-lg text-cyan-300">{data.summary.totalDocs}</span>
                    <span className="text-[10px] sm:text-xs opacity-75 ml-1">документов</span>
                    {(data.summary.totalSets || 0) > 0 && (
                      <span className="text-[10px] sm:text-xs opacity-75 ml-1">(в т.ч. {data.summary.totalSets} компл.)</span>
                    )}
                  </div>
                </div>
                <button onClick={closeDeptModal} className="ml-auto text-white/80 hover:text-white text-2xl leading-none shrink-0">✕</button>
              </div>
            </div>

            <div className="p-3 sm:p-5 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 mb-4 sm:mb-6 items-start">
                <div className="bg-gradient-to-br from-white via-blue-50/90 to-blue-100/80 border-2 border-blue-300/80 rounded-lg p-3 sm:p-4">
                  <h3 className="font-semibold text-blue-900 mb-3 border-b border-blue-200 pb-2 text-sm sm:text-base">
                    Проекты {data.departmentProjects.length > 0 && <span className="text-blue-400 font-normal">({data.departmentProjects.length})</span>}
                  </h3>
                  <div className="space-y-2">
                    {data.departmentProjects.length === 0 && <p className="text-sm text-[#6F7891]">Нет проектов</p>}
                    {data.departmentProjects.map((p, i) => (
                      <div key={i}>
                        <button
                          onClick={() => setExpandedProject(expandedProject === p.name ? null : p.name)}
                          className={`w-full text-left bg-white/90 px-3 py-2 rounded border transition flex justify-between items-center gap-2 ${expandedProject === p.name ? "border-cyan-400 bg-cyan-50" : "border-blue-200 hover:border-cyan-300 hover:bg-cyan-50/40"}`}
                        >
                          <span className="text-sm text-[#E2E8F0] truncate min-w-0" title={p.name}>{p.name}</span>
                          <span className="text-blue-400 text-xs shrink-0">{expandedProject === p.name ? "▲" : "▼"}</span>
                        </button>
                        {expandedProject === p.name && (
                          <div className="mt-1.5 ml-3 pl-3 border-l-2 border-cyan-400 bg-cyan-50/60 rounded-r p-2.5 text-xs animate-slide-down">
                            <div className="font-semibold text-cyan-900 mb-1.5">Задачи на проекте:</div>
                            {p.tasks.length > 0 ? (
                              <ul className="space-y-1">
                                {p.tasks.map((t, j) => (
                                  <li key={j} className="flex justify-between items-start gap-2">
                                    <span className="text-[#CBD5E1] break-words min-w-0">• {t.name}</span>
                                    <span className="text-cyan-700 font-medium shrink-0">{t.count}</span>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-[#6F7891] italic">Только стоп-задачи</p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-white via-blue-50/90 to-blue-100/80 border-2 border-blue-300/80 rounded-lg p-3 sm:p-4">
                  <h3 className="font-semibold text-blue-900 mb-3 border-b border-blue-200 pb-2 text-sm sm:text-base">
                    Задачи {data.departmentTasks.length > 0 && <span className="text-blue-400 font-normal">({data.departmentTasks.length})</span>}
                  </h3>
                  <div className="space-y-2">
                    {data.departmentTasks.length === 0 && <p className="text-sm text-[#6F7891]">Нет задач</p>}
                    {data.departmentTasks.map((t, i) => (
                      <div key={i}>
                        <button
                          onClick={() => setExpandedTask(expandedTask === t.name ? null : t.name)}
                          className={`w-full text-left bg-white/90 px-3 py-2 rounded border transition flex justify-between items-center gap-2 ${expandedTask === t.name ? "border-cyan-400 bg-cyan-50" : "border-blue-200 hover:border-cyan-300 hover:bg-cyan-50/40"}`}
                        >
                          <span className="text-sm text-[#E2E8F0] truncate min-w-0" title={t.name}>{t.name}</span>
                          <span className="text-blue-400 text-xs shrink-0">{expandedTask === t.name ? "▲" : "▼"}</span>
                        </button>
                        {expandedTask === t.name && (
                          <div className="mt-1.5 ml-3 pl-3 border-l-2 border-cyan-400 bg-cyan-50/60 rounded-r p-2.5 text-xs animate-slide-down">
                            <div className="font-semibold text-cyan-900 mb-1.5">Выполнялась на проектах:</div>
                            {t.projects.length > 0 ? (
                              <ul className="space-y-1">
                                {t.projects.map((p, j) => (
                                  <li key={j} className="flex justify-between items-start gap-2">
                                    <span className="text-[#CBD5E1] break-words min-w-0">• {p.name}</span>
                                    {p.count > 1 && <span className="text-cyan-700 font-medium shrink-0">×{p.count}</span>}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-[#6F7891] italic">Только внепроектная</p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-white via-blue-50/90 to-blue-100/80 border-2 border-blue-300/80 rounded-lg p-3 sm:p-4">
                  <h3 className="font-semibold text-blue-900 mb-3 border-b border-blue-200 pb-2 text-sm sm:text-base">
                    Внепроектные задачи {data.departmentNonProjectTasks.length > 0 && (
                      <span className="text-blue-400 font-normal">({data.departmentNonProjectTasks.reduce((s, t) => s + t.count, 0)})</span>
                    )}
                  </h3>
                  {data.departmentNonProjectTasks.length === 0 ? (
                    <p className="text-sm text-[#6F7891]">Нет внепроектных задач</p>
                  ) : (
                    <ul className="space-y-2">
                      {data.departmentNonProjectTasks.map((t, i) => (
                        <li key={i} className="bg-white/90 p-2.5 rounded border border-blue-200 text-xs">
                          <div className="flex justify-between items-start gap-2">
                            <div className="flex-1 min-w-0">
                              <div className="text-sm text-[#E2E8F0] break-words">{t.name}</div>
                              {t.note && <div className="text-xs text-[#6F7891] mt-1 italic break-words">{t.note}</div>}
                            </div>
                            {t.count > 1 && (
                              <span className="font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded text-xs shrink-0">×{t.count}</span>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                <div className="bg-white border-2 border-blue-200 rounded-lg p-3 sm:p-4 shadow-sm">
                  <h3 className="font-semibold mb-3 sm:mb-4 text-center text-blue-900 text-sm sm:text-base">Выполнение задач</h3>
                  <StatusChart data={data.departmentCharts.status} />
                </div>
                <div className="bg-white border-2 border-blue-200 rounded-lg p-3 sm:p-4 shadow-sm">
                  <h3 className="font-semibold mb-3 sm:mb-4 text-center text-blue-900 text-sm sm:text-base">Типы документов</h3>
                  <DocTypeChart data={data.departmentCharts.docTypes} />
                </div>
                <div className="bg-white border-2 border-blue-200 rounded-lg p-3 sm:p-4 shadow-sm lg:col-span-2">
                  <h3 className="font-semibold mb-3 sm:mb-4 text-center text-blue-900 text-sm sm:text-base">Документы по проектам</h3>
                  <ProjectChart data={data.departmentCharts.projects} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slide-down {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-down { animation: slide-down 0.15s ease-out; }

        .recharts-bar-rectangle path {
          transition: transform 0.15s ease, filter 0.15s ease;
          transform-box: fill-box;
          transform-origin: bottom;
        }
        .recharts-bar-rectangle:hover path {
          transform: scaleY(1.06);
          filter: drop-shadow(0 0 6px rgba(147,197,253,0.8)) brightness(1.1);
        }
      `}</style>
    </div>
  );
}