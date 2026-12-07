"use client";

import { signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { ReactNode, useState } from "react";
import { isAdminRole, ROLE_LABELS } from "@/lib/roles";

interface HeaderProps {
  beforeBrand?: ReactNode;
  afterNav?: ReactNode;
  beforeUser?: ReactNode;
  afterLogout?: ReactNode;
  transparent?: boolean;
  dark?: boolean;
}

export default function Header({
  beforeBrand,
  afterNav,
  beforeUser,
  afterLogout,
  transparent = false,
  dark = false,
}: HeaderProps) {
  const { data: session } = useSession();
  if (!session?.user) return null;

  const isAdmin = isAdminRole(session.user.role);
  const isRegularUser = session.user.role === "USER";
  const [pwdOpen, setPwdOpen] = useState(false);
  const [curPwd, setCurPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwdLoading(true);
    setPwdMsg(null);
    try {
      const res = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: curPwd, newPassword: newPwd }),
      });
      const data = await res.json();
      if (res.ok) {
        setPwdMsg({ type: "ok", text: "Пароль успешно изменён!" });
        setCurPwd("");
        setNewPwd("");
        setTimeout(() => { setPwdOpen(false); setPwdMsg(null); }, 1200);
      } else {
        setPwdMsg({ type: "err", text: data.error || "Ошибка смены пароля" });
      }
    } catch {
      setPwdMsg({ type: "err", text: "Ошибка сети" });
    } finally {
      setPwdLoading(false);
    }
  }
  const displayName = session.user.name || session.user.email;
  const roleLabel = ROLE_LABELS[session.user.role] || "Сотрудник";

  const baseClasses =
    "w-full px-4 sm:px-6 lg:pp-8 py-3 flex items-center justify-between gap-3 sm:gap-6 flex-wrap";

  const wrapperClasses = transparent
    ? "sticky top-0 z-30"
    : dark
    ? "border-b border-[#272B3B] bg-[#13151E]/95 backdrop-blur-md shadow-[08_4px_20px_rgba(0,0,0,0.45)] sticky top-0 z-30"
    : "border-b border-blue-200 bg-white/90 backdrop-blur-md shadow-sm sticky top-0 z-30";

  const linkClass = transparent
    ? "text-sm text-blue-100 hover:text-white whitespace-nowrap"
    : dark
    ? "text-sm text-[#A1A8BE] hover:text-white transition-colors whitespace-nowrap"
    : "text-sm text-gray-600 hover:text-blue-600 whitespace-nowrap";

  const brandClass = transparent
    ? "font-bold text-lg text-white whitespace-nowrap tracking-widest"
    : dark
    ? "font-bold text-lg text-white whitespace-nowrap tracking-widest flex items-center gap-2"
    : "font-bold text-lg text-blue-900 whitespace-nowrap tracking-widest";

  const nameClass = transparent || dark ? "font-medium text-[#F2F4F8]" : "font-medium text-gray-800";
  const roleClass = transparent
    ? "text-xs text-blue-200"
    : dark
    ? "text-xs text-[#9D89FF]"
    : "text-xs text-gray-500";

  const logoutClass = transparent
    ? "border border-white/40 px-3 py-1.5 rounded hover:bg-white/10 text-white text-sm whitespace-nowrap"
    : dark
    ? "border border-[#343A4E] p-3 py-1.5 rounded-lg hover:bg-[#232736] hover:border-[#7B2CFF] text-[#E4E7F0] text-sm transition-all whitespace-nowrap"
    : "border border-blue-200 px-3 py-1.5 rounded hover:bg-blue-50 text-gray-700 text-sm whitespace-nowrap";

  return (
    <>
    <header className={wrapperClasses}>
      <div className={baseClasses}>
        {/* Левая часть */}
        <div className="flex items-center gap-3 sm:gap-5 flex-wrap">
          {beforeBrand}
          <span className={brandClass}>
            {dark && <span className="w-2 h-2 rounded-full bg-[#7700FF] shadow-[0_0_10px_#7700FF]" />}
            ОРТД
          </span>
          <Link href="/my-reports" className={linkClass}>
            Мои отчеты
          </Link>
          {isAdmin && (
            <Link href="/admin" className={linkClass}>
              Своды отдела
            </Link>
          )}
          {isAdmin && (
            <Link href="/admin/import" className={linkClass}>
              Импорт
            </Link>
          )}
          {afterNav}
        </div>

        {/* Правая часть */}
        <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
          {beforeUser}
          {isRegularUser && (
            <button
              type="button"
              onClick={() => { setPwdOpen(true); setPwdMsg(null); }}
              className="border border-[#7700FF]/50 bg-[#7700FF]/15 hover:bg-[#7700FF] text-[#D6BCFA] hover:text-white px-3 py-1.5 rounded-lg text-sm transition-all whitespace-nowrap"
            >
              Сменить пароль
            </button>
          )}
          {isAdmin && (
            <Link href="/admin/users" className={linkClass}>
              Сотрудники
            </Link>
          )}
          <div className="text-sm leading-tight text-right">
            <div className={nameClass}>{displayName}</div>
            <div className={roleClass}>{roleLabel}</div>
          </div>
          <button
            onClick={async () => { await signOut({ redirect: false }); window.location.href = "/login"; }}
            className={logoutClass}
          >
            Выйти
          </button>
          {isAdmin && (
            <Link
              href="/admin/dashboard"
              className="border border-[#7700FF]/60 bg-[#7700FF]/15 hover:bg-[#7700FF] text-[#E9D8FD] hover:text-white px-4 py-1.5 rounded-lg text-sm font-medium shadow-[0_0_16px_rgba(119,0,255,0.25)] hover:shadow-[0_0_20px_rgba(119,0,255,0.5)] transition-all whitespace-nowrap"
            >
              Дашборд
            </Link>
          )}
          {isAdmin && (
            <Link
              href="/admin/dashboard"
              className="border border-[#7700FF]/60 bg-[#7700FF]/15 hover:bg-[#7700FF] text-[#E9D8FD] hover:text-white px-4 py-1.5 rounded-lg text-sm font-medium shadow-[0_0_16px_rgba(119,0,255,0.25)] hover:shadow-[0_0_20px_rgba(119,0,255,0.5)] transition-all whitespace-nowrap"
            >
              Дашборд
            </Link>
          )}
          {afterLogout}
        </div>
      </div>
    </header>
      {pwdOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form onSubmit={handleChangePassword} className="bg-[#161822] border border-[#272B3B] rounded-2xl p-6 w-full max-w-sm shadow-[0_16px_48px_rgba(0,0,0,0.65)] space-y-4 text-[#F2F4F8]">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold">Смена пароля</h3>
              <button type="button" onClick={() => setPwdOpen(false)} className="text-[#8A93A8] hover:text-white text-lg">✕</button>
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#8A93A8] mb-1">Текущий пароль</label>
              <input type="password" required value={curPwd} onChange={(e) => setCurPwd(e.target.value)} className="w-full bg-[#10121B] border border-[#2E3446] focus:border-[#7700FF] rounded-lg px-3 py-2 text-white outline-none" />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#8A93A8] mb-1">Новый пароль (мин. 6 символов)</label>
              <input type="password" required minLength={6} value={newPwd} onChange={(e) => setNewPwd(e.target.value)} className="w-full bg-[#10121B] border border-[#2E3446] focus:border-[#7700FF] rounded-lg px-3 py-2 text-white outline-none" />
            </div>
            {pwdMsg && (
              <p className={`text-sm px-3 py-2 rounded-lg ${pwdMsg.type === "ok" ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30" : "bg-red-500/15 text-red-300 border border-red-500/30"}`}>
                {pwdMsg.text}
              </p>
            )}
            <div className="flex gap-2 pt-1">
              <button type="submit" disabled={pwdLoading} className="flex-1 bg-[#7700FF] hover:bg-[#8B1FFF] text-white py-2 rounded-xl font-medium shadow-[0_4px_16px_rgba(119,0,255,0.35)] disabled:opacity-50">
                {pwdLoading ? "Сохранение..." : "Сохранить"}
              </button>
              <button type="button" onClick={() => setPwdOpen(false)} className="px-4 py-2 rounded-xl border border-[#2E3446] text-[#9CA4BA] hover:text-white">
                Отмена
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
