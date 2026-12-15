"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type T = 1 | 2 | 3;
const TRIM: Record<T, string> = { 1: "الفصل الأول", 2: "الفصل الثاني", 3: "الفصل الثالث" };

/** نشر/إخفاء صفحة «مستوى الأفواج» العامة (أرقام مجمّعة فقط) واختيار الفصل المعروض */
export default function PublicStatsPanel() {
  const [open, setOpen] = useState<boolean | null>(null);
  const [trimester, setTrimester] = useState<T>(1);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/grades/stats", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setOpen(d.open === true);
        if (d.publishedTrimester === 2 || d.publishedTrimester === 3) setTrimester(d.publishedTrimester);
      })
      .catch(() => setNote({ ok: false, text: "تعذر قراءة حالة الصفحة" }));
  }, []);

  const save = async (nextOpen: boolean, nextTrim: T = trimester) => {
    setBusy(true);
    setNote(null);
    try {
      const r = await fetch("/api/grades/stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ open: nextOpen, trimester: nextTrim }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "تعذر الحفظ");
      setOpen(d.open === true);
      setTrimester(d.trimester);
      setNote({ ok: true, text: d.open ? `✅ الصفحة منشورة (${TRIM[d.trimester as T]})` : "🔒 الصفحة مخفية عن العامة" });
    } catch (e) {
      setNote({ ok: false, text: e instanceof Error ? e.message : "تعذر الحفظ" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`rounded-2xl border-2 p-4 space-y-3 ${open ? "border-indigo-200 bg-indigo-50/60" : "border-slate-200 bg-slate-50"}`} dir="rtl">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <div className="text-sm font-black text-slate-900">📊 صفحة «مستوى الأفواج» العامة</div>
          <div className={`text-[11px] font-bold ${open ? "text-indigo-700" : "text-slate-500"}`}>
            {open === null ? "…" : open ? `منشورة: يراها الجميع (${TRIM[trimester]})` : "مخفية: لا يراها إلا أنت"}
          </div>
        </div>
        <button
          type="button"
          disabled={busy || open === null}
          onClick={() => save(!open)}
          className={`px-4 py-2 rounded-xl text-xs font-black text-white transition disabled:opacity-50 ${open ? "bg-slate-600 hover:bg-slate-700" : "bg-indigo-600 hover:bg-indigo-700"}`}
        >
          {busy ? "جارٍ الحفظ…" : open ? "🙈 إخفاء الصفحة" : "📢 نشر الصفحة"}
        </button>
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[11px] font-black text-slate-700">الفصل المعروض:</span>
        {([1, 2, 3] as T[]).map((t) => (
          <button
            key={t}
            type="button"
            disabled={busy || open === null}
            onClick={() => save(open ?? false, t)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-black border transition disabled:opacity-50 ${trimester === t ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-200"}`}
          >
            {TRIM[t]}
          </button>
        ))}
        <Link href="/grades/stats" target="_blank" className="mr-auto text-[11px] font-black text-indigo-700 underline">
          معاينة الصفحة ↗
        </Link>
      </div>

      <p className="text-[10px] font-bold text-slate-500 leading-relaxed">
        أرقام مجمّعة فقط: معدل كل فوج، الوسيط، نسب النجاح والتفوق، توزيع المعدلات بشرائح، ومتوسطات الفرض والاختبار والتقويم.
        لا أسماء ولا جدول تلاميذ ولا أعلى/أدنى علامة، وتُدمج الشريحة التي فيها أقل من 3 تلاميذ.
      </p>
      {note && <p className={`text-[11px] font-black ${note.ok ? "text-emerald-700" : "text-rose-700"}`}>{note.text}</p>}
    </div>
  );
}
