import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const vnd = (n: number | null | undefined) =>
  n === null || n === undefined ? "—" : new Intl.NumberFormat("vi-VN").format(n) + " đ";

export const fmtDate = (iso?: string | null) =>
  iso ? new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)) : "";

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);

export const ROLE_LABEL: Record<string, string> = { staff: "Nhân viên", lead: "Trưởng phòng", ceo: "Ban Giám đốc", admin: "Quản trị viên" };
export const STATUS_LABEL: Record<string, string> = {
  draft: "Bản nháp", pending_approval: "Chờ duyệt", approved: "Đã duyệt", revision_requested: "Cần sửa", rejected: "Từ chối", pending: "Chờ duyệt",
};
