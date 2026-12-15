"use client";

import { useEffect, useState } from "react";
import { maskStudentName, type PublicPrivacy } from "@/lib/privacy";

/** مفتاح إخفاء ألقاب التلاميذ في صفحة عامة (الاستدعاءات أو لوحة الشرف) */
export function PrivacyToggle({ field, sample }: { field: "maskSummons" | "maskHonors"; sample?: string }) {
  const [p, setP] = useState<PublicPrivacy | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/privacy", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setP(d))
      .catch(() => {});
  }, []);

  if (!p) return null;
  const on = p[field];
  const example = sample || "بن علي يوسف";

  const toggle = async () => {
    setBusy(true);
    try {
      const r = await fetch("/api/admin/privacy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: !on }),
      });
      if (r.ok) setP(await r.json());
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 text-xs font-bold ${on ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
      <span>
        {on ? "🔒 الزوار يرون الاسم وأول حرف من اللقب فقط" : "⚠️ الزوار يرون الاسم الكامل"} — مثال: «{on ? maskStudentName(example) : example}». أنت ترى الأسماء كاملة دائماً.
      </span>
      <button
        type="button"
        disabled={busy}
        onClick={toggle}
        className={`rounded-lg px-3 py-1.5 font-black text-white disabled:opacity-50 ${on ? "bg-slate-600 hover:bg-slate-700" : "bg-emerald-700 hover:bg-emerald-800"}`}
      >
        {on ? "إظهار الاسم الكامل" : "إخفاء الألقاب"}
      </button>
    </div>
  );
}
