"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { DatabaseBackup, History, Loader2, RotateCcw, X } from "lucide-react";
import type { AuditEntry } from "@/lib/audit";

const ACTION_LABEL = { added: "أُضيف", changed: "عُدّل", removed: "حُذف" } as const;
const ACTION_STYLE = {
  added: "text-emerald-700 bg-emerald-50 border-emerald-200",
  changed: "text-amber-700 bg-amber-50 border-amber-200",
  removed: "text-red-700 bg-red-50 border-red-200",
} as const;

const fmt = (iso: string) => {
  try {
    return new Date(iso).toLocaleString("ar-DZ", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return iso;
  }
};

// سجل التعديلات + النسخ الاحتياطية والاستعادة (للأستاذ)
export function HistoryPanel({ onClose, onRestored }: { onClose: () => void; onRestored: () => void }) {
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [backups, setBackups] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [mounted, setMounted] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/history", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "تعذر التحميل");
      setAudit(data.audit || []);
      setBackups(data.backups || []);
    } catch (e: unknown) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "تعذر التحميل" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    load();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [load]);

  const backupNow = async () => {
    setBusy("backup");
    setMsg(null);
    try {
      const res = await fetch("/api/cron/backup", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "تعذر إنشاء النسخة");
      setMsg({ ok: true, text: `تم إنشاء نسخة احتياطية (${data.lessons} درساً، ${data.students} تلميذاً)` });
      await load();
    } catch (e: unknown) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "تعذر إنشاء النسخة" });
    } finally {
      setBusy("");
    }
  };

  const restore = async (name: string) => {
    if (!window.confirm(`استعادة النسخة ${name}؟\nستُحفظ الحالة الحالية أولاً كنسخة أمان يمكنك الرجوع إليها.`)) return;
    setBusy(name);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشلت الاستعادة");
      setMsg({ ok: true, text: `تمت الاستعادة. نسخة الأمان: ${data.safetyBackup}` });
      onRestored();
      await load();
    } catch (e: unknown) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "فشلت الاستعادة" });
    } finally {
      setBusy("");
    }
  };

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl border border-slate-100">
        <div className="flex items-center justify-between gap-2 p-4 border-b border-slate-100 shrink-0">
          <h3 className="font-black text-sm text-slate-900 flex items-center gap-1.5">
            <History className="w-4 h-4 text-emerald-700" />
            <span>سجل التعديلات والنسخ الاحتياطية</span>
          </h3>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-5 overflow-y-auto">
          {msg && (
            <p className={`text-xs font-bold rounded-xl px-3 py-2 ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
              {msg.text}
            </p>
          )}

          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <DatabaseBackup className="w-4 h-4 text-indigo-600" /> النسخ الاحتياطية
              </h4>
              <button
                type="button"
                onClick={backupNow}
                disabled={!!busy}
                className="text-[11px] font-black text-indigo-700 hover:text-indigo-900 flex items-center gap-1 disabled:opacity-50"
              >
                {busy === "backup" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null} إنشاء نسخة الآن
              </button>
            </div>
            {loading ? (
              <p className="text-xs text-slate-500">جارٍ التحميل...</p>
            ) : backups.length === 0 ? (
              <p className="text-xs text-slate-500">لا توجد نسخ بعد. تُنشأ نسخة يومياً تلقائياً، أو اضغط «إنشاء نسخة الآن».</p>
            ) : (
              <ul className="space-y-1.5 max-h-44 overflow-y-auto">
                {backups.map((name) => (
                  <li key={name} className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-1.5">
                    <span dir="ltr" className="text-[11px] font-bold text-slate-700 truncate">{name}</span>
                    <button
                      type="button"
                      onClick={() => restore(name)}
                      disabled={!!busy}
                      className="text-[11px] font-black text-amber-700 hover:text-amber-900 flex items-center gap-1 shrink-0 disabled:opacity-50"
                    >
                      {busy === name ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />} استعادة
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-2">
            <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
              <History className="w-4 h-4 text-emerald-700" /> آخر التعديلات
            </h4>
            {loading ? null : audit.length === 0 ? (
              <p className="text-xs text-slate-500">لا توجد تعديلات مسجَّلة بعد. ستظهر هنا بدءاً من الآن.</p>
            ) : (
              <ul className="space-y-2">
                {audit.map((entry, i) => (
                  <li key={entry.at + i} className="rounded-xl border border-slate-100 p-2.5 space-y-1.5">
                    <div className="text-[10px] font-bold text-slate-400">{fmt(entry.at)}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {entry.details.map((d, j) => (
                        <span key={j} className={`text-[11px] font-bold border rounded-md px-1.5 py-0.5 ${ACTION_STYLE[d.action]}`}>
                          {ACTION_LABEL[d.action]} {d.kind}: {d.label}
                        </span>
                      ))}
                      {entry.more > 0 && <span className="text-[11px] font-bold text-slate-500">و{entry.more} أخرى</span>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>,
    document.body
  );
}
