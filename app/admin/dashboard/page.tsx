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
  utilizationAdmin?: ChartItem[];
  utilizationProject?: ChartItem[];
};

const CIRCUIT_BG = `url("data:image/svg+xml,%3Csvg xmlns='http://w3.org width='200' height='200' viewBox='0 0 200 200'%3E%3Cg fill='none' stroke='%239A40FF' stroke-width='1' opacity='0.22'%3E%3Cpath d='M20 30h35v30h35'/%3E%3Cpath d='M140 30h40'/%3E%3Cpath d='M20 100h45v35'/%3E%3Cpath d='M110 100h65v30'/%3E%3Cpath d='M95 25v25'/%3E%3Cpath d='M65 135v40'/%3E%3Cpath d='M135 170v-35'/%3E%3Ccircle cx='90' cy='60' r='2.5' fill='%239A40FF'/%3E%3Ccircle cx='65' cy='100' r='2.5' fill='%239A40FF'/%3E%3Ccircle cx='135' cy='100' r='2.5' fill='%239A40FF'/%3E%3Crect x='155' y='22' width='14' height='18' rx='2'/%3E%3Cpath d='M158 27h8M158 31h8M158 35h5'/%3E%3Crect x='22' y='155' width='14' height='18' rx='2'/%3E%3Cpath d='M25 160h8M25 164h8M25 168h5'/%3E%3C/g%3E%3C/svg%3E")`;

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
    <div className="bg-[#1A1D2B] border border-[#2C3144] rounded-xl p-3.5">
      <h3 className="font-semibold text-[#F2F4F8] mb-2 border-b border-[#272B3B] pb-1.5 text-sm">
        {title} {count > 0 && <span className="text-[#9D89FF] font-normal">({count})</span>}
      </h3>
      {items.length === 0 ? (
        <p className="text-xs text-[#6F7891]">Нет</p>
      ) : (
        <ul className="space-y-1.5 text-xs text-[#CBD5E1]">
          {visible.map((item, i) => (
            <li key={i} className="break-words">{renderItem(item, i)}</li>
          ))}
        </ul>
      )}
      {items.length > 5 && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-2.5 text-xs text-[#A78BFA] hover:text-white font-medium"
        >
          {expanded ? "Свернуть" : `Показать все (${items.length})`}
        </button>
      )}
    </div>
  );
}

function CompactRankedList({
  title,
  items,
  initialLimit = 8,
}: {
  title: string;
  items: { name: string; count: number }[];
  initialLimit?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? items : items.slice(0, initialLimit);
  return (
    <div className="bg-[#161822]/85 border border-[#272B3B] rounded-2xl p-3.5 flex flex-col">
      <div className="flex items-center justify-between border-b border-[#272B3B] pb-2 mb-2.5">
        <h4 className="font-semibold text-[#F2F4F8] text-xs sm:text-sm uppercase tracking-wider">
          {title} <span className="text-[#9D89FF] font-normal">({items.length})</span>
        </h4>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-[#6F7891]">Нет данных</p>
      ) : (
        <ul className="space-y-1.5 text-xs">
          {visible.map((item, i) => (
            <li key={i} className="flex items-start justify-between gap-2.5 px-2 py-1 rounded-lg bg-[#10121B]/80 hover:bg-[#1A1D2B] transition-colors">
              <span className="text-[#E2E8F0] break-words min-w-0 leading-snug">{item.name}</span>
              <span className="font-bold text-[#C4B5FD] shrink-0">{item.count}</span>
            </li>
          ))}
        </ul>
      )}
      {items.length > initialLimit && (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="mt-2.5 self-start text-xs text-[#A78BFA] hover:text-white font-medium border border-[#7700FF]/40 bg-[#7700FF]/10 hover:bg-[#7700FF]/25 px-3 py-1 rounded-lg transition-all"
        >
          {expanded ? "Свернуть" : `Развернуть (${items.length})`}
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
  const utilizationAdminData = data?.utilizationAdmin ?? [];
  const utilizationProjectData = data?.utilizationProject ?? [];

  const filters = (
    <div className="flex items-center gap-2">
      <select
        value={year}
        onChange={(e) => handleYearChange(e.target.value)}
        className="border border-[#2E3446] rounded-xl px-3 py-1.5 text-xs sm:text-sm bg-[#161822]/90 text-[#F2F4F8] hover:border-[#7700FF] focus:outline-none focus:border-[#7700FF] backdrop-blur-md"
      >
        <option value="all" className="bg-[#161822] text-[#F2F4F8]">За всё время</option>
        {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y} className="bg-[#161822] text-[#F2F4F8]">{y} год</option>)}
      </select>
      {year !== "all" && (
        <select
          value={week}
          onChange={(e) => setWeek(e.target.value)}
          className="border border-[#2E3446] rounded-xl px-3 py-1.5 text-xs sm:text-sm bg-[#161822]/90 text-[#F2F4F8] hover:border-[#7700FF] focus:outline-none focus:border-[#7700FF] backdrop-blur-md"
        >
          <option value="all" className="bg-[#161822] text-[#F2F4F8]">Все недели</option>
          {Array.from({ length: 52 }, (_, i) => i + 1).map(w => <option key={w} value={w} className="bg-[#161822] text-[#F2F4F8]">Неделя {w}</option>)}
        </select>
      )}
    </div>
  );

  const departmentWeekBars = (data?.employees || []).map(e => ({
    label: e.name,
    value: e.totalTasks,
    meta: { types: e.allTasks.map(t => ({ name: t.name, count: t.count })) },
  }));

  let employeeActivityBars: { label: string; value: number; key?: string; average?: number }[] = [];
  if (selectedEmployee && week === "all") {
    employeeActivityBars = weeklyWeeks.map((w) => {
      let total = 0;
      for (const k of Object.keys(w)) {
        if (!["key", "label", "year", "week", "_userTypes", "_deptTypes"].includes(k)) total += (w[k] as number) || 0;
      }
      const avg = weeklyEmployees.length > 0 ? total / weeklyEmployees.length : 0;
      const uTypes = w._userTypes?.[selectedEmployee.id] || {};
      return {
        label: w.label,
        value: (w[selectedEmployee.id] as number) || 0,
        average: avg,
        meta: { types: Object.entries(uTypes).map(([name, count]) => ({ name, count: count as number })).sort((a, b) => b.count - a.count) },
      };
    });
  }

  const employeeProjectBars = selectedEmployee
    ? selectedEmployee.allProjects.map(p => ({
        label: p.name,
        value: p.tasks.reduce((s, t) => s + t.count, 0),
        meta: { types: p.tasks },
      }))
    : [];

  const isEmployeeView = !!selectedEmployee;
  const empProjectTasksCount = selectedEmployee
    ? selectedEmployee.allTasks.reduce((s, t) => s + t.count, 0)
    : 0;

  return (
    <div
      className="relative min-h-screen w-full overflow-hidden bg-[#0D0E14] text-[#F2F4F8]"
      style={{
        backgroundImage: `${CIRCUIT_BG}, radial-gradient(circle at 20% 20%, rgba(119, 0, 255, 0.16) 0%, transparent 45%), radial-gradient(circle at 80% 75%, rgba(99, 102, 241, 0.14) 0%, transparent 50%), linear-gradient(180deg, #0D0E14 0%, #11131D 100%)`,
        backgroundSize: "200px 200px, 100% 100%, 100% 100%, 100% 100%",
        backgroundAttachment: "fixed",
      }}
    >
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
        style={{
          width: "140vmax",
          height: "140vmax",
          minWidth: "1500px",
          minHeight: "1500px",
          backgroundImage: `${CIRCUIT_BG}, radial-gradient(circle at 50% 45%, rgba(119, 0, 255, 0.12) 0%, rgba(30, 27, 75, 0.08) 45%, transparent 72%)`,
          backgroundSize: "200px 200px, 100% 100%",
          boxShadow: "inset 0 0 180px rgba(119,0,255,0.12)",
          border: "1px solid rgba(154,64,255,0.12)",
        }}
      />

      <div className="relative z-20 w-full px-4 sm:px-6 lg:px-8 py-3.5 border-b border-[#272B3B]/80 bg-[#13151E]/85 backdrop-blur-md flex flex-col lg:grid lg:grid-cols-[auto_1fr_auto] lg:items-center gap-3">
        <div className="flex items-center justify-between gap-3 lg:hidden">
          <Link href="/admin" className="text-sm text-[#A1A8BE] hover:text-white whitespace-nowrap flex items-center gap-1.5 shrink-0">
            <span>←</span> К отчетам
          </Link>
          {filters}
        </div>

        <Link href="/admin" className="hidden lg:flex text-sm text-[#A1A8BE] hover:text-white whitespace-nowrap items-center gap-1.5 shrink-0 transition-colors">
          <span>←</span> К отчетам
        </Link>

        {data && (
          <div className="flex justify-center">
            <button
              onClick={openDepartment}
              className="w-full sm:w-auto sm:max-w-[700px] lg:max-w-[880px] px-4 sm:px-6 py-2.5 rounded-2xl bg-[#161822]/90 border border-[#7700FF]/40 hover:border-[#9A40FF] shadow-[0_0_24px_rgba(119,0,255,0.2)] hover:shadow-[0_0_32px_rgba(119,0,255,0.4)] flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-6 transition-all duration-300"
            >
              <h1 className="text-xs sm:text-sm lg:text-base font-bold text-white leading-tight text-center sm:text-left uppercase tracking-wider">
                Отдел разработки технической документации
              </h1>
              <div className="flex items-stretch gap-2.5 shrink-0">
                <div className="w-20 bg-[#10121B] border border-[#7700FF]/40 px-2.5 py-1.5 rounded-xl text-center">
                  <div className="text-base sm:text-xl font-bold text-[#C4B5FD] leading-none">{data.summary.totalProjects}</div>
                  <div className="text-[9px] uppercase tracking-wider text-[#8A93A8] mt-1">проектов</div>
                </div>
                <div className="w-20 bg-[#10121B] border border-[#7700FF]/40 px-2.5 py-1.5 rounded-xl text-center">
                  <div className="text-base sm:text-xl font-bold text-[#C4B5FD] leading-none">{data.summary.totalTasks}</div>
                  <div className="text-[9px] uppercase tracking-wider text-[#8A93A8] mt-1">задач</div>
                </div>
                <div className="w-20 bg-[#10121B] border border-[#7700FF]/40 px-2.5 py-1.5 rounded-xl text-center">
                  <div className="text-base sm:text-xl font-bold text-[#C4B5FD] leading-none">{data.summary.totalDocs}</div>
                  <div className="text-[9px] uppercase tracking-wider text-[#8A93A8] mt-1">документов</div>
                </div>
              </div>
            </button>
          </div>
        )}

        <div className="hidden lg:block lg:justify-self-end">{filters}</div>
      </div>

      <div className="relative z-10 w-full px-4 sm:px-6 lg:px-8 py-6">
        {loading ? (
          <div className="flex justify-center items-center h-64 text-[#9CA4BA] font-medium">Загрузка данных...</div>
        ) : !data ? (
          <div className="text-center text-red-400 mt-10 font-medium">Ошибка загрузки</div>
        ) : (
          <div className="flex flex-col lg:flex-row items-stretch gap-5">
            <div className="w-full lg:w-[360px] xl:w-[390px] shrink-0 order-2 lg:order-1">
              <div className="flex flex-col gap-2">
                {data.employees.map(emp => {
                  const isSelected = selectedEmployeeId === emp.id;
                  return (
                    <button
                      key={emp.id}
                      onClick={() => setSelectedEmployeeId(isSelected ? null : emp.id)}
                      className={`w-full text-left rounded-xl border px-3 py-2 transition-all duration-300 ${isSelected ? "bg-[#1D1B2E]/95 border-double border-4 border-white shadow-[0_12px_32px_rgba(0,0,0,0.55),0_0_30px_rgba(255,255,255,0.45)] -translate-y-0.5" : "bg-[#161822]/90 border-double border-4 border-white/75 hover:border-white hover:bg-[#1A1D2B]/95 shadow-[0_10px_26px_rgba(0,0,0,0.5),0_0_20px_rgba(255,255,255,0.2)] hover:shadow-[0_14px_32px_rgba(0,0,0,0.55),0_0_28px_rgba(255,255,255,0.38)] hover:-translate-y-0.5"}`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5 pb-1 border-b border-[#272B3B]">
                        <h3 className="font-bold text-[#F2F4F8] text-xs sm:text-sm truncate" title={emp.name}>{emp.name}</h3>
                        <span className="text-[11px] text-[#9D89FF] shrink-0">Подробнее →</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2.5">
                        <div className="bg-[#10121B] border border-[#272B3B] rounded-lg py-1 px-1.5 flex flex-col items-center justify-center text-center">
                          <span className="text-base sm:text-lg font-bold text-[#C4B5FD] leading-none">{emp.allProjects.length}</span>
                          <span className="text-[9px] uppercase tracking-wider text-[#8A93A8] mt-0.5">проектов</span>
                        </div>
                        <div className="bg-[#10121B] border border-[#272B3B] rounded-lg py-1 px-1.5 flex flex-col items-center justify-center text-center">
                          <span className="text-base sm:text-lg font-bold text-emerald-300 leading-none">{emp.totalDocs}</span>
                          <span className="text-[9px] uppercase tracking-wider text-[#8A93A8] mt-0.5">документов</span>
                        </div>
                        <div className="bg-[#10121B] border border-[#272B3B] rounded-lg py-1 px-1.5 flex flex-col items-center justify-center text-center">
                          <span className="text-base sm:text-lg font-bold text-sky-300 leading-none">{emp.totalTasks}</span>
                          <span className="text-[9px] uppercase tracking-wider text-[#8A93A8] mt-0.5">задач</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 min-w-0 order-1 lg:order-2">
              <div className="h-full bg-transparent rounded-2xl p-2 sm:p-4 space-y-6">
                <div>
                  <h3 className="text-[#F2F4F8] font-semibold mb-3 text-base sm:text-lg flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#7700FF] shadow-[0_0_8px_#7700FF]" />
                    {isEmployeeView
                      ? week === "all" ? `Активность: ${selectedEmployee.name}` : `Проекты за неделю: ${selectedEmployee.name}`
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

                <div className="border-t border-[#272B3B]/50 pt-5 bg-transparent">
                  <div className="flex flex-col 2xl:flex-row items-start gap-6 bg-transparent">
                    <div className="w-full 2xl:w-[640px] shrink-0 bg-transparent">
                      <h3 className="text-[#F2F4F8] font-semibold mb-3 text-base sm:text-lg flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                        Утилизация
                      </h3>
                      {isEmployeeView ? (
                        <div className="max-w-[360px]">
                          {(selectedEmployee?.utilization || []).length > 0 ? (
                            <UtilizationChart data={selectedEmployee!.utilization} />
                          ) : (
                            <p className="text-[#6F7891] text-sm py-6 text-center">Нет данных</p>
                          )}
                        </div>
                      ) : (
                        <div className="w-full bg-transparent space-y-2">
                          <div className="flex justify-center">
                            <div className="w-full max-w-[340px] bg-transparent">
                              <div className="text-xs uppercase tracking-wider text-[#A1A8BE] font-semibold text-center mb-0.5">Общая</div>
                              {utilizationData.length > 0 ? <UtilizationChart data={utilizationData} /> : <p className="text-[#6F7891] text-sm py-6 text-center">Нет данных</p>}
                            </div>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
                            <div className="bg-transparent">
                              <div className="text-xs uppercase tracking-wider text-[#A1A8BE] font-semibold text-center mb-0.5">Административная деятельность</div>
                              {utilizationAdminData.length > 0 ? <UtilizationChart data={utilizationAdminData} /> : <p className="text-[#6F7891] text-sm py-6 text-center">Нет данных</p>}
                            </div>
                            <div className="bg-transparent">
                              <div className="text-xs uppercase tracking-wider text-[#A1A8BE] font-semibold text-center mb-0.5">Проектная деятельность</div>
                              {utilizationProjectData.length > 0 ? <UtilizationChart data={utilizationProjectData} /> : <p className="text-[#6F7891] text-sm py-6 text-center">Нет данных</p>}
                            </div>
                          </div>
                        </div>
                      )}

                      {isEmployeeView && (
                        <div className="mt-4 bg-[#161822]/85 border border-[#272B3B] rounded-2xl p-3.5">
                          <h4 className="font-semibold text-[#F2F4F8] text-xs sm:text-sm uppercase tracking-wider border-b border-[#272B3B] pb-2 mb-2.5">
                            Внепроектные задачи <span className="text-[#9D89FF] font-normal">({selectedEmployee.nonProjectTasks.reduce((acc, t) => acc + t.count, 0)})</span>
                          </h4>
                          {selectedEmployee.nonProjectTasks.length === 0 ? (
                            <p className="text-xs text-[#6F7891]">Нет внепроектных задач</p>
                          ) : (
                            <ul className="space-y-1.5 text-xs">
                              {selectedEmployee.nonProjectTasks.map((t, i) => (
                                <li key={i} className="bg-[#10121B]/80 px-2.5 py-1.5 rounded-lg flex justify-between items-start gap-2">
                                  <div className="min-w-0">
                                    <div className="text-[#E2E8F0] break-words">{t.name}</div>
                                    {t.note && <div className="text-[#8A93A8] italic mt-0.5 break-words">{t.note}</div>}
                                  </div>
                                  <span className="font-bold text-[#C4B5FD] shrink-0">{t.count}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 w-full grid grid-cols-1 md:grid-cols-2 gap-4 items-start pt-1">
                      <CompactRankedList
                        title="Проекты"
                        items={(isEmployeeView ? selectedEmployee.allProjects : data.departmentProjects)
                          .map((p) => ({ name: p.name, count: p.tasks.reduce((sum, t) => sum + t.count, 0) }))
                          .filter((x) => x.count > 0)
                          .sort((a, b) => b.count - a.count)}
                      />
                      <CompactRankedList
                        title="Задачи"
                        items={(isEmployeeView ? selectedEmployee.allTasks : data.departmentTasks)
                          .filter((t) => t.count > 0)
                          .map((t) => ({ name: t.name, count: t.count }))
                          .sort((a, b) => b.count - a.count)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {selectedEmployee && (
        <>
          <div className="fixed inset-y-0 left-0 w-full lg:w-[360px] xl:w-[390px] lg:left-8 z-40 bg-black/40 lg:bg-transparent" onClick={() => setSelectedEmployeeId(null)} />
          <div className="fixed inset-y-0 left-0 z-50 w-full lg:w-[360px] xl:w-[390px] lg:left-8 pointer-events-none lg:py-3">
            <div className="pointer-events-auto h-full bg-[#161822] lg:rounded-2xl shadow-[0_8px_24px_rgba(0,0,0,0.45),0_0_28px_rgba(154,64,255,0.55),0_0_12px_rgba(255,255,255,0.2)] border border-white/60 flex flex-col overflow-hidden">
              <div className="bg-gradient-to-r from-[#5800CC] via-[#7700FF] to-[#9633FF] text-white px-5 py-3.5 flex justify-between items-center shrink-0">
                <h2 className="font-bold text-base sm:text-lg truncate">{selectedEmployee.name}</h2>
                <button onClick={() => setSelectedEmployeeId(null)} className="text-white/80 hover:text-white text-2xl leading-none ml-2 shrink-0">✕</button>
              </div>
              <div className="p-4 overflow-y-auto flex-1 space-y-3.5">
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="bg-[#10121B] border border-[#272B3B] rounded-xl p-2.5 sm:p-3 text-center">
                    <div className="text-xl sm:text-2xl font-bold text-[#C4B5FD] leading-none">{selectedEmployee.allProjects.length}</div>
                    <div className="text-[10px] text-[#8A93A8] uppercase tracking-wide mt-1">проектов</div>
                  </div>
                  <div className="bg-[#10121B] border border-[#272B3B] rounded-xl p-2.5 sm:p-3 text-center">
                    <div className="text-xl sm:text-2xl font-bold text-sky-300 leading-none">{empProjectTasksCount}</div>
                    <div className="text-[10px] text-[#8A93A8] uppercase tracking-wide mt-1">задач</div>
                  </div>
                  <div className="bg-[#10121B] border border-[#272B3B] rounded-xl p-2.5 sm:p-3 text-center">
                    <div className="text-xl sm:text-2xl font-bold text-emerald-300 leading-none">{selectedEmployee.totalDocs}</div>
                    <div className="text-[10px] text-[#8A93A8] uppercase tracking-wide mt-1">
                      документов
                      {selectedEmployee.totalSets > 0 && <div className="text-[9px] text-[#A78BFA] normal-case tracking-normal mt-0.5">(в т.ч. {selectedEmployee.totalSets} компл.)</div>}
                    </div>
                  </div>
                </div>
                <ExpandableSection title="Проекты" count={selectedEmployee.allProjects.length} items={selectedEmployee.allProjects} renderItem={(p) => <>• {p.name}</>} />
                <ExpandableSection title="Задачи" count={selectedEmployee.allTasks.length} items={selectedEmployee.allTasks} renderItem={(t) => <>• {t.name}</>} />
                <ExpandableSection title="Внепроектные задачи" count={selectedEmployee.nonProjectTasks.length} items={selectedEmployee.nonProjectTasks} renderItem={(t) => (<><div>• {t.name}</div>{t.note && <div className="text-[#8A93A8] italic ml-3 mt-0.5">{t.note}</div>}</>)} />
              </div>
            </div>
          </div>
        </>
      )}

      {isDeptModal && data && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center sm:p-3 lg:p-5" onClick={closeDeptModal}>
          <div className="bg-[#13151E] shadow-[0_20px_60px_rgba(0,0,0,0.85),0_0_40px_rgba(119,0,255,0.25)] w-full h-full sm:w-[97vw] sm:h-[96vh] sm:rounded-2xl overflow-hidden flex flex-col border border-[#7700FF]/45" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-[#4B00B5] via-[#7700FF] to-[#9633FF] text-white px-4 sm:px-6 py-3.5 sm:py-4 shrink-0 border-b border-[#9A40FF]/40">
              <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-8 gap-y-2">
                <h2 className="text-base sm:text-xl font-bold pr-2 truncate max-w-full sm:max-w-[40%]">Отдел разработки технической документации</h2>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 ml-0 sm:ml-4">
                  <div className="bg-[#0D0E14]/50 border border-white/20 px-3 py-1.5 rounded-xl text-center">
                    <span className="font-bold text-base sm:text-lg text-white">{data.summary.totalProjects}</span>
                    <span className="text-[10px] sm:text-xs opacity-80 ml-1.5">проектов</span>
                  </div>
                  <div className="bg-[#0D0E14]/50 border border-white/20 px-3 py-1.5 rounded-xl text-center">
                    <span className="font-bold text-base sm:text-lg text-white">{data.summary.totalTasks}</span>
                    <span className="text-[10px] sm:text-xs opacity-80 ml-1.5">задач</span>
                  </div>
                  <div className="bg-[#0D0E14]/50 border border-white/20 px-3 py-1.5 rounded-xl text-center">
                    <span className="font-bold text-base sm:text-lg text-white">{data.summary.totalDocs}</span>
                    <span className="text-[10px] sm:text-xs opacity-80 ml-1.5">документов</span>
                    {(data.summary.totalSets || 0) > 0 && <span className="text-[10px] sm:text-xs opacity-80 ml-1">(в т.ч. {data.summary.totalSets} компл.)</span>}
                  </div>
                </div>
                <button onClick={closeDeptModal} className="ml-auto text-white/80 hover:text-white text-2xl leading-none shrink-0">✕</button>
              </div>
            </div>
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
              <div className="flex flex-col xl:flex-row items-start gap-6">
                <div className="w-full xl:w-[640px] shrink-0 space-y-4">
                  <div className="bg-[#161822]/70 border border-[#272B3B] rounded-2xl p-4">
                    <h3 className="text-[#F2F4F8] font-semibold mb-3 text-base flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                      Утилизация отдела
                    </h3>
                    <div className="space-y-2">
                      <div className="flex justify-center">
                        <div className="w-full max-w-[340px]">
                          <div className="text-xs uppercase tracking-wider text-[#A1A8BE] font-semibold text-center mb-0.5">Общая</div>
                          {utilizationData.length > 0 ? <UtilizationChart data={utilizationData} /> : <p className="text-[#6F7891] text-sm py-6 text-center">Нет данных</p>}
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
                        <div>
                          <div className="text-xs uppercase tracking-wider text-[#A1A8BE] font-semibold text-center mb-0.5">Административная деятельность</div>
                          {utilizationAdminData.length > 0 ? <UtilizationChart data={utilizationAdminData} /> : <p className="text-[#6F7891] text-sm py-6 text-center">Нет данных</p>}
                        </div>
                        <div>
                          <div className="text-xs uppercase tracking-wider text-[#A1A8BE] font-semibold text-center mb-0.5">Проектная деятельность</div>
                          {utilizationProjectData.length > 0 ? <UtilizationChart data={utilizationProjectData} /> : <p className="text-[#6F7891] text-sm py-6 text-center">Нет данных</p>}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#161822] border border-[#272B3B] rounded-2xl p-4">
                    <h3 className="font-semibold text-[#F2F4F8] mb-3 border-b border-[#272B3B] pb-2 text-sm sm:text-base">
                      Внепроектные задачи {data.departmentNonProjectTasks.length > 0 && (
                        <span className="text-[#9D89FF] font-normal">({data.departmentNonProjectTasks.reduce((s, t) => s + t.count, 0)})</span>
                      )}
                    </h3>
                    {data.departmentNonProjectTasks.length === 0 ? (
                      <p className="text-sm text-[#6F7891]">Нет внепроектных задач</p>
                    ) : (
                      <ul className="space-y-2">
                        {data.departmentNonProjectTasks.map((t, i) => (
                          <li key={i} className="bg-[#10121B] p-3 rounded-xl border border-[#272B3B] text-xs">
                            <div className="flex justify-between items-start gap-2">
                              <div className="flex-1 min-w-0">
                                <div className="text-sm text-[#E2E8F0] break-words">{t.name}</div>
                                {t.note && <div className="text-xs text-[#8A93A8] mt-1 italic break-words">{t.note}</div>}
                              </div>
                              <span className="font-bold text-[#C4B5FD] bg-[#7700FF]/20 border border-[#7700FF]/40 px-2 py-0.5 rounded-md text-xs shrink-0">{t.count}</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="flex-1 min-w-0 w-full grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  <CompactRankedList
                    title="Проекты"
                    initialLimit={12}
                    items={data.departmentProjects
                      .map((p) => ({ name: p.name, count: p.tasks.reduce((sum, t) => sum + t.count, 0) }))
                      .filter((x) => x.count > 0)
                      .sort((a, b) => b.count - a.count)}
                  />
                  <CompactRankedList
                    title="Задачи"
                    initialLimit={12}
                    items={data.departmentTasks
                      .filter((t) => t.count > 0)
                      .map((t) => ({ name: t.name, count: t.count }))
                      .sort((a, b) => b.count - a.count)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                <div className="bg-[#161822] border border-[#272B3B] rounded-2xl p-4 shadow-sm"><h3 className="font-semibold mb-3 sm:mb-4 text-center text-[#F2F4F8] text-sm sm:text-base">Выполнение задач</h3><StatusChart data={data.departmentCharts.status} /></div>
                <div className="bg-[#161822] border border-[#272B3B] rounded-2xl p-4 shadow-sm"><h3 className="font-semibold mb-3 sm:mb-4 text-center text-[#F2F4F8] text-sm sm:text-base">Типы документов</h3><DocTypeChart data={data.departmentCharts.docTypes} /></div>
                <div className="bg-[#161822] border border-[#272B3B] rounded-2xl p-4 shadow-sm lg:col-span-2"><h3 className="font-semibold mb-3 sm:mb-4 text-center text-[#F2F4F8] text-sm sm:text-base">Документы по проектам</h3><ProjectChart data={data.departmentCharts.projects} /></div>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slide-down { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
        .animate-slide-down { animation: slide-down 0.15s ease-out; }
        .recharts-bar-rectangle path { transition: transform 0.15s ease, filter 0.15s ease; transform-box: fill-box; transform-origin: bottom; }
        .recharts-bar-rectangle:hover path { transform: scaleY(1.06); filter: drop-shadow(0 0 8px rgba(154,64,255,0.85)) brightness(1.1); }
      `}</style>
    </div>
  );
}
