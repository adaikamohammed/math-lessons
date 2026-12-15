"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { PendingGrades } from "@/lib/gradeReminders";

const MONTHS = ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const short = (d: string) => `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;

/** تذكير: فرض/اختبار مضى ولم تُدخل علاماته في الكشف */
export function GradeReminder() {
  const [list, setList] = useState<PendingGrades[]>([]);
  useEffect(() => {
    fetch("/api/admin/grade-reminders", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.pending && setList(d.pending))
      .catch(() => {});
  }, []);
  if (!list.length) return null;
  return (
    <div className="space-y-1.5 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs font-bold text-amber-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-black">✍️ علامات تنتظر الإدخال</span>
        <Link href="/admin/grades" className="rounded-lg bg-amber-600 px-3 py-1 font-black text-white hover:bg-amber-700">
          فتح كشف النقاط
        </Link>
      </div>
      {list.map((p) => (
        <div key={p.announcementId}>
          {p.kind === "اختبار" ? "الاختبار" : "الفرض"} ({short(p.date)}، الفصل {p.trimester}):{" "}
          {p.classes.map((c) => (c.total ? `${c.className} — ${c.filled}/${c.total}` : `${c.className} — لا كشف بعد`)).join(" • ")}
        </div>
      ))}
    </div>
  );
}
