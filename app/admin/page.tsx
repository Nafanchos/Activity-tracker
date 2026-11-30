"use client";

import { useEffect, useState } from "react";
import Header from "@/app/components/Header";
import * as XLSX from "xlsx";
import Link from "next/link";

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
        if (res.ok) setReports(data.reports || []);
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

  return (
    <>
      <Header />
      <div className="flex flex-col h-[calc(100vh-64px)]">
        <div className="border-b bg-white flex justify-between items-center px-4 py-2">
          <div className="flex gap-2">
            {[year - 1, year, year + 1].map((y) => (
              <button
                key={y}
                onClick={() => setYear(y)}
                className={`px-4 py-1.5 rounded text-sm font-medium ${
                  year === y
                    ? "bg-blue-100 text-blue-800"
                    : "hover:bg-gray-100 text-gray-600"
                }`}
              >
                {y}
              </button>
            ))}
          </div>
          <Link
            href="/admin/dashboard"
            className="bg-blue-600 text-white px-4 py-1.5 rounded hover:bg-blue-700 text-sm font-medium shadow-sm flex items-center gap-2"
          >
            📊 На дашборд
          </Link>
        </div>

        <div className="flex flex-1 overflow-hidden">
          <aside className="w-24 border-r bg-gray-50 overflow-y-auto shrink-0">
            <div className="p-2 space-y-1">
              {Array.from({ length: 52 }, (_, i) => i + 1).map((w) => {
                const status = weeksStatus[w];
                const isActive = week === w;
                let btnClass = "hover:bg-gray-200 text-gray-700";
                if (isActive) btnClass = "bg-blue-600 text-white font-medium shadow-sm";
                else if (status === "full")
                  btnClass =
                    "bg-green-100 text-green-800 font-medium border border-green-200";
                else if (status === "partial")
                  btnClass =
                    "bg-orange-100 text-orange-800 font-medium border border-orange-200";
                return (
                  <button
                    key={w}
                    onClick={() => setWeek(w)}
                    className={`w-full text-center py-2 rounded text-sm transition-colors ${btnClass}`}
                  >
                    Нед. {w}
                  </button>
                );
              })}
            </div>
          </aside>

          <main className="flex-1 overflow-y-auto p-6 bg-gray-50">
            <div className="max-w-6xl mx-auto">
              <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">
                  Свод по отделу: {week} неделя {year} года
                </h1>
                <button
                  onClick={exportToExcel}
                  disabled={reports.length === 0}
                  className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50 flex items-center gap-2 shadow-sm"
                >
                  <span>📥</span> В Excel
                </button>
              </div>

              {loading ? (
                <p className="text-gray-500">Загрузка...</p>
              ) : reports.length === 0 ? (
                <div className="bg-white border rounded p-8 text-center text-gray-500 shadow-sm">
                  На эту неделю пока никто не сдал отчёты.
                </div>
              ) : (
                <div className="space-y-6">
                  {reports.map((report) => {
                    const userName = report.user.name || report.user.email;
                    const validTasks = report.tasks.filter(
                      (t) => !t.docType?.toLowerCase().includes("отпуск")
                    );
                    const userTotalDocs = validTasks.reduce(
                      (sum, t) => sum + (t.quantity || 0),
                      0
                    );

                    return (
                      <div
                        key={report.id}
                        className="bg-white border rounded-lg overflow-hidden shadow-sm"
                      >
                        <div className="bg-blue-50 px-4 py-3 border-b flex justify-between items-center gap-2 flex-wrap">
                          <h2 className="font-semibold text-blue-900">{userName}</h2>
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-blue-700 bg-blue-100 px-3 py-1 rounded-full font-medium">
                              Документов: {userTotalDocs}
                            </span>
                            <button
                              onClick={() => handleWithdraw(report.id)}
                              className="text-xs text-orange-700 border border-orange-300 bg-orange-50 hover:bg-orange-100 px-2.5 py-1 rounded"
                              title="Вернуть сотруднику в редактирование"
                            >
                              Отозвать
                            </button>
                          </div>
                        </div>
                        {report.tasks.length === 0 ? (
                          <div className="p-4 text-sm text-gray-500">Задач нет.</div>
                        ) : (
                          <table className="w-full text-sm text-left">
                            <thead className="text-gray-500 border-b bg-gray-50">
                              <tr>
                                <th className="px-4 py-2 font-medium">Проект</th>
                                <th className="px-4 py-2 font-medium">Поставил</th>
                                <th className="px-4 py-2 font-medium">Тип</th>
                                <th className="px-4 py-2 font-medium">Кол-во</th>
                                <th className="px-4 py-2 font-medium">Примечание</th>
                                <th className="px-4 py-2 font-medium">Статус</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y">
                              {report.tasks.map((task) => (
                                <tr
                                  key={task.id}
                                  className={
                                    task.status === "STOPPED"
                                      ? "opacity-60 bg-red-50"
                                      : ""
                                  }
                                >
                                  <td className="px-4 py-2 font-medium">
                                    {task.projectLabel}
                                  </td>
                                  <td className="px-4 py-2 text-gray-500">
                                    {task.assignedBy || "—"}
                                  </td>
                                  <td className="px-4 py-2">{task.docType || "—"}</td>
                                  <td className="px-4 py-2">
                                    {task.quantityLabel || task.quantity}
                                  </td>
                                  <td className="px-4 py-2 text-gray-500 max-w-xs truncate">
                                    {task.note}
                                  </td>
                                  <td className="px-4 py-2">
                                    {task.status ? (
                                      <span
                                        className={`px-2 py-1 rounded text-xs font-medium ${
                                          task.status === "DONE"
                                            ? "bg-green-100 text-green-800"
                                            : task.status === "STOPPED"
                                            ? "bg-red-100 text-red-800"
                                            : "bg-yellow-100 text-yellow-800"
                                        }`}
                                      >
                                        {STATUS_LABELS[task.status]}
                                      </span>
                                    ) : (
                                      "—"
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </>
  );
}