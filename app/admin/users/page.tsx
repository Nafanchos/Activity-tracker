"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Header from "@/app/components/Header";
import { ROLE_LABELS } from "@/lib/roles";

type User = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  _count?: { reports: number };
};

export default function UsersPage() {
  const { data: session } = useSession();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Стейты для создания нового сотрудника
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("USER");
  const [saving, setSaving] = useState(false);

  // Стейты для редактирования строки
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editEmail, setEditEmail] = useState("");
  const [editRole, setEditRole] = useState("USER");
  const [showPasswordInput, setShowPasswordInput] = useState(false);
  const [editPassword, setEditPassword] = useState("");
  const [updating, setUpdating] = useState(false);

  async function loadUsers() {
    setLoading(true);
    const res = await fetch("/api/admin/users");
    if (res.ok) {
      const data = await res.json();
      setUsers(data);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role }),
    });

    setSaving(false);

    if (res.ok) {
      setName("");
      setEmail("");
      setPassword("");
      setRole("USER");
      setShowForm(false);
      loadUsers();
    } else {
      const data = await res.json();
      setError(data.error || "Ошибка создания");
    }
  }

  function startEdit(u: User) {
    setEditingId(u.id);
    setEditEmail(u.email);
    setEditRole(u.role);
    setShowPasswordInput(false);
    setEditPassword("");
    setError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setShowPasswordInput(false);
    setEditPassword("");
  }

  async function handleSaveEdit(userId: string) {
    setUpdating(true);
    setError(null);

    const payload: Record<string, string> = {
      id: userId,
      email: editEmail,
      role: editRole,
    };
    if (showPasswordInput && editPassword.trim()) {
      payload.password = editPassword.trim();
    }

    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    setUpdating(false);

    if (res.ok) {
      setEditingId(null);
      setShowPasswordInput(false);
      setEditPassword("");
      loadUsers();
    } else {
      const data = await res.json();
      alert(data.error || "Ошибка сохранения");
    }
  }

  async function handleDelete(u: User) {
    const reportsCount = u._count?.reports ?? 0;
    const warning =
      reportsCount > 0
        ? `Удалить сотрудника "${u.name || u.email}"?\n\nВнимание: у него есть отчёты (${reportsCount} шт.), они также будут удалены из базы.`
        : `Удалить сотрудника "${u.name || u.email}"?`;

    if (!confirm(warning)) return;

    const res = await fetch(`/api/admin/users?id=${encodeURIComponent(u.id)}`, {
      method: "DELETE",
    });

    if (res.ok) {
      if (editingId === u.id) cancelEdit();
      loadUsers();
    } else {
      const data = await res.json();
      alert(data.error || "Ошибка удаления");
    }
  }

  function getRoleBadgeClass(userRole: string) {
    if (userRole === "HEAD") return "bg-purple-100 text-purple-800";
    if (userRole === "ADMIN") return "bg-amber-100 text-amber-800";
    return "bg-blue-100 text-blue-800";
  }

  return (
    <>
      <div className="min-h-screen bg-[#0D0E14] text-[#F2F4F8]"><Header dark />
      <div className="max-w-5xl mx-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Сотрудники отдела</h1>
          <button
            onClick={() => {
              setShowForm(!showForm);
              setError(null);
            }}
            className="bg-[#7700FF] hover:bg-[#8B1FFF] text-white px-4 py-2 rounded-xl font-medium shadow-[0_4px_16px_rgba(119,0,255,0.35)] transition-all"
          >
            {showForm ? "Отмена" : "+ Добавить сотрудника"}
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="bg-[#161822] border border-[#272B3B] p-5 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.45)] mb-6 space-y-4">
            <h2 className="font-semibold text-lg">Новый сотрудник</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">ФИО</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Иванов Иван"
                  className="w-full bg-[#10121B] border border-[#2E3446] focus:border-[#7700FF] rounded-lg px-3 py-2 text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email *</label>
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ivanov"
                  className="w-full bg-[#10121B] border border-[#2E3446] focus:border-[#7700FF] rounded-lg px-3 py-2 text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Роль</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-[#10121B] border border-[#2E3446] focus:border-[#7700FF] rounded-lg px-3 py-2 text-white outline-none"
                >
                  <option value="USER">Сотрудник</option>
                  <option value="HEAD">Руководитель отдела</option>
                  <option value="ADMIN">Администратор</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Пароль *</label>
                <input
                  type="text"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Минимум 6 символов"
                  className="w-full bg-[#10121B] border border-[#2E3446] focus:border-[#7700FF] rounded-lg px-3 py-2 text-white outline-none"
                />
              </div>
            </div>
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700 disabled:opacity-50"
            >
              {saving ? "Создание..." : "Создать аккаунт"}
            </button>
          </form>
        )}

        {loading ? (
          <p className="text-gray-500">Загрузка...</p>
        ) : (
          <div className="bg-[#161822] border border-[#272B3B] rounded-2xl overflow-x-auto shadow-[0_8px_32px_rgba(0,0,0,0.45)]">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#191C2B] border-b border-[#272B3B] text-xs uppercase tracking-wider text-[#8A93A8]">
                <tr>
                  <th className="px-4 py-3 font-medium">ФИО</th>
                  <th className="px-4 py-3 font-medium">Логин</th>
                  <th className="px-4 py-3 font-medium">Роль</th>
                  <th className="px-4 py-3 font-medium text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222635]">
                {users.map((u) => {
                  const isEditing = editingId === u.id;
                  const isSelf = session?.user?.id === u.id;
                     
   const currentRole = (session?.user as any)?.role;
   const currentLogin = (session?.user?.email || "").toLowerCase();
   const canSeeAdmin = currentRole === "ADMIN" || currentLogin === "vkgoryunov";

   if (u.role === "ADMIN" && !canSeeAdmin) {
     return null;
   }
                  return (
                    <tr key={u.id} className={isEditing ? "bg-[#7700FF]/10" : "hover:bg-[#1C1F29]"}>
                      <td className="px-4 py-3 align-top">{u.name || "—"}</td>

                      <td className="px-4 py-3 font-medium align-top">
                        {isEditing ? (
                          <div className="space-y-2">
                            <input
                              type="text"
                              value={editEmail}
                              onChange={(e) => setEditEmail(e.target.value)}
                              className="w-full min-w-[200px] border rounded px-2.5 py-1.5 text-sm bg-[#10121B] text-white border-[#2E3446]"
                              placeholder="Логин"
                            />
                            {showPasswordInput && (
                              <input
                                type="text"
                                value={editPassword}
                                onChange={(e) => setEditPassword(e.target.value)}
                                className="w-full min-w-[200px] border border-amber-300 rounded px-2.5 py-1.5 text-sm bg-[#10121B] text-white border-[#2E3446]"
                                placeholder="Новый пароль (мин. 6 симв.)"
                              />
                            )}
                          </div>
                        ) : (
                          u.email
                        )}
                      </td>

                      <td className="px-4 py-3 align-top">
                        {isEditing ? (
                          <select
                            value={editRole}
                            onChange={(e) => setEditRole(e.target.value)}
                            className="border rounded px-2.5 py-1.5 text-sm bg-[#10121B] text-white border-[#2E3446]"
                          >
                            <option value="USER">Сотрудник</option>
                            <option value="HEAD">Руководитель отдела</option>
                            {canSeeAdmin && <option value="ADMIN">Администратор</option>}
                          </select>
                        ) : (
                          <span className={"px-2 py-1 rounded text-xs font-medium " + getRoleBadgeClass(u.role)}>
                            {ROLE_LABELS[u.role] || u.role}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right align-top whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-2 flex-wrap justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                setShowPasswordInput(!showPasswordInput);
                                setEditPassword("");
                              }}
                              className={
                                "px-2.5 py-1 rounded text-xs font-medium border " +
                                (showPasswordInput
                                  ? "bg-amber-100 text-amber-800 border-amber-300"
                                  : "bg-[#10121B] text-white border-[#2E3446] text-gray-700 border-gray-300 hover:bg-[#1C1F29]")
                              }
                            >
                              {showPasswordInput ? "Скрыть пароль" : "Пароль"}
                            </button>
                            <button
                              type="button"
                              disabled={updating}
                              onClick={() => handleSaveEdit(u.id)}
                              className="bg-green-600 text-white px-3 py-1 rounded text-xs font-medium hover:bg-green-700 disabled:opacity-50"
                            >
                              {updating ? "..." : "Сохранить"}
                            </button>
                            <button
                              type="button"
                              disabled={updating}
                              onClick={cancelEdit}
                              className="border border-gray-300 bg-[#10121B] text-white border-[#2E3446] text-gray-700 px-2.5 py-1 rounded text-xs hover:bg-[#1C1F29]"
                            >
                              Отмена
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => startEdit(u)}
                              className="border border-blue-300 text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded text-xs font-medium"
                            >
                              Редактировать
                            </button>
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => handleDelete(u)}
                              title={isSelf ? "Нельзя удалить свой аккаунт" : "Удалить сотрудника"}
                              className="border border-red-300 text-red-700 bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              Удалить
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      </div>
    </>
  );
}
