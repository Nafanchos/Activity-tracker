"use client";

import { useEffect, useState } from "react";
import Header from "@/app/components/Header";

type TaskRow = {
  id?: string;
  projectLabel: string;
  docType: string;
  quantity: number;
  quantityLabel?: string | null;
  note: string;
  status: "IN_PROGRESS" | "DONE" | "STOPPED" | null;
};

type Report = {
  id: string;
  status: string;
  tasks: TaskRow[];
};

const STATUS_OPTIONS = [
  { value: "IN_PROGRESS", label: "В работе", color: "bg-yellow-100 text-yellow-800" },
  { value: "DONE", label: "Сделано", color: "bg-green-100 text-green-800" },
  { value: "STOPPED", label: "Стоп", color: "bg-red-100 text-red-800" },
];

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

export default function MyReportsPage() {
  const [mounted, setMounted] = useState(false);
  const [year, setYear] = useState<number | null>(null);
  const [week, setWeek] = useState<number | null>(null);

  const [report, setReport] = useState<Report | null>(null);
  const [tasks, setTasks] = useState<TaskRow[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [weekStatuses, setWeekStatuses] = useState<Record<number, string>>({});

  const [copyWeek, setCopyWeek] = useState<string>("");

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
        const res = await fetch(`/api/reports?year=${year}&week=${week}`);
        const data = await res.json();

        if (data.report) {
          setReport(data.report);
          setTasks(
            data.report.tasks.map((t: any) => ({
              id: t.id,
              projectLabel: t.projectLabel,
              docType: t.docType || "",
              quantity: t.quantity,
              quantityLabel: t.quantityLabel || null,
              note: t.note || "",
              status: t.status,
            }))
          );
        }
      } catch (err) {
        console.error("Ошибка загрузки", err);
      } finally {
        setLoading(false);
      }
    }
    if (mounted) loadData();
  }, [year, week, mounted]);

  useEffect(() => {
    async function loadStatuses() {
      if (!year) return;
      try {
        const res = await fetch(`/api/reports/status?year=${year}`);
        if (res.ok) setWeekStatuses(await res.json());
      } catch (err) {
        console.error(err);
      }
    }
    if (mounted) loadStatuses();
  }, [year, mounted, week]);

  function addRow() {
    setTasks([
      ...tasks,
      { projectLabel: "", docType: "", quantity: 1, quantityLabel: null, note: "", status: "IN_PROGRESS" },
    ]);
  }

  function removeRow(index: number) {
    setTasks(tasks.filter((_, i) => i !== index));
  }

  function updateTask(index: number, field: keyof TaskRow, value: any) {
    const newTasks = [...tasks];
    newTasks[index] = { ...newTasks[index], [field]: value };
    setTasks(newTasks);
  }

  async function handleCopyTasks(sourceWeekStr: string) {
    const sourceWeek = Number(sourceWeekStr);
    if (!sourceWeek || sourceWeek === week || !year) return;
    if (!confirm(`Скопировать задачи из ${sourceWeek} недели?`)) {
      setCopyWeek("");
      return;
    }

    try {
      const res = await fetch(`/api/reports?year=${year}&week=${sourceWeek}`);
      if (res.ok) {
        const data = await res.json();
        if (data.report && data.report.tasks.length > 0) {
          const copiedTasks = data.report.tasks.map((t: any) => ({
            projectLabel: t.projectLabel,
            docType: t.docType || "",
            quantity: t.quantity,
            quantityLabel: t.quantityLabel || null,
            note: t.note || "",
            status: "IN_PROGRESS" as const,
          }));
          setTasks([...tasks, ...copiedTasks]);
        } else {
          alert("В выбранной неделе нет задач.");
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCopyWeek("");
    }
  }

  async function handleSave() {
    if (!report || !year || !week) return;
    setSaving(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId: report.id, tasks, year, week }),
      });
      if (res.ok) {
        const data = await res.json();
        if (report.id === "new") setReport({ ...report, id: data.newId });
        alert("Черновик сохранён!");
      } else {
        alert("Ошибка при сохранении");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitReport() {
    if (!report || !year || !week) return;
    if (!confirm("Отправить отчёт руководителю?")) return;

    let currentReportId = report.id;
    setSaving(true);
    try {
      const saveRes = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId: currentReportId, tasks, year, week }),
      });
      if (!saveRes.ok) throw new Error("Ошибка сохранения");
      const saveData = await saveRes.json();
      if (currentReportId === "new") {
        currentReportId = saveData.newId;
        setReport({ ...report, id: currentReportId });
      }

      const submitRes = await fetch("/api/reports/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId: currentReportId }),
      });

      if (submitRes.ok) {
        setReport({ ...report, id: currentReportId, status: "SUBMITTED" });
        setWeekStatuses((prev) => ({ ...prev, [week]: "SUBMITTED" }));
        alert("Отчёт успешно отправлен!");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  async function handleWithdraw() {
    if (!report || report.id === "new" || !week) return;
    if (
      !confirm(
        "Отозвать отчёт для редактирования? Он исчезнет из сводной руководителя."
      )
    )
      return;

    setSaving(true);
    try {
      const res = await fetch("/api/reports/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId: report.id }),
      });
      if (res.ok) {
        setReport({ ...report, status: "DRAFT" });
        setWeekStatuses((prev) => ({ ...prev, [week]: "DRAFT" }));
        alert("Отчёт отозван. Теперь его можно редактировать.");
      } else {
        const data = await res.json();
        alert(data.error || "Ошибка при отзыве");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  if (!mounted || !year || !week)
    return (
      <>
        <Header dark />
        <div className="p-8 text-center text-[#6F7891]">Загрузка...</div>
      </>
    );

  const isEditable = report?.status === "DRAFT";
  const canWithdraw = report?.status === "SUBMITTED" && report.id !== "new";

  return (
    <>
      <Header />
      <div className="flex flex-col h-[calc(100vh-64px)]">
        <div className="border-b bg-white flex px-4 py-2 gap-2">
          {[year - 1, year, year + 1].map((y) => (
            <button
              key={y}
              onClick={() => setYear(y)}
              className={`px-4 py-1.5 rounded text-sm font-medium ${
                year === y
                  ? "bg-blue-100 text-blue-800"
                  : "hover:bg-gray-100 text-[#9CA4BA]"
              }`}
            >
              {y}
            </button>
          ))}
        </div>

        <div className="flex flex-1 overflow-hidden">
          <aside className="w-24 border-r bg-gray-50 overflow-y-auto shrink-0">
            <div className="p-2 space-y-1">
              {Array.from({ length: 52 }, (_, i) => i + 1).map((w) => {
                const isSubmitted =
                  weekStatuses[w] === "SUBMITTED" || weekStatuses[w] === "APPROVED";
                const isActive = week === w;
                let btnClass = "hover:bg-gray-200 text-[#CBD5E1]";
                if (isActive) btnClass = "bg-[#7700FF] text-white shadow-[0_2px_10px_rgba(119,0,255,0.35)] font-medium shadow-sm";
                else if (isSubmitted)
                  btnClass =
                    "bg-green-100 text-green-800 font-medium border border-green-200";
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

          <main className="flex-1 overflow-y-auto p-6 bg-white">
            <div className="max-w-6xl mx-auto">
              <div className="flex justify-between items-end mb-6 gap-4 flex-wrap">
                <div>
                  <h1 className="text-2xl font-bold">
                    Отчёт за {week} неделю {year} года
                  </h1>
                  <p className="text-sm text-[#6F7891] mt-1">
                    Статус:{" "}
                    {report?.status === "DRAFT"
                      ? "Черновик"
                      : report?.status === "SUBMITTED"
                      ? "На проверке"
                      : report?.status === "APPROVED"
                      ? "Проверен"
                      : "—"}
                  </p>
                </div>

                <div className="flex gap-2 items-center flex-wrap">
                  {isEditable && (
                    <select
                      value={copyWeek}
                      onChange={(e) => {
                        setCopyWeek(e.target.value);
                        handleCopyTasks(e.target.value);
                      }}
                      className="border border-gray-300 rounded px-3 py-2 text-sm bg-white hover:bg-gray-50 cursor-pointer"
                    >
                      <option value="">Скопировать из...</option>
                      {Array.from({ length: 52 }, (_, i) => i + 1)
                        .filter((w) => w !== week)
                        .map((w) => (
                          <option key={w} value={w}>
                            Нед. {w}
                          </option>
                        ))}
                    </select>
                  )}
                  <button
                    onClick={addRow}
                    disabled={!isEditable}
                    className="border border-blue-600 text-blue-600 px-4 py-2 rounded hover:bg-blue-50 disabled:opacity-50"
                  >
                    + Добавить
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving || loading || !isEditable}
                    className="bg-[#7700FF] text-white shadow-[0_2px_10px_rgba(119,0,255,0.35)] px-6 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
                  >
                    {saving ? "Сохранение..." : "Сохранить"}
                  </button>
                  {isEditable && (
                    <button
                      onClick={handleSubmitReport}
                      disabled={tasks.length === 0 || saving}
                      className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700 disabled:opacity-50"
                    >
                      Отправить
                    </button>
                  )}
                  {canWithdraw && (
                    <button
                      onClick={handleWithdraw}
                      disabled={saving}
                      className="bg-orange-600 text-white px-6 py-2 rounded hover:bg-orange-700 disabled:opacity-50"
                    >
                      {saving ? "Отзыв..." : "Отозвать для редактирования"}
                    </button>
                  )}
                </div>
              </div>

              {loading ? (
                <p className="text-[#6F7891]">Загрузка...</p>
              ) : tasks.length === 0 ? (
                <div className="text-center py-20 border-2 border-dashed rounded-lg">
                  <p className="text-[#6F7891] mb-4">На эту неделю пока нет задач.</p>
                  {isEditable && (
                    <button
                      onClick={addRow}
                      className="text-blue-600 hover:underline"
                    >
                      Добавить первую задачу
                    </button>
                  )}
                </div>
              ) : (
                <div
                  className={`border rounded-lg overflow-hidden ${
                    !isEditable ? "bg-gray-50" : ""
                  }`}
                >
                  <table className="w-full text-sm text-left">
                    <thead className="bg-gray-100 border-b">
                      <tr>
                        <th className="px-3 py-3 font-medium w-1/4">Проект / Шифр</th>
                        <th className="px-3 py-3 font-medium w-40">Тип документа</th>
                        <th className="px-3 py-3 font-medium w-28">Кол-во</th>
                        <th className="px-3 py-3 font-medium">Примечание</th>
                        <th className="px-3 py-3 font-medium w-36">Статус</th>
                        {isEditable && <th className="px-3 py-3 w-10"></th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {tasks.map((task, idx) => (
                        <tr
                          key={idx}
                          className={`hover:bg-gray-100 group ${
                            !isEditable ? "opacity-75" : ""
                          }`}
                        >
                          <td className="p-2">
                            <input
                              type="text"
                              disabled={!isEditable}
                              value={task.projectLabel}
                              onChange={(e) =>
                                updateTask(idx, "projectLabel", e.target.value)
                              }
                              placeholder="Например: ЦОД-001"
                              className="w-full bg-transparent border-none focus:ring-2 focus:ring-blue-500 rounded px-2 py-1 disabled:text-[#9CA4BA]"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              disabled={!isEditable}
                              value={task.docType}
                              onChange={(e) =>
                                updateTask(idx, "docType", e.target.value)
                              }
                              placeholder="Например: РД"
                              className="w-full bg-transparent border-none focus:ring-2 focus:ring-blue-500 rounded px-2 py-1 disabled:text-[#9CA4BA]"
                            />
                          </td>
                          <td className="p-2">
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                disabled={!isEditable}
                                min="0"
                                value={task.quantity}
                                onChange={(e) =>
                                  updateTask(
                                    idx,
                                    "quantity",
                                    parseInt(e.target.value) || 0
                                  )
                                }
                                className="w-full bg-transparent border-none focus:ring-2 focus:ring-blue-500 rounded px-2 py-1 disabled:text-[#9CA4BA]"
                              />
                              {task.quantityLabel && (
                                <span className="text-xs text-[#6F7891] whitespace-nowrap">
                                  {task.quantityLabel}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              disabled={!isEditable}
                              value={task.note}
                              onChange={(e) =>
                                updateTask(idx, "note", e.target.value)
                              }
                              placeholder="..."
                              className="w-full bg-transparent border-none focus:ring-2 focus:ring-blue-500 rounded px-2 py-1 disabled:text-[#9CA4BA]"
                            />
                          </td>
                          <td className="p-2">
                            <select
                              disabled={!isEditable}
                              value={task.status || ""}
                              onChange={(e) =>
                                updateTask(
                                  idx,
                                  "status",
                                  e.target.value === "" ? null : e.target.value
                                )
                              }
                              className={`w-full border-none rounded px-2 py-1 text-xs font-medium focus:ring-2 focus:ring-blue-500 ${
                                task.status
                                  ? STATUS_OPTIONS.find(
                                      (s) => s.value === task.status
                                    )?.color || ""
                                  : "bg-gray-100 text-[#9CA4BA]"
                              } disabled:opacity-80`}
                            >
                              <option value="">—</option>
                              {STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          {isEditable && (
                            <td className="p-2 text-center">
                              <button
                                onClick={() => removeRow(idx)}
                                className="text-gray-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                ✕
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </>
  );
}