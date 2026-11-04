"use client";

import { useEffect, useState } from "react";
import Header from "@/app/components/Header";
import Link from "next/link";
import dynamic from "next/dynamic";

const EmployeeChart = dynamic(() => import("@/app/components/Charts").then(m => m.EmployeeChart), { ssr: false });
const DocTypeChart = dynamic(() => import("@/app/components/Charts").then(m => m.DocTypeChart), { ssr: false });
const ProjectChart = dynamic(() => import("@/app/components/Charts").then(m => m.ProjectChart), { ssr: false });

export default function SummaryPage() {
  const [mounted, setMounted] = useState(false);
  const [year, setYear] = useState<number | null>(null);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setYear(new Date().getFullYear());
    setMounted(true);
  }, []);

  useEffect(() => {
    async function loadData() {
      if (!year) return;
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/summary?year=${year}`);
        const json = await res.json();
        if (res.ok) setData(json);
      } catch (err) { console.error(err); } finally { setLoading(false); }
    }
    if (mounted) loadData();
  }, [year, mounted]);

  if (!mounted || !year) return null;

  return (
    <>
      <Header />
      <div className="max-w-7xl mx-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <Link href="/admin" className="text-sm text-blue-600 hover:underline mb-2 inline-block">← Назад к неделям</Link>
            <h1 className="text-2xl font-bold">Свод за {year} год</h1>
          </div>
          <div className="flex gap-2">
            {[year - 1, year].map(y => (
              <button key={y} onClick={() => setYear(y)} className={`px-4 py-1.5 rounded text-sm font-medium ${year === y ? "bg-blue-100 text-blue-800" : "hover:bg-gray-100 text-gray-600"}`}>{y}</button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="text-gray-500">Сбор статистики...</p>
        ) : !data ? (
          <p className="text-red-500">Ошибка загрузки данных</p>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white border rounded-lg p-6 shadow-sm">
                <p className="text-sm text-gray-500">Всего документов выпущено</p>
                <p className="text-3xl font-bold text-blue-900">{data.totalDocs}</p>
              </div>
              <div className="bg-white border rounded-lg p-6 shadow-sm">
                <p className="text-sm text-gray-500">Всего строк задач</p>
                <p className="text-3xl font-bold text-blue-900">{data.totalTasks}</p>
              </div>
              <div className="bg-white border rounded-lg p-6 shadow-sm">
                <p className="text-sm text-gray-500">Активных сотрудников</p>
                <p className="text-3xl font-bold text-blue-900">{data.employeeStats.length}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border rounded-lg p-4 shadow-sm">
                <h2 className="font-semibold mb-4 text-center">Активность сотрудников</h2>
                <EmployeeChart data={data.employeeStats} />
              </div>

              <div className="bg-white border rounded-lg p-4 shadow-sm">
                <h2 className="font-semibold mb-4 text-center">Распределение по типам</h2>
                <DocTypeChart data={data.docTypeStats} isYearly={true} />
              </div>
            </div>

            <div className="bg-white border rounded-lg p-4 shadow-sm">
              <h2 className="font-semibold mb-4">Все проекты по количеству документов</h2>
              <ProjectChart data={data.projectStats} />
            </div>
          </div>
        )}
      </div>
    </>
  );
}