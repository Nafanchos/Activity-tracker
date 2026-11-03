"use client";

import { useEffect, useState } from "react";
import Header from "@/app/components/Header";
import Link from "next/link";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];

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
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.employeeStats} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tick={{fontSize: 12}} />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="done" name="Сделано" stackId="a" fill="#10b981" />
                      <Bar dataKey="inProgress" name="В работе" stackId="a" fill="#f59e0b" />
                      <Bar dataKey="stopped" name="Стоп" stackId="a" fill="#ef4444" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white border rounded-lg p-4 shadow-sm">
                <h2 className="font-semibold mb-4 text-center">Распределение по типам</h2>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie 
                        data={data.docTypeStats} 
                        cx="50%" 
                        cy="50%" 
                        labelLine={true} 
                        label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`} 
                        outerRadius={70} 
                        fill="#8884d8" 
                        dataKey="value"
                      >
                        {data.docTypeStats.map((entry: any, index: number) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                      <Legend verticalAlign="bottom" height={36}/>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* ДИНАМИЧЕСКАЯ ВЫСОТА ДЛЯ ГОДОВОГО ГРАФИКА */}
            <div className="bg-white border rounded-lg p-4 shadow-sm">
              <h2 className="font-semibold mb-4">Все проекты по количеству документов</h2>
              <div style={{ height: Math.max(400, data.projectStats.length * 40) }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.projectStats} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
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
        )}
      </div>
    </>
  );
}