"use client";

import { signOut, useSession } from "next-auth/react";
import Link from "next/link";

export default function Header() {
  const { data: session } = useSession();
  
  if (!session?.user) return null;

  return (
    <header className="border-b bg-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center">
        <div className="flex items-center gap-6">
          <span className="font-bold text-lg text-blue-900">
            ОРТД
          </span>
          
          <div className="flex items-center gap-4">
            {session.user.role === "ADMIN" && (
              <>
                <Link href="/admin" className="text-sm text-gray-600 hover:text-blue-600 font-medium">
                  📊 Своды отдела
                </Link>
                <Link href="/admin/summary" className="text-sm text-gray-600 hover:text-blue-600 font-medium">
                  📈 За год
                </Link>
                <Link href="/admin/users" className="text-sm text-gray-600 hover:text-blue-600 font-medium">
                  👥 Сотрудники
                </Link>
                {/* ВОТ ЭТА ССЫЛКА НА ИМПОРТ */}
                <Link href="/admin/import" className="text-sm text-gray-600 hover:text-blue-600 font-medium">
                  📥 Импорт
                </Link>
              </>
            )}
            <Link href="/my-reports" className="text-sm text-gray-600 hover:text-blue-600">
              📝 Мои отчёты
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm">
          <div className="text-right">
            <div className="font-medium">{session.user.name || session.user.email}</div>
            <div className="text-xs text-gray-500">
              {session.user.role === "ADMIN" ? "Руководитель" : "Сотрудник"}
            </div>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="border px-3 py-1.5 rounded hover:bg-gray-50 text-gray-700"
          >
            Выйти
          </button>
        </div>
      </div>
    </header>
  );
}