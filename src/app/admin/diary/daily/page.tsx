"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, FileText, ListChecks, Loader2, Plus, Printer, Save, Sparkles } from "lucide-react";
import { addDays, dayNameOf, longArabicDate, periodStart, schoolWeek, ymd } from "@/lib/diary";
import { finalizeMemo, memoHasContent, toMemo } from "@/lib/memo";
import type { DailyPlan, WeeklyDiaryEntry } from "@/lib/types";
import { ClassBadge, DiaryGate, Toast, useDiary } from "@/components/diary/shared";
import DiaryPrintShell, { SignatureRow } from "@/components/diary/DiaryPrintShell";
import MemoEditor from "@/components/diary/MemoEditor";
import MemoPrint from "@/components/diary/MemoPrint";

/** تعديل غير محفوظ لحصة: المذكرة وحقول الحصة نفسها (العنوان، المقطع، الواجب...) */
type Draft = { plan?: DailyPlan; entry?: Partial<WeeklyDiaryEntry> };
type PrintMode = { kind: "summary" } | { kind: "memos"; ids: string[] };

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
  const [drafts, setDrafts] = useState<Record<string, Draft>>({}); // تعديلات غير محفوظة
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [print, setPrint] = useState<PrintMode | null>(null);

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

  const entryOf = (e: WeeklyDiaryEntry): WeeklyDiaryEntry => ({ ...e, ...drafts[e.id]?.entry });
  const planOf = (e: WeeklyDiaryEntry) => toMemo(drafts[e.id]?.plan || e.daily);
  const dirty = (e: WeeklyDiaryEntry) => drafts[e.id] !== undefined;
  const editPlan = (e: WeeklyDiaryEntry, p: Partial<DailyPlan>) =>
    setDrafts((d) => ({ ...d, [e.id]: { ...d[e.id], plan: { ...planOf(e), ...p, source: "manual" } } }));
  const editEntry = (e: WeeklyDiaryEntry, p: Partial<WeeklyDiaryEntry>) =>
    setDrafts((d) => ({ ...d, [e.id]: { ...d[e.id], entry: { ...d[e.id]?.entry, ...p } } }));
  const isOpen = (e: WeeklyDiaryEntry) => open[e.id] ?? sessions.length === 1;

  const persist = async (list: WeeklyDiaryEntry[], plans: Record<string, DailyPlan> = {}) => {
    const upsert = list.map((e) => {
      const plan = plans[e.id] || drafts[e.id]?.plan || e.daily;
      return {
        ...entryOf(e),
        daily: plan ? finalizeMemo({ ...plan, updatedAt: new Date().toISOString() }) : undefined,
      };
    });
    const ok = await save(upsert, [], upsert.length > 1 ? `تم حفظ ${upsert.length} حصص ✅` : "تم حفظ المذكرة ✅");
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
          body: JSON.stringify({ entry: entryOf(e) }),
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "تعذرت الصياغة");
        if (j.warning) notify(false, j.warning);
        out[e.id] = j.plan;
        setDrafts((d) => ({ ...d, [e.id]: { ...d[e.id], plan: j.plan } }));
        setOpen((o) => ({ ...o, [e.id]: true }));
      } catch (err) {
        notify(false, err instanceof Error ? err.message : "تعذرت الصياغة");
      } finally {
        setBusy((b) => ({ ...b, [e.id]: false }));
      }
    }
    return out;
  };

  const generateOne = async (e: WeeklyDiaryEntry) => {
    if (memoHasContent(drafts[e.id]?.plan || e.daily) && !window.confirm("استبدال المذكرة الحالية بمسودة جديدة؟ (لن تُحفظ حتى تضغط حفظ)")) return;
    await generate([e]);
  };

  const missingList = sessions.filter((e) => !memoHasContent(e.daily) && !drafts[e.id]?.plan);
  const generateMissing = async () => {
    if (missingList.length === 0) return notify(false, "كل حصص اليوم لها مذكرة بالفعل");
    const plans = await generate(missingList);
    const done = missingList.filter((e) => plans[e.id]);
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
              <h1 className="text-lg font-black">📒 الدفتر اليومي والمذكرات</h1>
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
            <Link
              href="/admin/diary/progression"
              className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50"
            >
              <ListChecks className="h-4 w-4" />
              التدرج السنوي
            </Link>
            <button
              type="button"
              disabled={sessions.length === 0}
              onClick={() => setPrint({ kind: "summary" })}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-black text-emerald-800 hover:bg-emerald-50 disabled:opacity-40"
            >
              <Printer className="h-4 w-4" />
              ملخص اليوم
            </button>
            <button
              type="button"
              disabled={sessions.length === 0}
              onClick={() => setPrint({ kind: "memos", ids: sessions.map((e) => e.id) })}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-black text-white hover:bg-emerald-800 disabled:opacity-40"
            >
              <FileText className="h-4 w-4" />
              طباعة مذكرات اليوم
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
              صياغة المذكرات الفارغة ({missingList.length})
            </button>
          )}
        </div>

        {aiEnabled === false && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-[11px] font-bold leading-relaxed text-amber-900">
            الصياغة بالذكاء الاصطناعي غير مفعّلة بعد (تحتاج مفتاح ANTHROPIC_API_KEY في إعدادات Vercel). إلى ذلك الحين يُعطيك زر المسودة مذكرة جاهزة حسب نوع الحصة (الكفاءة، المركبات، الوسائل، جدول المراحل) تعدّلها كما تشاء.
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
            {sessions.map((raw) => {
              const e = entryOf(raw);
              const p = planOf(raw);
              const filled = memoHasContent(drafts[raw.id]?.plan || raw.daily);
              return (
                <section key={e.id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xs">
                  <header className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 bg-gray-50 px-4 py-3">
                    <button type="button" onClick={() => setOpen((o) => ({ ...o, [e.id]: !isOpen(raw) }))} className="flex min-w-0 items-center gap-2 text-right">
                      <ChevronDown className={`h-4 w-4 shrink-0 text-gray-400 transition ${isOpen(raw) ? "" : "-rotate-90"}`} />
                      <span className="rounded-lg bg-white px-2 py-0.5 font-mono text-xs font-black text-gray-800 ring-1 ring-gray-200">{e.periodTime}</span>
                      <ClassBadge className={e.className} />
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-black">{e.lessonTitle}</h2>
                        <p className="truncate text-[11px] text-gray-500">
                          {[e.section, e.sessionType, e.lessonNoteNumber && `مذكرة ${e.lessonNoteNumber}`].filter(Boolean).join(" • ")}
                        </p>
                      </div>
                    </button>
                    <div className="flex items-center gap-1.5">
                      {filled && p.source ? (
                        <span className="text-[10px] font-bold text-gray-500">{SOURCE_LABEL[p.source]}</span>
                      ) : (
                        <span className="text-[10px] font-bold text-amber-600">بلا مذكرة</span>
                      )}
                      <button
                        type="button"
                        disabled={busy[e.id]}
                        onClick={() => generateOne(raw)}
                        className="flex items-center gap-1 rounded-lg bg-violet-100 px-2.5 py-1.5 text-[11px] font-black text-violet-800 hover:bg-violet-200 disabled:opacity-50"
                      >
                        {busy[e.id] ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                        {aiEnabled ? "صياغة" : "مسودة"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPrint({ kind: "memos", ids: [e.id] })}
                        className="rounded-lg border border-gray-200 bg-white p-1.5 text-gray-600 hover:bg-gray-50"
                        aria-label="طباعة المذكرة"
                        title="طباعة المذكرة"
                      >
                        <Printer className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={!dirty(raw) || saving}
                        onClick={() => persist([raw])}
                        className="flex items-center gap-1 rounded-lg bg-sky-700 px-2.5 py-1.5 text-[11px] font-black text-white hover:bg-sky-800 disabled:opacity-30"
                      >
                        <Save className="h-3.5 w-3.5" />
                        حفظ
                      </button>
                    </div>
                  </header>

                  {isOpen(raw) && (
                    <div className="p-4">
                      <MemoEditor entry={e} plan={p} onPlan={(x) => editPlan(raw, x)} onEntry={(x) => editEntry(raw, x)} />
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>

      {print?.kind === "memos" && (
        <DiaryPrintShell
          title={print.ids.length > 1 ? `مذكرات ${date}` : `مذكرة ${sessions.find((x) => x.id === print.ids[0])?.className || ""} ${date}`}
          settings={settings}
          onSaveSettings={saveSettings}
          onClose={() => setPrint(null)}
          pages={sessions
            .filter((e) => print.ids.includes(e.id))
            .map((e) => (
              <MemoPrint key={e.id} entry={entryOf(e)} plan={planOf(e)} settings={settings} />
            ))}
        />
      )}

      {print?.kind === "summary" && (
        <DiaryPrintShell title={`الدفتر اليومي ${date}`} settings={settings} onSaveSettings={saveSettings} onClose={() => setPrint(null)}>
          <div style={{ textAlign: "center", fontWeight: 700, fontSize: "13pt", margin: "1mm 0 4mm" }}>الدفتر اليومي — {longArabicDate(date)}</div>
          {sessions.map((raw) => {
            const e = entryOf(raw);
            const p = planOf(raw);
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
                  {p.stages
                    .filter((s) => s.teacher || s.student)
                    .map((s) => (
                      <tr key={s.id}>
                        <td style={{ fontWeight: 700 }}>
                          {s.label}
                          {s.duration ? ` (${s.duration})` : ""}
                        </td>
                        <td style={{ whiteSpace: "pre-wrap" }}>{[s.teacher, s.student && `التلاميذ: ${s.student}`].filter(Boolean).join("\n")}</td>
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
