import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow, isPast, isValid } from "date-fns";
import type { TaskStatus } from "@/types/api.types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getInitials(nameOrEmail?: string | null): string {
  if (!nameOrEmail) return "DH";
  const cleaned = nameOrEmail.trim();
  if (!cleaned) return "DH";
  if (cleaned.includes("@")) {
    return cleaned.slice(0, 2).toUpperCase();
  }
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatShortDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (!isValid(date)) return "—";
  return format(date, "MMM d, yyyy");
}

export function formatRelativeTime(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (!isValid(date)) return "—";
  return formatDistanceToNow(date, { addSuffix: true });
}

export function isTaskOverdue(
  dueDate?: string | null,
  status?: TaskStatus,
): boolean {
  if (!dueDate || status === "DONE") return false;
  const date = new Date(dueDate);
  if (!isValid(date)) return false;
  return isPast(date);
}
