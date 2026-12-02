export const ADMIN_ROLES = ["ADMIN", "HEAD"] as const;

export function isAdminRole(role?: string | null): boolean {
  return role === "ADMIN" || role === "HEAD";
}

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Администратор",
  HEAD: "Руководитель отдела",
  USER: "Сотрудник",
};