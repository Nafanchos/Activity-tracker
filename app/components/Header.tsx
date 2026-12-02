"use client";

import { signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { ReactNode } from "react";
import { isAdminRole, ROLE_LABELS } from "@/lib/roles";

interface HeaderProps {
  beforeBrand?: ReactNode;
  beforeUser?: ReactNode;
  transparent?: boolean;
}

export default function Header({ beforeBrand, beforeUser, transparent = false }: HeaderProps) {
  const { data: session } = useSession();
  if (!session?.user) return null;

  const isAdmin = isAdminRole(session.user.role);
  const displayName = session.user.name || session.user.email;
  const roleLabel = ROLE_LABELS[session.user.role] || "Сотрудник";

  const baseClasses = transparent
    ? "w-full px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3 sm:gap-6 flex-wrap"
    : "w-full px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3 sm:gap-6 flex-wrap";

  const wrapperClasses = transparent
    ? "sticky top-0 z-30"
    : "border-b border-blue-200 bg-white/90 backdrop-blur-md shadow-sm sticky top-0 z-30";

  const linkClass = transparent
    ? "text-sm text-blue-100 hover:text-white whitespace-nowrap"
    : "text-sm text-gray-600 hover:text-blue-600 whitespace-nowrap";

  const brandClass = transparent
    ? "font-bold text-lg text-white whitespace-nowrap tracking-widest"
    : "font-bold text-lg text-blue-900 whitespace-nowrap tracking-widest";

  const nameClass = transparent ? "font-medium text-white" : "font-medium text-gray-800";
  const roleClass = transparent ? "text-xs text-blue-200" : "text-xs text-gray-500";

  const logoutClass = transparent
    ? "border border-white/40 px-3 py-1.5 rounded hover:bg-white/10 text-white text-sm whitespace-nowrap"
    : "border border-blue-200 px-3 py-1.5 rounded hover:bg-blue-50 text-gray-700 text-sm whitespace-nowrap";

  return (
    <header className={wrapperClasses}>
      <div className={baseClasses}>
        {/* Левая часть */}
        <div className="flex items-center gap-3 sm:gap-5 flex-wrap">
          {beforeBrand}
          <span className={brandClass}>ОРТД</span>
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
            onClick={() => signOut({ callbackUrl: "/login" })}
            className={logoutClass}
          >
            Выйти
          </button>
        </div>
      </div>
    </header>
  );
}