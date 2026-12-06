"use client";

import { useState } from "react";
import Header from "@/app/components/Header";
import * as XLSX from "xlsx";

export default function ImportPage() {
  const [year, setYear] = useState("2025");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: "binary" });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      
      const data = XLSX.utils.sheet_to_json(ws);

      const rows = data.map((row: any) => {
        const getValue = (possibleNames: string[]) => {
          const keys = Object.keys(row);
          for (const name of possibleNames) {
            const foundKey = keys.find(k => k.toLowerCase().trim().includes(name.toLowerCase()));
            if (foundKey) return row[foundKey];
          }
          return "";
        };

        return {
          week: getValue(["недел", "week"]),
          userName: getValue(["фио", "исполн", "name", "user", "сотрудник"]),
          project: getValue(["проект", "project", "шифр"]),
          assignedBy: getValue(["поставил", "assigned"]), // НОВОЕ
          quantity: getValue(["кол-во", "колво", "количест", "quantity", "документ"]),
          docType: getValue(["вид", "тип", "doc", "type"]),
          note: getValue(["коммент", "примеч", "note", "comment"]),
          status: getValue(["статус", "status"]),
        };
      }).filter((r: any) => r.week && r.userName); 

      setPreview(rows.slice(0, 10)); 
      (window as any).allImportData = rows; 
    };
    reader.readAsBinaryString(f);
  }

  async function handleImport() {
    if (!(window as any).allImportData) return;
    setLoading(true);

    try {
      const res = await fetch("/api/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rows: (window as any).allImportData,
          year: Number(year),
        }),
      });

      if (res.ok) {
        setSuccess(true);
      } else {
        alert("Ошибка при импорте");
      }
    } catch (err) {
      console.error(err);
      alert("Ошибка сети");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="min-h-screen bg-[#0D0E14] text-[#F2F4F8]"><Header dark />
      <div className="max-w-5xl mx-auto p-6">
        <h1 className="text-2xl font-bold mb-6">Импорт данных из Excel</h1>

        {success ? (
          <div className="bg-[#161822] border border-emerald-500/35 rounded-2xl p-6 text-center shadow-[0_8px_32px_rgba(0,0,0,0.45)]">
            <h2 className="text-xl font-bold text-emerald-300 mb-2">Импорт завершен!</h2>
            <p className="text-[#CBD5E1] mb-4">Данные успешно загружены в базу.</p>
            <a href="/admin" className="inline-block bg-[#7700FF] hover:bg-[#8B1FFF] text-white px-5 py-2.5 rounded-xl font-medium shadow-[0_4px_16px_rgba(119,0,255,0.35)] transition-all">Перейти к сводам</a>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-[#161822] border border-[#272B3B] p-5 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.45)] space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">За какой год эти данные?</label>
                <input type="number" value={year} onChange={(e) => setYear(e.target.value)} className="bg-[#10121B] border border-[#2E3446] focus:border-[#7700FF] rounded-lg px-3 py-2 w-32 text-white outline-none" />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Выберите Excel-файл (.xlsx)</label>
                <input type="file" accept=".xlsx, .xls" onChange={handleFileChange} className="block w-full text-sm text-[#9CA4BA] file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border file:border-[#7700FF]/40 file:text-sm file:font-medium file:bg-[#7700FF]/15 file:text-[#D6BCFA] hover:file:bg-[#7700FF]/25 file:cursor-pointer" />
              </div>
            </div>

            {preview.length > 0 && (
              <div className="bg-[#161822] border border-[#272B3B] p-5 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.45)]">
                <h2 className="font-semibold mb-2">Предпросмотр (первые 10 строк):</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-[#191C2B] text-xs uppercase tracking-wider text-[#8A93A8]">
                      <tr>
                        <th className="border border-[#272B3B] p-2.5 text-[#E2E8F0]">Нед.</th>
                        <th className="border border-[#272B3B] p-2.5 text-[#E2E8F0]">ФИО</th>
                        <th className="border border-[#272B3B] p-2.5 text-[#E2E8F0]">Проект</th>
                        <th className="border border-[#272B3B] p-2.5 text-[#E2E8F0]">Поставил</th>
                        <th className="border border-[#272B3B] p-2.5 text-[#E2E8F0]">Кол-во</th>
                        <th className="border border-[#272B3B] p-2.5 text-[#E2E8F0]">Тип</th>
                        <th className="border border-[#272B3B] p-2.5 text-[#E2E8F0]">Коммент.</th>
                        <th className="border border-[#272B3B] p-2.5 text-[#E2E8F0]">Статус</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.map((r, i) => (
                        <tr key={i}>
                          <td className="border border-[#272B3B] p-2.5 text-[#E2E8F0]">{r.week}</td>
                          <td className="border border-[#272B3B] p-2.5 text-[#E2E8F0]">{r.userName}</td>
                          <td className="border border-[#272B3B] p-2.5 text-[#E2E8F0]">{r.project}</td>
                          <td className="border border-[#272B3B] p-2.5 text-[#E2E8F0]">{r.assignedBy}</td>
                          <td className="border border-[#272B3B] p-2.5 text-[#E2E8F0]">{r.quantity}</td>
                          <td className="border border-[#272B3B] p-2.5 text-[#E2E8F0]">{r.docType}</td>
                          <td className="border border-[#272B3B] p-2.5 text-[#E2E8F0]">{r.note}</td>
                          <td className="border border-[#272B3B] p-2.5 text-[#E2E8F0]">{r.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button onClick={handleImport} disabled={loading} className="mt-4 w-full bg-[#7700FF] hover:bg-[#8B1FFF] text-white py-2.5 rounded-xl font-medium shadow-[0_4px_16px_rgba(119,0,255,0.35)] transition-all disabled:opacity-50">
                  {loading ? "Импорт..." : "Запустить импорт"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      </div>
    </>
  );
}