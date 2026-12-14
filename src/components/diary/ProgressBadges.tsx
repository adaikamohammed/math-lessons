"use client";

import { statusText, type ClassProgress } from "@/lib/progression";
import { ClassBadge } from "./shared";

export const STATUS_TONE: Record<ClassProgress["status"], string> = {
  ahead: "bg-sky-100 text-sky-800 ring-sky-200",
  on_time: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  behind: "bg-rose-100 text-rose-800 ring-rose-200",
  unknown: "bg-slate-100 text-slate-600 ring-slate-200",
};

/** شارة الفوج وحالته مقارنة بالتدرج */
export function ProgressChip({ p, compact }: { p: ClassProgress; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <ClassBadge className={p.className} small={compact} />
      <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ring-1 ${STATUS_TONE[p.status]}`}>{statusText(p)}</span>
    </span>
  );
}
