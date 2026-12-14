"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUp, BookOpen, CalendarDays, ClipboardPaste, FileText, Plus, Printer, Save, ScrollText, Trash2, Wand2, X } from "lucide-react";
import { levelOfClass, longArabicDate, ymd } from "@/lib/diary";
import {
  autoSchedule,
  classesOfLevel,
  compareClass,
  emptyPlan,
  firstTaughtDates,
  flatten,
  levelName,
  newProgressionId,
  parseProgressionText,
  prefillFromLessons,
  statusText,
  weekNumber,
} from "@/lib/progression";
import { curriculumSections } from "@/lib/curriculum";
import type { ProgressionPlan, ProgressionResource, ProgressionSection } from "@/lib/types";
import { ClassBadge, DiaryGate, Toast, useDiary } from "@/components/diary/shared";
import { ProgressChip } from "@/components/diary/ProgressBadges";
import DiaryPrintShell from "@/components/diary/DiaryPrintShell";

const input =
  "rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20";
const btn = "flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-50 disabled:opacity-40";

const move = <T,>(list: T[], i: number, dir: -1 | 1): T[] => {
  const j = i + dir;
  if (j < 0 || j >= list.length) return list;
  const out = [...list];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
};

const num = (v: string): number | undefined => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

export default function ProgressionPage() {
  const { entries, lessons, progression, settings, status, saving, toast, notify, saveSettings, saveProgression } = useDiary();
  const [today, setToday] = useState("");
  const [level, setLevel] = useState(1);
  const [draft, setDraft] = useState<ProgressionPlan | null>(null);
  const [paste, setPaste] = useState<string | null>(null);
  const [auto, setAuto] = useState<{ start: number; per: number; integration: boolean } | null>(null);
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    setToday(ymd(new Date()));
    const q = Number(new URLSearchParams(window.location.search).get("level"));
    if (q >= 1 && q <= 4) setLevel(q);
  }, []);

  const levels = useMemo(() => {
    const s = new Set<number>([1, 2]);
    for (const e of entries) {
      const l = levelOfClass(e.className);
      if (l) s.add(l);
    }
    for (const p of progression) s.add(p.level);
    return [...s].sort();
  }, [entries, progression]);

  const saved = progression.find((p) => p.level === level);
  const plan: ProgressionPlan | null = draft && draft.level === level ? draft : saved || (today ? emptyPlan(level, today) : null);
  const dirty = Boolean(draft && draft.level === level);
  const update = (p: Partial<ProgressionPlan>) => plan && setDraft({ ...plan, ...p });
  const setSections = (sections: ProgressionSection[]) => update({ sections });

  const classes = useMemo(() => classesOfLevel(entries, level), [entries, level]);
  const progress = useMemo(() => (plan && today ? classes.map((c) => compareClass(plan, entries, c, today)) : []), [plan, entries, classes, today]);
  const taught = useMemo(() => (plan ? new Map(classes.map((c) => [c, firstTaughtDates(plan, entries, c)])) : new Map()), [plan, entries, classes]);

  const switchLevel = (l: number) => {
    if (dirty && !window.confirm("لديك تعديلات غير محفوظة على هذا المستوى. تجاهلها؟")) return;
    setDraft(null);
    setLevel(l);
    window.history.replaceState(null, "", `?level=${l}`);
  };

  if (status !== "ready" || !plan) {
    return (
      <main dir="rtl" className="min-h-screen bg-gray-50">
        <DiaryGate status={status === "ready" ? "loading" : status} />
      </main>
    );
  }

  const week = weekNumber(plan.yearStart, today, plan.breaks);
  const flat = flatten(plan);
  const resourceCount = flat.length;

  const prefill = () => {
    const sections = prefillFromLessons(lessons, level);
    if (!sections.length) return notify(false, "لا توجد دروس لهذا المستوى في الموقع");
    if (plan.sections.length && !window.confirm("استبدال التدرج الحالي بدروس الموقع؟")) return;
    setSections(sections);
    notify(true, `أُضيف ${sections.reduce((n, s) => n + s.resources.length, 0)} مورداً، راجعها ثم احفظ`);
  };

  const fromCurriculum = () => {
    const sections = curriculumSections(level);
    if (!sections.length) return notify(false, "المنهاج متوفر هنا للسنتين الأولى والثانية فقط");
    if (plan.sections.length && !window.confirm("استبدال التدرج الحالي بمحتويات المنهاج؟")) return;
    setSections(sections);
    notify(true, `أُضيف ${sections.reduce((n, s) => n + s.resources.length, 0)} مورداً من المنهاج: رتّبها في مقاطعك وحدد الأسابيع ثم احفظ`);
  };

  const applyPaste = (replace: boolean) => {
    const parsed = parseProgressionText(paste || "");
    if (!parsed.length) return notify(false, "لم نجد أسطراً");
    setSections(replace ? parsed : [...plan.sections, ...parsed]);
    setPaste(null);
  };

  const setSection = (i: number, p: Partial<ProgressionSection>) => setSections(plan.sections.map((s, j) => (j === i ? { ...s, ...p } : s)));
  const setResource = (si: number, ri: number, p: Partial<ProgressionResource>) =>
    setSection(si, { resources: plan.sections[si].resources.map((r, j) => (j === ri ? { ...r, ...p } : r)) });

  return (
    <main dir="rtl" className="min-h-screen bg-linear-to-b from-sky-50/50 to-white pb-20 text-gray-900">
      <div className="mx-auto max-w-5xl space-y-4 px-3 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link href="/admin" className="rounded-xl border border-gray-200 bg-white p-2 text-gray-600 hover:bg-gray-50" aria-label="رجوع">
              <ArrowRight className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-black">🗺️ التدرج السنوي</h1>
              <p className="text-[11px] font-medium text-gray-500">المخطط السنوي لبناء التعلمات، مقارنة بما دُوّن فعلاً في الدفتر الأسبوعي.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Link href="/admin/diary/weekly" className={btn}>
              <CalendarDays className="h-4 w-4" />
              المخطط الأسبوعي
            </Link>
            <Link href={`/admin/diary/monthly?level=${level}`} className={btn}>
              <CalendarDays className="h-4 w-4" />
              المخطط الشهري
            </Link>
            <Link href="/admin/diary/daily" className={btn}>
              <FileText className="h-4 w-4" />
              الدفتر اليومي
            </Link>
            <button type="button" onClick={() => setPrinting(true)} disabled={!resourceCount} className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-black text-white hover:bg-emerald-800 disabled:opacity-40">
              <Printer className="h-4 w-4" />
              طباعة التدرج
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-gray-200 bg-white p-3 text-xs shadow-2xs">
          <div className="flex overflow-hidden rounded-xl border border-gray-200">
            {levels.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => switchLevel(l)}
                className={`px-3 py-1.5 font-black ${l === level ? "bg-sky-700 text-white" : "bg-white text-gray-700 hover:bg-gray-50"}`}
              >
                {l}م
              </button>
            ))}
          </div>
          <span className="font-black text-gray-800">{levelName(level)}</span>
          <span className="mx-1 h-5 w-px bg-gray-200" />
          <label className="flex items-center gap-1 font-bold text-gray-600">
            بداية السنة (الأحد):
            <input type="date" className={`${input} font-mono text-xs`} value={plan.yearStart} onChange={(e) => e.target.value && update({ yearStart: e.target.value })} />
          </label>
          <span className="rounded-lg bg-sky-50 px-2 py-1 font-black text-sky-900 ring-1 ring-sky-200">الأسبوع الحالي: {week || "—"}</span>
          <details className="relative">
            <summary className="cursor-pointer list-none rounded-lg border border-gray-200 px-2 py-1 font-bold text-gray-600 hover:bg-gray-50">
              العطل ({plan.breaks?.length || 0})
            </summary>
            <div className="absolute z-20 mt-1 w-72 space-y-2 rounded-xl border border-gray-200 bg-white p-3 shadow-lg">
              <p className="text-[11px] text-gray-500">أسابيع العطل لا تُحسب في ترقيم الأسابيع.</p>
              {(plan.breaks || []).map((b, i) => (
                <div key={i} className="flex items-center gap-1">
                  <input type="date" className={`${input} w-28 font-mono text-[11px]`} value={b.from} onChange={(e) => update({ breaks: plan.breaks!.map((x, j) => (j === i ? { ...x, from: e.target.value } : x)) })} />
                  <span>←</span>
                  <input type="date" className={`${input} w-28 font-mono text-[11px]`} value={b.to} onChange={(e) => update({ breaks: plan.breaks!.map((x, j) => (j === i ? { ...x, to: e.target.value } : x)) })} />
                  <button type="button" onClick={() => update({ breaks: plan.breaks!.filter((_, j) => j !== i) })} className="text-rose-500" aria-label="حذف العطلة">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => update({ breaks: [...(plan.breaks || []), { from: today, to: today }] })} className="text-[11px] font-black text-sky-700">
                + عطلة
              </button>
            </div>
          </details>
          <div className="mr-auto">
            <button
              type="button"
              disabled={!dirty || saving}
              onClick={async () => {
                const r = await saveProgression(plan);
                if (r) setDraft(null);
              }}
              className="flex items-center gap-1.5 rounded-xl bg-sky-700 px-4 py-2 font-black text-white hover:bg-sky-800 disabled:opacity-30"
            >
              <Save className="h-4 w-4" />
              حفظ التدرج
            </button>
          </div>
        </div>

        {/* المقارنة بالواقع */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-2xs">
          <h2 className="mb-2 text-sm font-black">📍 أين وصل كل فوج؟</h2>
          {classes.length === 0 ? (
            <p className="text-xs text-gray-500">لا توجد أفواج من هذا المستوى في الدفتر الأسبوعي.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {progress.map((p) => (
                <div key={p.className} className="space-y-1 rounded-xl border border-gray-100 bg-gray-50 p-3 text-xs">
                  <ProgressChip p={p} />
                  <p className="text-gray-700">
                    <b>آخر مورد مُنجز:</b> {p.reached ? `${p.reached.title}${p.reachedOn ? ` (${longArabicDate(p.reachedOn)})` : ""}` : "—"}
                  </p>
                  <p className="text-gray-700">
                    <b>المبرمج هذا الأسبوع:</b> {p.planned.length ? p.planned.map((r) => r.title).join("، ") : "—"}
                  </p>
                  <p className="text-[10px] text-gray-500">
                    {p.matched} حصة مطابقة{p.unmatched ? ` • ${p.unmatched} حصة لم نعرف موردها (اربطها بدرس أو اكتب "المورد N")` : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* أدوات الإدخال */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={fromCurriculum} className={btn} title="المحتويات المعرفية من منهاج 2016">
            <ScrollText className="h-4 w-4" />
            تعبئة من المنهاج
          </button>
          <button type="button" onClick={prefill} className={btn}>
            <BookOpen className="h-4 w-4" />
            تعبئة من دروس الموقع
          </button>
          <button type="button" onClick={() => setPaste("")} className={btn}>
            <ClipboardPaste className="h-4 w-4" />
            لصق قائمة
          </button>
          <button type="button" disabled={!resourceCount} onClick={() => setAuto({ start: 1, per: 1, integration: true })} className={btn}>
            <Wand2 className="h-4 w-4" />
            توزيع الأسابيع تلقائياً
          </button>
          <span className="text-[11px] font-bold text-gray-500">
            {plan.sections.length} مقطع • {resourceCount} مورد {dirty && <span className="text-amber-700">• غير محفوظ</span>}
          </span>
        </div>

        {paste !== null && (
          <div className="space-y-2 rounded-2xl border border-sky-200 bg-sky-50 p-4">
            <p className="text-[11px] font-bold leading-relaxed text-sky-900">
              سطر يبدأ بـ«المقطع» يفتح مقطعاً جديداً، وكل سطر آخر مورد. الأسابيع اختيارية بعد «|»، مثلاً: <span className="font-mono">الكسور | 5-6</span>
            </p>
            <textarea
              rows={8}
              className={`${input} w-full font-mono text-xs leading-relaxed`}
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
              placeholder={"المقطع 1: الأعداد الطبيعية والعشرية\n1. كتابة وقراءة الأعداد | 1\n2. المقارنة والترتيب | 2"}
            />
            <div className="flex gap-1.5">
              <button type="button" onClick={() => applyPaste(false)} className="rounded-xl bg-sky-700 px-3 py-1.5 text-xs font-black text-white">
                إضافة في النهاية
              </button>
              <button type="button" onClick={() => applyPaste(true)} className="rounded-xl border border-sky-300 bg-white px-3 py-1.5 text-xs font-black text-sky-800">
                استبدال الكل
              </button>
              <button type="button" onClick={() => setPaste(null)} className="rounded-xl px-3 py-1.5 text-xs font-bold text-gray-600">
                إلغاء
              </button>
            </div>
          </div>
        )}

        {auto && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-violet-200 bg-violet-50 p-4 text-xs">
            <label className="flex items-center gap-1 font-bold">
              من الأسبوع
              <input type="number" min={1} className={`${input} w-16`} value={auto.start} onChange={(e) => setAuto({ ...auto, start: num(e.target.value) || 1 })} />
            </label>
            <label className="flex items-center gap-1 font-bold">
              موارد في الأسبوع
              <input type="number" min={1} max={5} className={`${input} w-16`} value={auto.per} onChange={(e) => setAuto({ ...auto, per: num(e.target.value) || 1 })} />
            </label>
            <label className="flex items-center gap-1 font-bold">
              <input type="checkbox" checked={auto.integration} onChange={(e) => setAuto({ ...auto, integration: e.target.checked })} />
              أسبوع إدماج وتقويم بعد كل مقطع
            </label>
            <button
              type="button"
              onClick={() => {
                if (flat.some((r) => r.weekFrom) && !window.confirm("استبدال الأسابيع الحالية؟")) return;
                setSections(autoSchedule(plan.sections, auto.start, auto.per, auto.integration));
                setAuto(null);
              }}
              className="rounded-xl bg-violet-700 px-3 py-1.5 font-black text-white"
            >
              توزيع
            </button>
            <button type="button" onClick={() => setAuto(null)} className="font-bold text-gray-600">
              إلغاء
            </button>
          </div>
        )}

        {/* المقاطع والموارد */}
        {plan.sections.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white py-14 text-center text-sm font-bold text-gray-600">
            التدرج فارغ. ابدأ بـ«تعبئة من المنهاج» أو «تعبئة من دروس الموقع» أو «لصق قائمة».
          </div>
        ) : (
          <div className="space-y-3">
            {plan.sections.map((sec, si) => (
              <section key={sec.id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xs">
                <header className="flex flex-wrap items-center gap-2 border-b border-gray-100 bg-gray-50 px-3 py-2">
                  <input className={`${input} min-w-0 flex-1 font-black`} value={sec.title} onChange={(e) => setSection(si, { title: e.target.value })} aria-label="عنوان المقطع" />
                  <input className={`${input} w-36 text-xs`} placeholder="الميدان" value={sec.field || ""} onChange={(e) => setSection(si, { field: e.target.value || undefined })} aria-label="الميدان" />
                  <button type="button" onClick={() => setSections(move(plan.sections, si, -1))} className="rounded p-1 text-gray-500 hover:bg-gray-200" aria-label="المقطع لأعلى">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => setSections(move(plan.sections, si, 1))} className="rounded p-1 text-gray-500 hover:bg-gray-200" aria-label="المقطع لأسفل">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => window.confirm(`حذف «${sec.title}» بموارده؟`) && setSections(plan.sections.filter((_, j) => j !== si))}
                    className="rounded p-1 text-rose-500 hover:bg-rose-50"
                    aria-label="حذف المقطع"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </header>
                <div className="divide-y divide-gray-100">
                  {sec.resources.map((r, ri) => {
                    const current = r.weekFrom !== undefined && r.weekFrom <= week && (r.weekTo ?? r.weekFrom) >= week;
                    return (
                      <div key={r.id} className={`flex flex-wrap items-center gap-1.5 px-3 py-1.5 ${current ? "bg-amber-50" : ""}`}>
                        <input className={`${input} w-12 text-center text-xs`} value={r.number ?? ""} placeholder={String(ri + 1)} onChange={(e) => setResource(si, ri, { number: num(e.target.value) })} aria-label="رقم المورد" />
                        <input className={`${input} min-w-0 flex-1`} value={r.title} onChange={(e) => setResource(si, ri, { title: e.target.value })} aria-label="المورد" />
                        <span className="text-[10px] font-bold text-gray-500">أسبوع</span>
                        <input className={`${input} w-12 text-center text-xs`} value={r.weekFrom ?? ""} onChange={(e) => setResource(si, ri, { weekFrom: num(e.target.value) })} aria-label="من الأسبوع" />
                        <span className="text-gray-400">←</span>
                        <input className={`${input} w-12 text-center text-xs`} value={r.weekTo ?? ""} onChange={(e) => setResource(si, ri, { weekTo: num(e.target.value) })} aria-label="إلى الأسبوع" />
                        <span className="flex min-w-16 gap-0.5">
                          {classes.map((c) =>
                            taught.get(c)?.has(r.id) ? (
                              <span key={c} title={`${c}: ${taught.get(c)!.get(r.id)}`}>
                                <ClassBadge className={c} small />
                              </span>
                            ) : null
                          )}
                        </span>
                        <button type="button" onClick={() => setSection(si, { resources: move(sec.resources, ri, -1) })} className="rounded p-1 text-gray-400 hover:bg-gray-100" aria-label="لأعلى">
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button type="button" onClick={() => setSection(si, { resources: move(sec.resources, ri, 1) })} className="rounded p-1 text-gray-400 hover:bg-gray-100" aria-label="لأسفل">
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button type="button" onClick={() => setSection(si, { resources: sec.resources.filter((_, j) => j !== ri) })} className="rounded p-1 text-rose-400 hover:bg-rose-50" aria-label="حذف المورد">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setSection(si, { resources: [...sec.resources, { id: newProgressionId("res"), title: "مورد جديد" }] })}
                    className="flex w-full items-center gap-1 px-3 py-2 text-[11px] font-black text-sky-700 hover:bg-sky-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    مورد
                  </button>
                </div>
              </section>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={() => setSections([...plan.sections, { id: newProgressionId("sec"), title: `المقطع ${plan.sections.length + 1}`, resources: [] }])}
          className="flex items-center gap-1 rounded-xl border border-dashed border-sky-300 px-3 py-2 text-xs font-black text-sky-700 hover:bg-sky-50"
        >
          <Plus className="h-4 w-4" />
          مقطع جديد
        </button>
      </div>

      {printing && (
        <DiaryPrintShell landscape title={`التدرج السنوي ${level}م`} settings={settings} onSaveSettings={saveSettings} onClose={() => setPrinting(false)}>
          <div style={{ textAlign: "center", fontWeight: 700, fontSize: "13pt", margin: "1mm 0 3mm" }}>
            التدرج السنوي لبناء التعلمات — {levelName(level)}
          </div>
          <table style={{ fontSize: "9pt", tableLayout: "fixed" }}>
            <colgroup>
              <col style={{ width: "48mm" }} />
              <col style={{ width: "10mm" }} />
              <col />
              <col style={{ width: "20mm" }} />
              {classes.map((c) => (
                <col key={c} style={{ width: "22mm" }} />
              ))}
              <col style={{ width: "30mm" }} />
            </colgroup>
            <thead>
              <tr style={{ background: "#e5e7eb", fontWeight: 700, textAlign: "center" }}>
                <th>المقطع</th>
                <th>رقم</th>
                <th>المورد</th>
                <th>الأسابيع</th>
                {classes.map((c) => (
                  <th key={c}>إنجاز {c}</th>
                ))}
                <th>ملاحظات</th>
              </tr>
            </thead>
            <tbody>
              {plan.sections.map((sec) =>
                sec.resources.map((r, ri) => (
                  <tr key={r.id} className="dp-avoid">
                    {ri === 0 && (
                      <td rowSpan={sec.resources.length} style={{ fontWeight: 700, verticalAlign: "middle" }}>
                        {sec.title}
                        {sec.field ? <div style={{ fontWeight: 400, fontSize: "8pt" }}>{sec.field}</div> : null}
                      </td>
                    )}
                    <td style={{ textAlign: "center" }}>{r.number ?? ri + 1}</td>
                    <td>{r.title}</td>
                    <td style={{ textAlign: "center", fontFamily: "Arial" }}>
                      {r.weekFrom ? (r.weekTo && r.weekTo !== r.weekFrom ? `${r.weekFrom} - ${r.weekTo}` : r.weekFrom) : ""}
                    </td>
                    {classes.map((c) => (
                      <td key={c} style={{ textAlign: "center", fontFamily: "Arial", fontSize: "8pt" }}>
                        {taught.get(c)?.get(r.id) || ""}
                      </td>
                    ))}
                    <td />
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {progress.length > 0 && (
            <div className="dp-avoid" style={{ fontSize: "9pt", marginTop: "3mm" }}>
              <b>الوضعية عند الأسبوع {week} ({longArabicDate(today)}):</b> {progress.map((p) => `${p.className}: ${statusText(p)}`).join(" — ")}
            </div>
          )}
          <div className="dp-avoid" style={{ display: "flex", gap: "6mm", marginTop: "6mm", fontSize: "9.5pt", fontWeight: 700 }}>
            {[
              ["الأستاذ(ة)", settings.teacherName],
              ["المدير", settings.principalName],
              ["المفتش", settings.inspectorName],
            ].map(([k, v]) => (
              <div key={k} style={{ flex: 1, border: "0.6pt solid #000", height: "24mm", padding: "2mm" }}>
                {k}: {v || ""}
                <div style={{ fontWeight: 400, fontSize: "8pt", marginTop: "1mm" }}>التاريخ والإمضاء:</div>
              </div>
            ))}
          </div>
        </DiaryPrintShell>
      )}

      <Toast toast={toast} />
    </main>
  );
}
