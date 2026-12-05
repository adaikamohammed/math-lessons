"use client";

import { useRef, useState } from "react";
import { FileSpreadsheet, Loader2, X } from "lucide-react";

type Rep = { sheet: string; className: string; filled: number; total: number; missing: string[]; empty: string[] };

// يرفع الأستاذ وثيقة حجز النقاط الإدارية فتعود معبّأة بالتقويم المعتمد والفرض والاختبار من الموقع
export default function ExcelFillPanel({ trimester, unsaved }: { trimester: 1 | 2 | 3; unsaved?: boolean }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [reports, setReports] = useState<Rep[] | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const run = async (file: File) => {
    setBusy(true); setErr(""); setReports(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("trimester", String(trimester));
      const res = await fetch("/api/admin/grades/export-excel", { method: "POST", body: fd });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "تعذر تعبئة الملف");
      const rep: Rep[] = JSON.parse(decodeURIComponent(res.headers.get("X-Fill-Report") || "[]"));
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = file.name.replace(/\.xlsx$/i, "") + " - معبأ.xlsx";
      a.click();
      URL.revokeObjectURL(a.href);
      setReports(rep);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "تعذر تعبئة الملف");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black hover:bg-emerald-700 active:scale-95 transition">
        <FileSpreadsheet className="w-4 h-4" />
        <span>تعبئة Excel الإدارة</span>
      </button>
      {open && (
        <div className="fixed inset-0 z-[9999] bg-black/60 flex items-center justify-center p-3" onClick={(e) => e.target === e.currentTarget && !busy && setOpen(false)}>
          <div className="bg-white rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-4 space-y-3" dir="rtl">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-sm">نقل النقاط إلى وثيقة الإدارة (Excel)</h3>
              <button onClick={() => setOpen(false)} aria-label="إغلاق"><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              ارفع ملف «وثيقة حجز النقاط» الذي نزّلته من الإدارة. أملأ فيه لكل تلميذ: <b>التقويم المعتمد</b> ثم <b>الفرض</b> ثم <b>الاختبار</b> (الفصل {trimester}). التلميذ الذي لا أجده أو لا نقطة له أتركه فارغاً، ولا أغيّر شيئاً آخر في الملف.
            </p>
            {unsaved && <p className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2">⚠️ لديك نقاط غير محفوظة: احفظها أولاً حتى تدخل في الملف.</p>}
            <input ref={input} type="file" accept=".xlsx" hidden onChange={(e) => e.target.files?.[0] && run(e.target.files[0])} />
            <button disabled={busy} onClick={() => input.current?.click()} className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-black flex items-center justify-center gap-1.5 disabled:opacity-60">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />}
              {busy ? "جارٍ التعبئة…" : "اختر الملف وحمّله معبّأً"}
            </button>
            {err && <p className="text-xs font-bold text-red-600">{err}</p>}
            {reports && (
              <div className="space-y-2">
                <p className="text-xs font-black text-emerald-700">تم تنزيل الملف المعبّأ ✓ راجع ما يلي:</p>
                {reports.map((r) => (
                  <div key={r.sheet} className="rounded-xl border border-slate-200 p-2.5 text-[11px] space-y-1">
                    <div className="font-black">{r.className} — عُبّئ {r.filled} من {r.total}</div>
                    {r.missing.length > 0 && <div className="text-red-700"><b>لم أجدهم في الموقع (تُركوا فارغين):</b> {r.missing.join("، ")}</div>}
                    {r.empty.length > 0 && <div className="text-amber-700"><b>بلا أي نقطة بعد:</b> {r.empty.join("، ")}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
