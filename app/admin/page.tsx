"use client";

import { useEffect, useState } from "react";
import Header from "@/app/components/Header";
import * as XLSX from "xlsx";

type TaskRow = {
  id: string;
  projectLabel: string;
  assignedBy: string | null;
  docType: string | null;
  quantity: number;
  quantityLabel: string | null;
  note: string;
  status: "IN_PROGRESS" | "DONE" | "STOPPED" | null;
};
type Report = {
  id: string;
  status: string;
  user: { name: string | null; email: string };
  tasks: TaskRow[];
};

const STATUS_LABELS: Record<string, string> = {
  IN_PROGRESS: "В работе",
  DONE: "Сделано",
  STOPPED: "Стоп",
};

const STATUS_ORDER: Record<string, number> = { IN_PROGRESS: 1, DONE: 2, STOPPED: 3 };

function getCurrentWeek() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + 3 - ((date.getDay() + 6) % 7));
  const week1 = new Date(date.getFullYear(), 0, 4);
  return (
    1 +
    Math.round(
      ((date.getTime() - week1.getTime()) / 86400000 -
        3 +
        ((week1.getDay() + 6) % 7)) /
        7
    )
  );
}

export default function AdminPage() {
  const [mounted, setMounted] = useState(false);
  const [year, setYear] = useState<number | null>(null);
  const [week, setWeek] = useState<number | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [submissionStatus, setSubmissionStatus] = useState<{ id: string; name: string; submitted: boolean }[]>([]);
  const [loading, setLoading] = useState(true);
  const [weeksStatus, setWeeksStatus] = useState<Record<number, "partial" | "full">>({});

  useEffect(() => {
    setYear(new Date().getFullYear());
    setWeek(getCurrentWeek());
    setMounted(true);
  }, []);

  useEffect(() => {
    async function loadData() {
      if (!year || !week) return;
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/reports?year=${year}&week=${week}`);
        const data = await res.json();
        if (res.ok) { setReports(data.reports || []); setSubmissionStatus(data.submissionStatus || []); }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    if (mounted) loadData();
  }, [year, week, mounted]);

  useEffect(() => {
    async function loadWeeks() {
      if (!year) return;
      try {
        const res = await fetch(`/api/admin/weeks?year=${year}`);
        if (res.ok) setWeeksStatus(await res.json());
      } catch (err) {
        console.error(err);
      }
    }
    if (mounted) loadWeeks();
  }, [year, mounted, week]);

  function exportToExcel() {
    const excelData: any[] = [];
    reports.forEach((report) => {
      const userName = report.user.name || report.user.email;
      report.tasks.forEach((task) => {
        if (task.docType?.toLowerCase().includes("отпуск")) return;

        excelData.push({
          "Сотрудник": userName,
          "Проект": task.projectLabel,
          "Поставил": task.assignedBy || "",
          "Кол-во": task.quantityLabel || task.quantity,
          "Тип документа": task.docType || "—",
          "Примечание": task.note || "",
          "Статус": task.status ? STATUS_LABELS[task.status] : "",
        });
      });
    });
    const ws = XLSX.utils.json_to_sheet(excelData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Неделя ${week}`);
    XLSX.writeFile(wb, `Отчет_неделя_${week}_${year}.xlsx`);
  }

  async function handleWithdraw(reportId: string) {
    if (!confirm("Отозвать отчёт сотрудника для редактирования?")) return;
    try {
      const res = await fetch("/api/reports/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId }),
      });
      if (res.ok) {
        setReports((prev) => prev.filter((r) => r.id !== reportId));
      } else {
        const data = await res.json();
        alert(data.error || "Ошибка при отзыве");
      }
    } catch (err) {
      console.error(err);
    }
  }

  if (!mounted || !year || !week) return null;

  const yearsSelector = (
    <div className="flex items-center gap-1 bg-[#1A1D2B] p-1 rounded-lg border border-[#2C3043] ml-1">
      {[year - 1, year, year + 1].map((y) => (
        <button
          key={y}
          onClick={() => setYear(y)}
          className={`
            px-3 py-1 rounded-md text-xs font-semibold transition-all whitespace-nowrap ${year === y
              ? "bg-[#7700FF] text-white shadow-[0_2_12px_rgba(119,0,255,0.45)]"
              : "text-[#9CA4BA] hover:text-white hover:bg-[#25283B]"
            }`}
        >
          {y}
        </button>
      ))}
    </div>
  );

    return (
    <div className="min-h-view bg-[#0D0E14] text-[#F2F4F8] selection:bg-[#7700FF]/selection:text-white">
      <Header dark afterNav={yearsSelector}  />
      <div className="flex h-[calc(100vh-61px)] overflow-hidden">
        {/* Левая колонка недель */}
        <aside className="w-36 border-r border-[#272B3B] bg-[#13151E] overflow-y-auto shrink-0">
          <div className="p-2.5 space-y-1.5">
            <div className="text-[10px] uppercase tracking-wider text-[#6F7891] font-semibold px-2 py-1">
              Недели {year}
            </div>
            {Array.from({ length: 52 }, (_, i) => i + 1).map((w) => {
              const status = weeksStatus[w];
              const isActive = week === w;
              let btnClass =
                "text-[#9AA4BA] hover:bg-[#1F2333] hover:text-white border border-transparent";
              if (isActive) {
                btnClass =
                  "bg-[#7700FF] text-white font-semibold shadow-[0_4px_14px_rgba(119,0,255,0.4)] border border-[#9A40FF]";
              } else if (status === "full") {
                btnClass =
                  "bg-emerald-500/10 text-emerald-300 font-medium border border-emerald-500/25 hover:bg-emerald-500/20";
              } else if (status === "partial") {
                btnClass =
                  "bg-amber-500/10 text-amber-300 font-medium border border-amber-500/25 hover:bg-amber-500/20";
              }
              return (
                <button
                  key={w}
                  onClick={() => setWeek(w)}
                  className={`w-full text-center py-2 rounded-lg text-xs transition-all ${btnClass}`}
                >
                  Неделя {w}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Основная область отчётов */}
        <main className="flex-1 overflow-y-auto p-6 sm:p-8 bg-[#0D0E14]">
          <div className="max-w-7xl mx-auto w-full">
            <div className="flex justify-between items-center mb-6 gap-4 flex-wrap">
              <div>
                <span className="text-xs uppercase tracking-wider text-[#9D89FF] font-semibold">
                  Контроль деятельности
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-0.5">
                  Свод по отделу - {week} неделя {year} года.
                </h1>
              </div>
              <button
                onClick={exportToExcel}
                disabled={reports.length === 0}
                className="bg-[#1A1D2B] hover:bg-[#25283B] text-[#F2F4F8] border border-[#343A4E] hover:border-[#7700FF] px-4 py-2.5 rounded-xl disabled:opacity-40 flex items-center gap-2 text-sm font-medium shadow-[0_4px_16px_rgba(0,0,0,0.35)] transition-all"
              >
                <span className="text-emerald-400">📥</span> Выгрузить в Excel
              </button>
            </div>

            <div className="flex flex-col xl:flex-row items-start gap-8 w-full">
              <div className="flex-1 min-w-0 w-full">
            {loading ? (
              <div className="w-full bg-[#161822] border border-[#272B3B] rounded-2xl p-12 text-center text-[#9CA4BA] shadow-[0_8px_30px_rgba(0,0,0,0.4)]">
                Загрузка отчётов...
              </div>
            ) : reports.length === 0 ? (
              <div className="bg-[#161822] border border-[#272B3B] rounded-2xl p-12 text-center text-[#9CA4BA] shadow-[0_8px_30px_rgba(0,0,0,0.4)]">
                На эту неделю пока никто не сдал отчёты.
              </div>
            ) : (
              <div className="space-y-5 w-full">
                {reports.map((report) => {
                  const userName = report.user.name || report.user.email;
                  const activeTasks = report.tasks.filter((t) => !t.docType?.toLowerCase().includes("отпуск") && t.status !== "STOPPED");
                  const userTotalTasks = activeTasks.length;
                  const userTotalDocs = activeTasks.reduce((sum, t) => sum + (t.quantity || 0), 0);
                  const userTotalSets = activeTasks.filter((t) => t.quantityLabel === "комплект").reduce((sum, t) => sum + (t.quantity || 1), 0);

                  return (
                    <div
                      key={report.id}
                      className="bg-[#161822] border border-[#272B3B] rounded-2xl overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.45)] transition-all hover:border-[#393F56]"
                    >
                      <div className="bg-[#1D202E] px-5 py-3.5 border-b border-[#272B3B] flex justify-between items-center gap-2 flex-wrap">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-full bg-[#7700FF]/20 border border-[#7700FF]/40 text-[#B9A8FF] flex items-center justify-center font-semibold text-xs">
                            {userName.charAt(0).toUpperCase()}
                          </span>
                          <h2 className="font-semibold text-base text-[#F2F4F8]">
                            {userName}
                          </h2>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs text-[#C4B5FD] bg-[#7700FF]/15 border border-[#7700FF]/35 px-3 py-1 rounded-full font-medium">
                            Задач: <strong className="text-white">{userTotalTasks}</strong> &nbsp;•&nbsp; Документов: <strong className="text-white">{userTotalDocs}</strong>{userTotalSets > 0 && <span className="text-[#A78BFA] ml-1">(в т.ч. компл.: {userTotalSets})</span>}
                          </span>
                          <button
                            onClick={() => handleWithdraw(report.id)}
                            className="text-xs text-amber-300 border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-1 rounded-lg transition-all"
                            title="Вернуть сотруднику в редактирование">
                            Отозвать
                          </button>
                        </div>
                      </div>
                      {report.tasks.length === 0 ? (
                        <div className="p-5 text-sm text-[#9CA4BA]">Задач нет.</div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full table-fixed text-sm">
                            <colgroup><col className="w-[21%]" /><col className="w-[15%]" /><col className="w-[17%]" /><col className="w-[9%]" /><col className="w-[25%]" /><col className="w-[13%]" /></colgroup><thead className="text-xs uppercase tracking-wider text-[#8A93A8] border-b border-[#272B3B] bg-[#191C2B]">
                              <tr>
                                <th className="px-5 py-3 font-medium text-center whitespace-nowrap">Проект</th>
                                <th className="px-4 py-3 font-medium text-center whitespace-nowrap">Поставил</th>
                                <th className="px-4 py-3 font-medium text-center whitespace-nowrap">Тип</th>
                                <th className="px-4 py-3 font-medium text-center whitespace-nowrap">Кол-во</th>
                                <th className="px-4 py-3 font-medium text-center whitespace-nowrap">Примечание</th>
                                <th className="px-5 py-3 font-medium text-center whitespace-nowrap">Статус</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#222635]">
                              {[...report.tasks].sort((a, b) => ((a.status && STATUS_ORDER[a.status]) || 99) - ((b.status && STATUS_ORDER[b.status]) || 99)).map((task) => (
                                <tr key={task.id} className={task.status === "STOPPED" ? "opacity-60 bg-red-950/20" : "hover:bg-[#1C1929] transition-colors"}>
                                  <td className="px-5 py-3 font-medium text-[#F2F4F8] whitespace-normal break-words">{task.projectLabel}</td>
                                  <td className="px-4 py-3 text-[#9CA4BA] text-center whitespace-normal break-words">{task.assignedBy || "—"}</td>
                                  <td className="px-4 py-3 text-[#D5DEE3] whitespace-normal break-words">{task.docType || "—"}</td>
                                  <td className="px-4 py-3 font-semibold text-[#F2F4F8] text-center whitespace-nowrap">{task.quantityLabel || task.quantity}</td>
                                  <td className="px-4 py-3 text-[#9CA4BA] whitespace-normal break-words">{task.note}</td>
                                  <td className="px-4 py-3 text-center whitespace-nowrap">
                                    {task.status ? (
                                      <span className={"inline-block px-2.5 py-1 rounded-md text-xs font-medium border whitespace-nowrap " + (task.status === "DONE" ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" : task.status === "STOPPED" ? "bg-red-500/15 text-red-300 border-red-500/30" : "bg-[#7700FF]/20 text-[#C4B5FD] border-[#7700FF]/40")}>{STATUS_LABELS[task.status] || task.status}</span>
                                    ) : <span className="text-[#6F7891]">—</span>}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
                      </div>
              {!loading && submissionStatus.length > 0 && (
                <div className="w-full xl:w-72 shrink-0 xl:sticky xl:top-2">
                  <div className="text-xs uppercase tracking-wider text-[#8A93A8] font-semibold mb-3 px-1">
                    Статус сдачи ({submissionStatus.filter((x) => x.submitted).length}/{submissionStatus.length})
                  </div>
                  <div className="space-y-2">
                    {submissionStatus.map((emp) => (
                      <div key={emp.id} className="flex items-center justify-between gap-3 px-2 py-1.5 rounded-lg hover:bg-[#161822]/80 transition-colors">
                        <span className="text-sm text-[#E2E8F0] truncate" title={emp.name}>{emp.name}</span>
                        <span className={"shrink-0 px-2.5 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap " + (emp.submitted ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" : "bg-red-500/15 text-red-300 border-red-500/30")}>
                          {emp.submitted ? "Сдан" : "Не сдан"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
        </main>
      </div>
    </div>
  );
}
