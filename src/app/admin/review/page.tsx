"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { DIRECTED_QUIZZES } from "@/lib/seed/directedQuizzes";
import { NOTEBOOKS, type ExamReview, type Lesson } from "@/lib/types";

type Draft = { id?: string; title: string; message: string; level: 1 | 2 | null; examDate: string; active: boolean; items: { lessonId: string; note?: string }[] };
const empty = (): Draft => ({ title: "", message: "", level: null, examDate: "", active: true, items: [] });
const typeLabel = (t?: string) => NOTEBOOKS[(t || "lessons") as keyof typeof NOTEBOOKS]?.short || "كراس الدروس";

// لوحة الأستاذ: إنشاء قوائم «ماذا تراجع للاختبار» باختيار دروس/ملفات من كل الأقسام + رسالة
export default function AdminReviewPage() {
  const [auth, setAuth] = useState<boolean | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [reviews, setReviews] = useState<ExamReview[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const a = await fetch("/api/auth").then((r) => r.json()).catch(() => ({}));
    setAuth(Boolean(a.authenticated));
    if (!a.authenticated) return;
    const [rv, l1, l2] = await Promise.all([
      fetch("/api/review?all=1", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/lessons?level=1", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/lessons?level=2", { cache: "no-store" }).then((r) => r.json()),
    ]);
    setReviews(rv.reviews || []);
    setLessons([...(l1.lessons || []), ...(l2.lessons || [])]);
  }, []);
  useEffect(() => { load(); }, [load]);

  const byId = useMemo(() => new Map(lessons.map((l) => [l.id, l])), [lessons]);
  const shown = useMemo(() => {
    const s = q.trim();
    return lessons.filter((l) => (typeFilter === "all" || (l.type || "lessons") === typeFilter) && (!s || l.title.includes(s)));
  }, [lessons, q, typeFilter]);

  const toggle = (id: string) =>
    setDraft((d) => d && (d.items.some((i) => i.lessonId === id) ? { ...d, items: d.items.filter((i) => i.lessonId !== id) } : { ...d, items: [...d.items, { lessonId: id }] }));
  const setNote = (id: string, note: string) => setDraft((d) => d && { ...d, items: d.items.map((i) => (i.lessonId === id ? { ...i, note } : i)) });

  const save = async (d: Draft) => {
    setBusy(true); setMsg("");
    try {
      const res = await fetch("/api/review", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "تعذر الحفظ");
      setDraft(null);
      await load();
    } catch (e) { setMsg(e instanceof Error ? e.message : "تعذر الحفظ"); } finally { setBusy(false); }
  };
  // رفع الأسئلة الجاهزة للأعمال الموجهة بنقرة واحدة (للملفات التي لا اختبار لها فقط)
  const seedQuizzes = async () => {
    const todo = Object.keys(DIRECTED_QUIZZES).filter((id) => byId.has(id) && !byId.get(id)?.quiz?.length);
    if (todo.length === 0) { setMsg("كل ملفات الأعمال الموجهة لها اختبار بالفعل ✓"); return; }
    if (!window.confirm(`سيتم رفع أسئلة الاختبار القصير لـ ${todo.length} ملفات من الأعمال الموجهة. متابعة؟`)) return;
    setBusy(true); setMsg("");
    let ok = 0;
    for (const id of todo) {
      const res = await fetch("/api/lessons", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, quiz: DIRECTED_QUIZZES[id] }) });
      if (res.ok) ok++;
    }
    setMsg(`تم رفع أسئلة ${ok} من ${todo.length} ملفات ✓`);
    setBusy(false);
    load();
  };
  const remove = async (id: string) => {
    if (!window.confirm("حذف هذه القائمة نهائياً؟")) return;
    await fetch(`/api/review?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    load();
  };
  const edit = (r: ExamReview) => setDraft({ id: r.id, title: r.title, message: r.message || "", level: r.level ?? null, examDate: r.examDate || "", active: r.active, items: r.items.map((i) => ({ ...i })) });

  if (auth === null) return <div className="p-10 text-center text-sm text-slate-500"><Loader2 className="w-5 h-5 animate-spin inline" /></div>;
  if (!auth) return <div className="p-10 text-center text-sm"><p className="mb-3 font-bold">سجّل الدخول أولاً من لوحة الأستاذ.</p><Link href="/admin" className="text-emerald-700 font-black underline">الذهاب إلى /admin</Link></div>;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900" dir="rtl">
      <div className="max-w-3xl mx-auto px-3 py-4 space-y-4">
        <div className="flex items-center gap-2">
          <Link href="/admin" aria-label="رجوع" className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center"><ArrowRight className="w-4 h-4" /></Link>
          <h1 className="font-black text-base flex-1">📝 ماذا تراجع للاختبار</h1>
          {!draft && <button onClick={() => setDraft(empty())} className="btn-primary px-3 py-2 text-xs flex items-center gap-1"><Plus className="w-4 h-4" /> قائمة جديدة</button>}
        </div>

        {!draft && (
          <div className="space-y-2.5">
            {reviews.length === 0 && <p className="text-center text-xs text-slate-500 py-10">لا توجد قوائم بعد. أنشئ قائمة واختر الدروس والملفات التي يراجعها التلاميذ.</p>}
            {reviews.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-3 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-black text-sm flex-1 min-w-0 truncate">{r.title}</span>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-md ${r.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{r.active ? "ظاهرة" : "مخفية"}</span>
                </div>
                <p className="text-[11px] text-slate-500">{r.items.length} عنصر{r.level ? ` • ${r.level === 1 ? "1 متوسط" : "2 متوسط"}` : ""}{r.examDate ? ` • ${r.examDate}` : ""}</p>
                <div className="flex gap-2 pt-1">
                  <button onClick={() => edit(r)} className="flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-slate-100 rounded-lg px-2.5 py-1.5"><Pencil className="w-3.5 h-3.5" /> تعديل</button>
                  <button onClick={() => save({ ...{ id: r.id, title: r.title, message: r.message || "", level: r.level ?? null, examDate: r.examDate || "", items: r.items }, active: !r.active })} className="flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-slate-100 rounded-lg px-2.5 py-1.5">{r.active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}{r.active ? "إخفاء" : "إظهار"}</button>
                  <button onClick={() => remove(r.id)} className="flex items-center gap-1 text-[11px] font-bold text-red-600 bg-red-50 rounded-lg px-2.5 py-1.5 mr-auto"><Trash2 className="w-3.5 h-3.5" /> حذف</button>
                </div>
              </div>
            ))}
            <button disabled={busy} onClick={seedQuizzes} className="w-full py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-black hover:bg-indigo-100">
              ✨ رفع أسئلة الاختبار القصير لملفات الأعمال الموجهة (نقرة واحدة)
            </button>
            {msg && <p className="text-xs text-center font-bold text-emerald-700">{msg}</p>}
            <Link href="/review" className="block text-center text-[11px] font-bold text-emerald-700 underline pt-2">معاينة صفحة التلاميذ /review</Link>
          </div>
        )}

        {draft && (
          <div className="space-y-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2">
              <input className="input text-sm w-full" maxLength={80} placeholder="عنوان القائمة (مثال: مراجعة اختبار الفصل الأول)" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              <textarea className="input text-xs w-full min-h-[90px]" maxLength={1500} placeholder="رسالتك للتلاميذ (اختياري)…" value={draft.message} onChange={(e) => setDraft({ ...draft, message: e.target.value })} />
              <div className="flex flex-wrap gap-2">
                <select className="input text-xs flex-1 min-w-[130px]" value={draft.level ?? ""} onChange={(e) => setDraft({ ...draft, level: e.target.value ? (Number(e.target.value) as 1 | 2) : null })}>
                  <option value="">كل المستويات</option><option value="1">1 متوسط</option><option value="2">2 متوسط</option>
                </select>
                <input className="input text-xs flex-1 min-w-[130px]" maxLength={40} placeholder="موعد الاختبار (اختياري)" value={draft.examDate} onChange={(e) => setDraft({ ...draft, examDate: e.target.value })} />
              </div>
              <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} /> تظهر للتلاميذ</label>
            </div>

            {draft.items.length > 0 && (
              <div className="bg-emerald-50/60 rounded-2xl border border-emerald-200 p-3 space-y-2">
                <div className="text-xs font-black text-emerald-800">المختار ({draft.items.length})</div>
                {draft.items.map((it) => (
                  <div key={it.lessonId} className="flex items-center gap-2">
                    <span className="text-[11px] font-bold flex-1 min-w-0 truncate">{byId.get(it.lessonId)?.title || it.lessonId}</span>
                    <input className="input text-[11px] w-40" maxLength={200} placeholder="ملاحظة (مثال: التمارين 1–4)" value={it.note || ""} onChange={(e) => setNote(it.lessonId, e.target.value)} />
                    <button onClick={() => toggle(it.lessonId)} aria-label="إزالة"><X className="w-4 h-4 text-slate-400" /></button>
                  </div>
                ))}
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1"><Search className="w-4 h-4 absolute right-2.5 top-2.5 text-slate-400" /><input className="input text-xs w-full pr-8" placeholder="ابحث عن درس أو ملف…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
                <select className="input text-xs" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                  <option value="all">الكل</option>
                  {Object.values(NOTEBOOKS).map((n) => <option key={n.id} value={n.id}>{n.short}</option>)}
                </select>
              </div>
              <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-100">
                {shown.map((l) => {
                  const on = draft.items.some((i) => i.lessonId === l.id);
                  return (
                    <label key={l.id} className="flex items-center gap-2 py-2 cursor-pointer">
                      <input type="checkbox" checked={on} onChange={() => toggle(l.id)} className="accent-emerald-600 w-4 h-4" />
                      <span className="text-xs font-bold flex-1 min-w-0">{l.title}</span>
                      <span className="text-[10px] text-slate-500 shrink-0">{typeLabel(l.type)} • {l.level === 1 ? "1م" : "2م"}</span>
                    </label>
                  );
                })}
                {shown.length === 0 && <p className="text-center text-xs text-slate-400 py-6">لا نتائج</p>}
              </div>
            </div>

            {msg && <p className="text-xs text-red-600 font-bold text-center">{msg}</p>}
            <div className="flex gap-2">
              <button disabled={busy} onClick={() => save(draft)} className="btn-primary flex-1 py-2.5 text-xs flex items-center justify-center gap-1.5">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} حفظ القائمة</button>
              <button disabled={busy} onClick={() => { setDraft(null); setMsg(""); }} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-xs font-bold">إلغاء</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
