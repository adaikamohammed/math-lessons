"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { BellRing, Copy, X } from "lucide-react";
import type { StudentAlert } from "@/lib/alerts";

// تلاميذ قد يحتاجون متابعة: مؤشرات من التقييم الميداني والنقاط والخصومات
export function AlertsPanel({ onClose }: { onClose: () => void }) {
  const [alerts, setAlerts] = useState<StudentAlert[] | null>(null);
  const [err, setErr] = useState("");
  const [cls, setCls] = useState("all");
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    fetch("/api/admin/alerts", { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "تعذر التحميل");
        setAlerts(d.alerts || []);
      })
      .catch((e: unknown) => setErr(e instanceof Error ? e.message : "تعذر التحميل"));
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const classes = useMemo(
    () => Array.from(new Set((alerts || []).map((a) => a.className).filter(Boolean))).sort(),
    [alerts]
  );
  const shown = useMemo(
    () => (alerts || []).filter((a) => cls === "all" || a.className === cls),
    [alerts, cls]
  );

  const copy = async () => {
    const text = shown.map((a) => `• ${a.studentName} (${a.className}): ${a.reasons.join("، ")}`).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setErr("تعذر النسخ");
    }
  };

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl border border-slate-100">
        <div className="flex items-center justify-between gap-2 p-4 border-b border-slate-100 shrink-0">
          <div>
            <h3 className="font-black text-sm text-slate-900 flex items-center gap-1.5">
              <BellRing className="w-4 h-4 text-amber-600" />
              <span>تلاميذ يحتاجون متابعة {alerts ? `(${alerts.length})` : ""}</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              مؤشرات تقديرية من التقييم الميداني والنقاط والخصومات، لتوجيه انتباهك لا للحكم على التلميذ.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 overflow-y-auto">
          {err && <p className="text-xs font-bold text-red-700 bg-red-50 rounded-xl px-3 py-2">{err}</p>}
          {!alerts && !err && <p className="text-xs text-slate-500">جارٍ التحليل...</p>}

          {alerts && alerts.length === 0 && (
            <p className="text-xs text-center text-emerald-700 font-bold py-6">لا توجد مؤشرات مقلقة حالياً 🎉</p>
          )}

          {alerts && alerts.length > 0 && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <select
                  value={cls}
                  onChange={(e) => setCls(e.target.value)}
                  aria-label="تصفية حسب القسم"
                  className="text-xs font-bold border border-slate-200 rounded-xl px-2 py-1.5 bg-white"
                >
                  <option value="all">كل الأقسام</option>
                  {classes.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={copy}
                  className="flex items-center gap-1 text-[11px] font-black text-indigo-700 hover:text-indigo-900"
                >
                  <Copy className="w-3.5 h-3.5" /> {copied ? "تم النسخ ✓" : "نسخ القائمة"}
                </button>
              </div>

              <ul className="space-y-2">
                {shown.map((a) => (
                  <li key={a.studentName + a.className} className="rounded-xl border border-amber-100 bg-amber-50/40 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-900">{a.studentName}</span>
                      <span className="text-[10px] font-bold text-slate-500">{a.className}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {a.reasons.map((r) => (
                        <span key={r} className="text-[11px] font-bold text-amber-800 bg-white border border-amber-200 rounded-md px-1.5 py-0.5">
                          {r}
                        </span>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
