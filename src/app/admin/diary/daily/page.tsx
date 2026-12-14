"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Loader2, Plus, Printer, Save, Sparkles, Trash2 } from "lucide-react";
import { addDays, dayNameOf, longArabicDate, periodStart, schoolWeek, ymd } from "@/lib/diary";
import type { DailyPlan, WeeklyDiaryEntry } from "@/lib/types";
import { ClassBadge, DiaryGate, Toast, useDiary } from "@/components/diary/shared";
import DiaryPrintShell, { SignatureRow } from "@/components/diary/DiaryPrintShell";

const area =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20";

const emptyPlan = (): DailyPlan => ({ objectives: "", steps: [], assessment: "", source: "manual" });

/** يوم الدراسة السابق/التالي (يقفز فوق الجمعة والسبت) */
function stepSchoolDay(date: string, dir: 1 | -1): string {
  let d = addDays(date, dir);
  while (["الجمعة", "السبت"].includes(dayNameOf(d))) d = addDays(d, dir);
  return d;
}

const SOURCE_LABEL: Record<NonNullable<DailyPlan["source"]>, string> = {
  ai: "🤖 مسودة ذكاء اصطناعي",
  template: "📄 مسودة جاهزة",
  manual: "✍️ مكتوب يدوياً",
  jusoor: "⤵️ مستورد من جسور",
};

export default function DailyDiaryPage() {
  const { entries, settings, status, saving, toast, save, saveSettings, notify } = useDiary();
  const [date, setDate] = useState("");
  const [aiEnabled, setAiEnabled] = useState<boolean | null>(null);
  const [drafts, setDrafts] = useState<Record<string, DailyPlan>>({}); // تعديلات غير محفوظة
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [showPrint, setShowPrint] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("date");
    setDate(q && /^\d{4}-\d{2}-\d{2}$/.test(q) ? q : ymd(new Date()));
    fetch("/api/admin/diary/draft", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { ai: false }))
      .then((j) => setAiEnabled(Boolean(j.ai)))
      .catch(() => setAiEnabled(false));
  }, []);

  const goTo = (d: string) => {
    setDate(d);
    window.history.replaceState(null, "", `?date=${d}`);
  };

  const sessions = useMemo(
    () => entries.filter((e) => e.date === date).sort((a, b) => (periodStart(a.periodTime) ?? 0) - (periodStart(b.periodTime) ?? 0)),
    [entries, date]
  );

  const planOf = (e: WeeklyDiaryEntry): DailyPlan => drafts[e.id] || e.daily || emptyPlan();
  const dirty = (e: WeeklyDiaryEntry) => drafts[e.id] !== undefined;
  const edit = (e: WeeklyDiaryEntry, p: Partial<DailyPlan>) =>
    setDrafts((d) => ({ ...d, [e.id]: { ...planOf(e), ...p, source: "manual" } }));

  const persist = async (list: WeeklyDiaryEntry[], plans: Record<string, DailyPlan>) => {
    const upsert = list.map((e) => ({ ...e, daily: { ...plans[e.id], updatedAt: new Date().toISOString() } }));
    const ok = await save(upsert, [], upsert.length > 1 ? `تم حفظ ${upsert.length} حصص ✅` : "تم حفظ الدفتر اليومي ✅");
    if (ok) setDrafts((d) => Object.fromEntries(Object.entries(d).filter(([id]) => !list.some((e) => e.id === id))));
  };

  const generate = async (list: WeeklyDiaryEntry[]) => {
    const out: Record<string, DailyPlan> = {};
    for (const e of list) {
      setBusy((b) => ({ ...b, [e.id]: true }));
      try {
        const r = await fetch("/api/admin/diary/draft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ entry: e }),
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "تعذرت الصياغة");
        if (j.warning) notify(false, j.warning);
        out[e.id] = j.plan;
        setDrafts((d) => ({ ...d, [e.id]: j.plan }));
      } catch (err) {
        notify(false, err instanceof Error ? err.message : "تعذرت الصياغة");
      } finally {
        setBusy((b) => ({ ...b, [e.id]: false }));
      }
    }
    return out;
  };

  const generateOne = async (e: WeeklyDiaryEntry) => {
    const has = planOf(e);
    if ((has.objectives || has.steps.length) && !window.confirm("استبدال النص الحالي بمسودة جديدة؟ (لن يُحفظ حتى تضغط حفظ)")) return;
    await generate([e]);
  };

  const generateMissing = async () => {
    const missing = sessions.filter((e) => !e.daily && !drafts[e.id]);
    if (missing.length === 0) return notify(false, "كل حصص اليوم لها نص بالفعل");
    const plans = await generate(missing);
    const done = missing.filter((e) => plans[e.id]);
    if (done.length) await persist(done, plans);
  };

  if (status !== "ready" || !date) {
    return (
      <main dir="rtl" className="min-h-screen bg-gray-50">
        <DiaryGate status={status === "ready" ? "loading" : status} />
      </main>
    );
  }

  const week = schoolWeek(date);
  const weekend = ["الجمعة", "السبت"].includes(dayNameOf(date));
  const anyBusy = Object.values(busy).some(Boolean);

  return (
    <main dir="rtl" className="min-h-screen bg-linear-to-b from-sky-50/50 to-white pb-20 text-gray-900">
      <div className="mx-auto max-w-4xl space-y-4 px-3 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link href="/admin" className="rounded-xl border border-gray-200 bg-white p-2 text-gray-600 hover:bg-gray-50" aria-label="رجوع">
              <ArrowRight className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-black">📒 الدفتر اليومي</h1>
              <p className="text-[11px] font-medium text-gray-500">
                مبني من المخطط الأسبوعي. {saving && <span className="text-sky-700">جاري الحفظ…</span>}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              href="/admin/diary/weekly"
              className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50"
            >
              <CalendarDays className="h-4 w-4" />
              المخطط الأسبوعي
            </Link>
            <button
              type="button"
              disabled={sessions.length === 0}
              onClick={() => setShowPrint(true)}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-black text-white hover:bg-emerald-800 disabled:opacity-40"
            >
              <Printer className="h-4 w-4" />
              طباعة اليوم
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 text-xs shadow-2xs">
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => goTo(stepSchoolDay(date, -1))} className="rounded-lg border border-gray-200 p-1.5 hover:bg-gray-50" aria-label="اليوم السابق" title="اليوم السابق">
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-1 font-black text-sky-900">{longArabicDate(date)}</span>
            <button type="button" onClick={() => goTo(stepSchoolDay(date, 1))} className="rounded-lg border border-gray-200 p-1.5 hover:bg-gray-50" aria-label="اليوم التالي" title="اليوم التالي">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => goTo(ymd(new Date()))} className="rounded-lg border border-gray-200 px-2 py-1 font-black text-gray-700 hover:bg-gray-50">
              اليوم
            </button>
            <input type="date" value={date} onChange={(e) => e.target.value && goTo(e.target.value)} className="rounded-lg border border-gray-300 px-2 py-1 font-mono" />
          </div>
          {sessions.length > 0 && (
            <button
              type="button"
              disabled={anyBusy}
              onClick={generateMissing}
              className="flex items-center gap-1.5 rounded-xl bg-violet-700 px-3 py-2 font-black text-white hover:bg-violet-800 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              صياغة الحصص الفارغة ({sessions.filter((e) => !e.daily && !drafts[e.id]).length})
            </button>
          )}
        </div>

        {aiEnabled === false && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-[11px] font-bold leading-relaxed text-amber-900">
            الصياغة بالذكاء الاصطناعي غير مفعّلة بعد (تحتاج مفتاح ANTHROPIC_API_KEY في إعدادات Vercel). إلى ذلك الحين يُعطيك زر الصياغة مسودة جاهزة حسب نوع الحصة تعدّلها كما تشاء.
          </div>
        )}

        {sessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white py-16 text-center">
            <p className="text-sm font-bold text-gray-600">{weekend ? "عطلة نهاية الأسبوع 🌿" : "لا توجد حصص مدوّنة لهذا اليوم في المخطط الأسبوعي."}</p>
            <Link href="/admin/diary/weekly" className="mt-3 inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-black text-white">
              <Plus className="h-4 w-4" />
              {weekend ? "تحضير الأسبوع القادم" : `تدوين حصص أسبوع ${week.days[0].dayNum} ${week.days[0].monthName}`}
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {sessions.map((e) => {
              const p = planOf(e);
              return (
                <section key={e.id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xs">
                  <header className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 bg-gray-50 px-4 py-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="rounded-lg bg-white px-2 py-0.5 font-mono text-xs font-black text-gray-800 ring-1 ring-gray-200">{e.periodTime}</span>
                      <ClassBadge className={e.className} />
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-black">{e.lessonTitle}</h2>
                        <p className="truncate text-[11px] text-gray-500">
                          {[e.section, e.sessionType, e.lessonNoteNumber && `مذكرة ${e.lessonNoteNumber}`].filter(Boolean).join(" • ")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {p.source && (p.objectives || p.steps.length > 0) && (
                        <span className="text-[10px] font-bold text-gray-500">{SOURCE_LABEL[p.source]}</span>
                      )}
                      <button
                        type="button"
                        disabled={busy[e.id]}
                        onClick={() => generateOne(e)}
                        className="flex items-center gap-1 rounded-lg bg-violet-100 px-2.5 py-1.5 text-[11px] font-black text-violet-800 hover:bg-violet-200 disabled:opacity-50"
                      >
                        {busy[e.id] ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                        {aiEnabled ? "صياغة" : "مسودة"}
                      </button>
                      <button
                        type="button"
                        disabled={!dirty(e) || saving}
                        onClick={() => persist([e], { [e.id]: planOf(e) })}
                        className="flex items-center gap-1 rounded-lg bg-sky-700 px-2.5 py-1.5 text-[11px] font-black text-white hover:bg-sky-800 disabled:opacity-30"
                      >
                        <Save className="h-3.5 w-3.5" />
                        حفظ
                      </button>
                    </div>
                  </header>

                  <div className="space-y-3 p-4">
                    <div>
                      <label className="mb-1 block text-[11px] font-black text-slate-600">🎯 الأهداف / مؤشرات الكفاءة</label>
                      <textarea rows={2} className={area} value={p.objectives} onChange={(ev) => edit(e, { objectives: ev.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-black text-slate-600">🪜 سيرورة الحصة</span>
                        <button
                          type="button"
                          onClick={() => edit(e, { steps: [...p.steps, { id: String(Date.now()), label: `المرحلة ${p.steps.length + 1}`, content: "" }] })}
                          className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-black text-sky-700 hover:bg-sky-50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          مرحلة
                        </button>
                      </div>
                      {p.steps.map((s, i) => (
                        <div key={s.id} className="flex gap-2">
                          <div className="w-40 shrink-0">
                            <input
                              className={`${area} text-xs font-black`}
                              value={s.label}
                              onChange={(ev) => edit(e, { steps: p.steps.map((x, j) => (j === i ? { ...x, label: ev.target.value } : x)) })}
                            />
                            <button
                              type="button"
                              onClick={() => edit(e, { steps: p.steps.filter((_, j) => j !== i) })}
                              className="mt-1 flex items-center gap-1 text-[10px] font-bold text-rose-500 hover:text-rose-700"
                            >
                              <Trash2 className="h-3 w-3" />
                              حذف
                            </button>
                          </div>
                          <textarea
                            rows={3}
                            className={area}
                            value={s.content}
                            onChange={(ev) => edit(e, { steps: p.steps.map((x, j) => (j === i ? { ...x, content: ev.target.value } : x)) })}
                          />
                        </div>
                      ))}
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-black text-slate-600">✅ التقويم</label>
                      <textarea rows={2} className={area} value={p.assessment} onChange={(ev) => edit(e, { assessment: ev.target.value })} />
                    </div>
                    {e.homework && <p className="text-xs text-slate-600"><b>الواجب:</b> {e.homework}</p>}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      {showPrint && (
        <DiaryPrintShell
          title={`الدفتر اليومي ${date}`}
          settings={settings}
          onSaveSettings={saveSettings}
          onClose={() => setShowPrint(false)}
        >
          <div style={{ textAlign: "center", fontWeight: 700, fontSize: "13pt", margin: "1mm 0 4mm" }}>الدفتر اليومي — {longArabicDate(date)}</div>
          {sessions.map((e) => {
            const p = planOf(e);
            return (
              <table key={e.id} className="dp-avoid" style={{ fontSize: "9.5pt", marginBottom: "4mm", tableLayout: "fixed" }}>
                <colgroup>
                  <col style={{ width: "30mm" }} />
                  <col />
                </colgroup>
                <tbody>
                  <tr style={{ background: "#e5e7eb", fontWeight: 700 }}>
                    <td style={{ fontFamily: "Arial" }}>{e.periodTime}</td>
                    <td>
                      الفوج {e.className} — {e.lessonTitle}
                      {e.lessonNoteNumber ? ` (مذكرة ${e.lessonNoteNumber})` : ""}
                    </td>
                  </tr>
                  {(e.section || e.sessionType) && (
                    <tr>
                      <td style={{ fontWeight: 700 }}>المقطع / النوع</td>
                      <td>{[e.section, e.sessionType].filter(Boolean).join(" — ")}</td>
                    </tr>
                  )}
                  <tr>
                    <td style={{ fontWeight: 700 }}>الأهداف</td>
                    <td style={{ whiteSpace: "pre-wrap" }}>{p.objectives}</td>
                  </tr>
                  {p.steps.map((s) => (
                    <tr key={s.id}>
                      <td style={{ fontWeight: 700 }}>{s.label}</td>
                      <td style={{ whiteSpace: "pre-wrap" }}>{s.content}</td>
                    </tr>
                  ))}
                  <tr>
                    <td style={{ fontWeight: 700 }}>التقويم</td>
                    <td style={{ whiteSpace: "pre-wrap" }}>{p.assessment}</td>
                  </tr>
                  {e.homework && (
                    <tr>
                      <td style={{ fontWeight: 700 }}>الواجب</td>
                      <td>{e.homework}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            );
          })}
          <SignatureRow settings={settings} />
        </DiaryPrintShell>
      )}

      <Toast toast={toast} />
    </main>
  );
}
