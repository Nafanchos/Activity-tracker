"use client";

import { useEffect, useState } from "react";
import Header from "@/app/components/Header";
import * as XLSX from "xlsx";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from "recharts";

type TaskRow = {
  id: string;
  projectLabel: string;
  docType: string | null;
  quantity: number;
  note: string;
  status: "IN_PROGRESS" | "DONE" | "STOPPED";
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

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];

function getCurrentWeek() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + 3 - ((date.getDay() + 6) % 7));
  const week1 = new Date(date.getFullYear(), 0, 4);
  return 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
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
      } catch (err) { console.error(err); } finally { setLoading(false); }
    }
    if (mounted) loadData();
  }, [year, week, mounted]);

  useEffect(() => {
    async function loadWeeks() {
      if (!year) return;
      try {
        const res = await fetch(`/api/admin/weeks?year=${year}`);
        if (res.ok) setWeeksStatus(await res.json());
      } catch (err) { console.error(err); }
    }
    if (mounted) loadWeeks();
  }, [year, mounted, week]); 

  function exportToExcel() {
    const excelData: any[] = [];
    reports.forEach((report) => {
      const userName = report.user.name || report.user.email;
      report.tasks.forEach((task) => {
        excelData.push({
          "Сотрудник": userName,
          "Проект": task.projectLabel,
          "Тип документа": task.docType || "—",
          "Кол-во": task.quantity,
          "Примечание": task.note || "",
          "Статус": STATUS_LABELS[task.status] || task.status,
        });
      });
    });
    const ws = XLSX.utils.json_to_sheet(excelData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Неделя ${week}`);
    XLSX.writeFile(wb, `Отчет_неделя_${week}_${year}.xlsx`);
  }

  const statusStats = { DONE: 0, IN_PROGRESS: 0, STOPPED: 0 };
  const docTypeStats: Record<string, number> = {};
  const projectStats: Record<string, number> = {};

  reports.forEach(report => {
    report.tasks.forEach(task => {
      statusStats[task.status] += task.quantity;
      const typeName = task.docType || "Не указан";
      docTypeStats[typeName] = (docTypeStats[typeName] || 0) + task.quantity;
      const projName = task.projectLabel || "Без проекта";
      projectStats[projName] = (projectStats[projName] || 0) + task.quantity;
    });
  });

  const statusChartData = [
    { name: "Сделано", value: statusStats.DONE },
    { name: "В работе", value: statusStats.IN_PROGRESS },
    { name: "Стоп", value: statusStats.STOPPED },
  ].filter(d => d.value > 0);

  const docTypeChartData = Object.entries(docTypeStats).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  const projectChartData = Object.entries(projectStats).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);

  if (!mounted || !year || !week) return null;

  return (
    <>
      <Header />
      <div className="flex flex-col h-[calc(100vh-64px)]">
        <div className="border-b bg-white flex px-4 py-2 gap-2">
          {[year - 1, year, year + 1].map((y) => (
            <button key={y} onClick={() => setYear(y)} className={`px-4 py-1.5 rounded text-sm font-medium ${year === y ? "bg-blue-100 text-blue-800" : "hover:bg-gray-100 text-gray-600"}`}>{y}</button>
          ))}
        </div>

        <div className="flex flex-1 overflow-hidden">
          <aside className="w-24 border-r bg-gray-50 overflow-y-auto shrink-0">
            <div className="p-2 space-y-1">
              {Array.from({ length: 52 }, (_, i) => i + 1).map((w) => {
                const status = weeksStatus[w];
                const isActive = week === w;
                let btnClass = "hover:bg-gray-200 text-gray-700";
                if (isActive) btnClass = "bg-blue-600 text-white font-medium shadow-sm";
                else if (status === "full") btnClass = "bg-green-100 text-green-800 font-medium border border-green-200";
                else if (status === "partial") btnClass = "bg-orange-100 text-orange-800 font-medium border border-orange-200";
                return <button key={w} onClick={() => setWeek(w)} className={`w-full text-center py-2 rounded text-sm transition-colors ${btnClass}`}>Нед. {w}</button>;
              })}
            </div>
          </aside>

          <main className="flex-1 overflow-y-auto p-6 bg-gray-50">
            <div className="max-w-6xl mx-auto">
              <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Свод по отделу: {week} неделя {year} года</h1>
                <button onClick={exportToExcel} disabled={reports.length === 0} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50 flex items-center gap-2 shadow-sm"><span>📥</span> В Excel</button>
              </div>

              {loading ? (
                <p className="text-gray-500">Загрузка...</p>
              ) : reports.length === 0 ? (
                <div className="bg-white border rounded p-8 text-center text-gray-500 shadow-sm">На эту неделю пока никто не сдал отчёты.</div>
              ) : (
                <div className="space-y-6">
                  {reports.map((report) => {
                    const userName = report.user.name || report.user.email;
                    const userTotalDocs = report.tasks.reduce((sum, t) => sum + t.quantity, 0);
                    return (
                      <div key={report.id} className="bg-white border rounded-lg overflow-hidden shadow-sm">
                        <div className="bg-blue-50 px-4 py-3 border-b flex justify-between items-center">
                          <h2 className="font-semibold text-blue-900">{userName}</h2>
                          <span className="text-sm text-blue-700 bg-blue-100 px-3 py-1 rounded-full font-medium">Всего: {userTotalDocs}</span>
                        </div>
                        {report.tasks.length === 0 ? (
                          <div className="p-4 text-sm text-gray-500">Задач нет.</div>
                        ) : (
                          <table className="w-full text-sm text-left">
                            <thead className="text-gray-500 border-b bg-gray-50">
                              <tr>
                                <th className="px-4 py-2 font-medium">Проект</th>
                                <th className="px-4 py-2 font-medium">Тип</th>
                                <th className="px-4 py-2 font-medium">Кол-во</th>
                                <th className="px-4 py-2 font-medium">Примечание</th>
                                <th className="px-4 py-2 font-medium">Статус</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y">
                              {report.tasks.map((task) => (
                                <tr key={task.id} className={task.status === "STOPPED" ? "opacity-60 bg-red-50" : ""}>
                                  <td className="px-4 py-2 font-medium">{task.projectLabel}</td>
                                  <td className="px-4 py-2">{task.docType || "—"}</td>
                                  <td className="px-4 py-2">{task.quantity}</td>
                                  <td className="px-4 py-2 text-gray-500 max-w-xs truncate">{task.note}</td>
                                  <td className="px-4 py-2">
                                    <span className={`px-2 py-1 rounded text-xs font-medium ${task.status === "DONE" ? "bg-green-100 text-green-800" : task.status === "STOPPED" ? "bg-red-100 text-red-800" : "bg-yellow-100 text-yellow-800"}`}>
                                      {STATUS_LABELS[task.status]}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    );
                  })}

                  <div className="pt-8 border-t mt-8">
                    <h2 className="text-xl font-bold mb-6 text-gray-800">Статистика за неделю</h2>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                      <div className="bg-white border rounded-lg p-4 shadow-sm">
                        <h3 className="font-semibold mb-4 text-center text-gray-700">Выполнение задач</h3>
                        <div className="h-72">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={statusChartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} />
                              <XAxis dataKey="name" />
                              <YAxis />
                              <Tooltip />
                              <Bar dataKey="value" name="Документов" radius={[4, 4, 0, 0]}>
                                {statusChartData.map((entry, index) => {
                                  const color = entry.name === "Сделано" ? "#10b981" : entry.name === "В работе" ? "#f59e0b" : "#ef4444";
                                  return <Cell key={`cell-${index}`} fill={color} />;
                                })}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      <div className="bg-white border rounded-lg p-4 shadow-sm">
                        <h3 className="font-semibold mb-4 text-center text-gray-700">Типы документов</h3>
                        <div className="h-72">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie data={docTypeChartData} cx="50%" cy="50%" outerRadius={60} fill="#8884d8" dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                                {docTypeChartData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                              </Pie>
                              <Tooltip />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>

                    {/* ГРАФИК ПРОЕКТОВ С ДИНАМИЧЕСКОЙ ВЫСОТОЙ */}
                    <div className="bg-white border rounded-lg p-4 shadow-sm">
                      <h3 className="font-semibold mb-4 text-center text-gray-700">Документы по проектам</h3>
                      <div style={{ height: Math.max(300, projectChartData.length * 45) }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={projectChartData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                            <XAxis type="number" />
                            <YAxis dataKey="name" type="category" width={150} tick={{fontSize: 12}} />
                            <Tooltip />
                            <Bar dataKey="value" name="Документов" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </>
  );
}