"use client";

import { useEffect, useState } from "react";

const MAX = 600;

/** فتح/غلق فضاء استعلام الأولياء (/grades) مع ملاحظة يكتبها الأستاذ */
export default function GradesPortalPanel() {
  const [open, setOpen] = useState<boolean | null>(null);
  const [message, setMessage] = useState("");
  const [savedMessage, setSavedMessage] = useState("");
  const [showComparison, setShowComparison] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/grades/portal", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setOpen(d.open !== false);
        setMessage(d.message || "");
        setSavedMessage(d.message || "");
        setShowComparison(d.showComparison === true);
      })
      .catch(() => setNote({ ok: false, text: "تعذر قراءة حالة الفضاء" }));
  }, []);

  const save = async (nextOpen: boolean, nextShow: boolean = showComparison) => {
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch("/api/grades/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ open: nextOpen, message, showComparison: nextShow }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "تعذر الحفظ");
      setOpen(d.open);
      setSavedMessage(d.message || "");
      const showChanged = d.showComparison !== showComparison;
      setShowComparison(d.showComparison === true);
      setNote({
        ok: true,
        text: showChanged
          ? d.showComparison
            ? "📊 مقارنة الفرض ↔ الاختبار ظاهرة الآن لكل ولي (لابنه فقط)"
            : "🙈 مقارنة الفرض ↔ الاختبار مخفية عن الأولياء"
          : d.open
            ? "✅ الفضاء مفتوح للأولياء"
            : "🔒 الفضاء مغلق، وتظهر ملاحظتك للأولياء",
      });
    } catch (e: any) {
      setNote({ ok: false, text: e.message || "تعذر الحفظ" });
    } finally {
      setBusy(false);
    }
  };

  if (open === null && !note) {
    return <div className="p-3 rounded-2xl border border-slate-200 text-[11px] text-slate-400 font-bold">جارٍ تحميل حالة فضاء الأولياء…</div>;
  }

  const dirty = message.trim() !== savedMessage.trim();

  return (
    <div
      className={`p-3 rounded-2xl border-2 space-y-2.5 col-span-full ${
        open ? "bg-emerald-50/60 border-emerald-200" : "bg-amber-50 border-amber-300"
      }`}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-lg">{open ? "🔓" : "🔒"}</span>
          <div>
            <div className="text-xs font-black text-slate-900">فتح / غلق فضاء استعلام الأولياء (رابط النقاط)</div>
            <div className={`text-[11px] font-bold ${open ? "text-emerald-700" : "text-amber-800"}`}>
              الحالة الآن: {open ? "مفتوح — الأولياء يستطيعون رؤية النقاط" : "مغلق — الأولياء يرون ملاحظتك فقط"}
            </div>
          </div>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => save(!open)}
          className={`px-4 py-2 rounded-xl text-xs font-black text-white transition disabled:opacity-50 ${
            open ? "bg-amber-600 hover:bg-amber-700" : "bg-emerald-600 hover:bg-emerald-700"
          }`}
        >
          {busy ? "جارٍ الحفظ…" : open ? "🔒 غلق الفضاء" : "🔓 فتح الفضاء"}
        </button>
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap p-2.5 rounded-xl bg-white/80 border border-slate-200">
        <div>
          <div className="text-[11px] font-black text-slate-800">📊 مقارنة الفرض ↔ الاختبار في كشف كل تلميذ</div>
          <div className={`text-[10px] font-bold ${showComparison ? "text-indigo-700" : "text-slate-500"}`}>
            {showComparison
              ? "ظاهرة: كل ولي يرى الفرق بين فرض ابنه واختباره، مع متوسط الفوج بلا أسماء"
              : "مخفية: أظهرها بعد إعلان النتائج في القسم"}
          </div>
        </div>
        <button
          type="button"
          disabled={busy || open === null}
          onClick={() => save(open ?? true, !showComparison)}
          className={`px-3 py-1.5 rounded-lg text-[11px] font-black text-white transition disabled:opacity-50 ${
            showComparison ? "bg-slate-600 hover:bg-slate-700" : "bg-indigo-600 hover:bg-indigo-700"
          }`}
        >
          {showComparison ? "🙈 إخفاء المقارنة" : "📊 إظهار المقارنة"}
        </button>
      </div>

      <label className="block space-y-1">
        <span className="text-[11px] font-black text-slate-700">
          ملاحظة للأولياء تظهر عند الغلق (لماذا هو مغلق، ومتى يُفتح…)
        </span>
        <textarea
          value={message}
          maxLength={MAX}
          rows={3}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="مثال: الفضاء مغلق مؤقتاً لرصد نقاط الاختبار الأول، ويُفتح يوم الأحد 15 ديسمبر على الساعة 18:00."
          className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-bold text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-300"
        />
        <span className="block text-[10px] text-slate-400 font-medium text-left">{message.length}/{MAX}</span>
      </label>

      <div className="flex items-center justify-between gap-2 flex-wrap">
        {note ? (
          <span className={`text-[11px] font-black ${note.ok ? "text-emerald-700" : "text-rose-700"}`}>{note.text}</span>
        ) : (
          <span className="text-[10px] text-slate-500 font-medium">
            يُطبَّق على الجميع (الموقع وتطبيق الهاتف، وحتى أنت كأستاذ) إلى أن تفتحه.
          </span>
        )}
        {dirty && open !== null && (
          <button
            type="button"
            disabled={busy}
            onClick={() => save(open)}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-black disabled:opacity-50"
          >
            حفظ الملاحظة فقط
          </button>
        )}
      </div>
    </div>
  );
}
