"use client";

import { signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { ReactNode } from "react";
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
          {afterLogout}
        </div>
      </div>
    </header>
  );
}
