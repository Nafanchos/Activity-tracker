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
      
      // Читаем как объекты, где ключи - это заголовки из первой строки
      const data = XLSX.utils.sheet_to_json(ws);

      const rows = data.map((row: any) => {
        // Умная функция: ищет значение по частичному совпадению заголовка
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
          quantity: getValue(["кол-во", "колво", "количест", "quantity", "документ"]),
          docType: getValue(["вид", "тип", "doc", "type"]),
          note: getValue(["коммент", "примеч", "note", "comment"]),
          status: getValue(["статус", "status"]),
        };
      }).filter((r: any) => r.week && r.userName); // Фильтруем пустые строки

      setPreview(rows.slice(0, 10)); // Показываем первые 10 строк
      (window as any).allImportData = rows; // Сохраняем всё для импорта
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
      <Header />
      <div className="max-w-4xl mx-auto p-6">
        <h1 className="text-2xl font-bold mb-6">Импорт данных из Excel</h1>

        {success ? (
          <div className="bg-green-50 border border-green-200 rounded p-6 text-center">
            <h2 className="text-xl font-bold text-green-800 mb-2">Импорт завершен!</h2>
            <p className="text-green-700 mb-4">Данные успешно загружены в базу.</p>
            <a href="/admin" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Перейти к сводам</a>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white border p-4 rounded-lg shadow-sm space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">За какой год эти данные?</label>
                <input type="number" value={year} onChange={(e) => setYear(e.target.value)} className="border rounded px-3 py-2 w-32" />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Выберите Excel-файл (.xlsx)</label>
                <input type="file" accept=".xlsx, .xls" onChange={handleFileChange} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
              </div>
              
              <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded">
                <strong>Важно:</strong> Первая строка в Excel должна содержать заголовки (Неделя, ФИО, Проект и т.д.). Программа сама найдет нужные колонки.
              </div>
            </div>

            {preview.length > 0 && (
              <div className="bg-white border p-4 rounded-lg shadow-sm">
                <h2 className="font-semibold mb-2">Предпросмотр (первые 10 строк):</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="border p-2">Нед.</th>
                        <th className="border p-2">ФИО</th>
                        <th className="border p-2">Проект</th>
                        <th className="border p-2">Кол-во</th>
                        <th className="border p-2">Тип</th>
                        <th className="border p-2">Коммент.</th>
                        <th className="border p-2">Статус</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.map((r, i) => (
                        <tr key={i}>
                          <td className="border p-2">{r.week}</td>
                          <td className="border p-2">{r.userName}</td>
                          <td className="border p-2">{r.project}</td>
                          <td className="border p-2">{r.quantity}</td>
                          <td className="border p-2">{r.docType}</td>
                          <td className="border p-2">{r.note}</td>
                          <td className="border p-2">{r.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button onClick={handleImport} disabled={loading} className="mt-4 w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-50">
                  {loading ? "Импорт..." : "Запустить импорт"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}