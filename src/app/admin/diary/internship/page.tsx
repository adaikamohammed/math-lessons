"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, Plus, Printer, Save, Trash2 } from "lucide-react";
import { longArabicDate, ymd } from "@/lib/diary";
import {
  EVAL_GROUPS,
  EVAL_LEVELS,
  INFO_FIELDS,
  SEMINAR_GRID,
  SEMINAR_HEADER,
  SEMINAR_MONTHS,
  SESSIONS,
  evalSummary,
  internshipProgress,
  sessionDone,
  withAllSessions,
  type EvalLevel,
  type InternshipNotebook,
  type InternshipSession,
  type Seminar,
} from "@/lib/internship";
import { DiaryGate, Toast, useDiary } from "@/components/diary/shared";
import DiaryPrintShell from "@/components/diary/DiaryPrintShell";

const input =
  "w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20";
const area = `${input} leading-relaxed`;
const lbl = "mb-1 block text-[11px] font-black text-slate-600";

type Tab = "card" | "calendar" | "evaluation" | "seminars";
const TABS: { key: Tab; label: string }[] = [
  { key: "card", label: "بطاقة المرافقة" },
  { key: "calendar", label: "رزنامة المرافقة" },
  { key: "evaluation", label: "بطاقة التقويم" },
  { key: "seminars", label: "الندوات الداخلية" },
];

type PrintKind = "card" | "calendar" | "evaluation" | "seminarCalendar" | { seminar: string };

const newId = (p: string) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
const dots = (v?: string) => v || "..................";

export default function InternshipPage() {
  const { internship, settings, status, saving, toast, saveSettings, saveInternship } = useDiary();
  const [draft, setDraft] = useState<InternshipNotebook | null>(null);
  const [tab, setTab] = useState<Tab>("card");
  const [openSession, setOpenSession] = useState<number | null>(null);
  const [openSeminar, setOpenSeminar] = useState<string | null>(null);
  const [printing, setPrinting] = useState<PrintKind | null>(null);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (TABS.some((x) => x.key === t)) setTab(t as Tab);
  }, []);

  const nb = useMemo(() => withAllSessions(draft || internship), [draft, internship]);
  const update = (p: Partial<InternshipNotebook>) => setDraft({ ...nb, ...p });
  const setSession = (n: number, p: Partial<InternshipSession>) => update({ sessions: nb.sessions.map((s) => (s.n === n ? { ...s, ...p } : s)) });
  const setValue = (n: number, key: string, v: string) => {
    const s = nb.sessions.find((x) => x.n === n)!;
    setSession(n, { values: { ...s.values, [key]: v } });
  };
  const setSeminar = (id: string, p: Partial<Seminar>) => update({ seminars: nb.seminars.map((s) => (s.id === id ? { ...s, ...p } : s)) });
  const progress = internshipProgress(nb);

  const showSession = (n: number) => {
    setTab("card");
    window.history.replaceState(null, "", "?tab=card");
    setOpenSession(n);
    setTimeout(() => document.getElementById(`session-${n}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  const switchTab = (t: Tab) => {
    setTab(t);
    window.history.replaceState(null, "", `?tab=${t}`);
  };

  if (status !== "ready") {
    return (
      <main dir="rtl" className="min-h-screen bg-gray-50">
        <DiaryGate status={status} />
      </main>
    );
  }

  const printLabel: Record<Tab, string> = {
    card: "طباعة البطاقة",
    calendar: "طباعة الرزنامة",
    evaluation: "طباعة بطاقة التقويم",
    seminars: "طباعة رزنامة الندوات",
  };

  return (
    <main dir="rtl" className="min-h-screen bg-linear-to-b from-amber-50/40 to-white pb-24 text-gray-900">
      <div className="mx-auto max-w-5xl space-y-4 px-3 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link href="/admin" className="rounded-xl border border-gray-200 bg-white p-2 text-gray-600 hover:bg-gray-50" aria-label="رجوع">
              <ArrowRight className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-black">🎓 دفتر التربص</h1>
              <p className="text-[11px] font-medium text-gray-500">بطاقة مرافقة الأستاذ المتربص (مرحلة التعليم المتوسط) ووثائقها.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPrinting(tab === "seminars" ? "seminarCalendar" : tab)}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-black text-emerald-800 hover:bg-emerald-50"
            >
              <Printer className="h-4 w-4" />
              {printLabel[tab]}
            </button>
            <button
              type="button"
              disabled={!draft || saving}
              onClick={async () => {
                if (draft && (await saveInternship(nb))) setDraft(null);
              }}
              className="flex items-center gap-1.5 rounded-xl bg-sky-700 px-4 py-2 text-xs font-black text-white hover:bg-sky-800 disabled:opacity-30"
            >
              <Save className="h-4 w-4" />
              حفظ {draft && <span className="text-sky-200">•</span>}
            </button>
          </div>
        </div>

        {/* التقدم */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-black">
              الحصص المنجزة: {progress.done} / {progress.total}
            </span>
            <span className="text-gray-500">{progress.next ? `التالية: الحصة ${progress.next.n} — ${progress.next.title}` : "اكتملت حصص المرافقة ✅"}</span>
          </div>
          <div className="mt-2 flex gap-1">
            {nb.sessions.map((s) => (
              <button
                key={s.n}
                type="button"
                onClick={() => showSession(s.n)}
                title={`الحصة ${s.n}: ${SESSIONS[s.n - 1].title}`}
                className={`h-6 flex-1 rounded text-[10px] font-black ${sessionDone(s) ? "bg-emerald-600 text-white" : s.proposedDate ? "bg-amber-100 text-amber-800" : "bg-gray-100 text-gray-500"}`}
              >
                {s.n}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1 rounded-2xl border border-gray-200 bg-white p-1 text-xs shadow-2xs">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => switchTab(t.key)}
              className={`flex-1 rounded-xl px-3 py-2 font-black ${tab === t.key ? "bg-amber-600 text-white" : "text-gray-700 hover:bg-gray-50"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* ───── بطاقة المرافقة ───── */}
        {tab === "card" && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-2xs">
              <h2 className="mb-3 text-sm font-black">معلومات</h2>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                {INFO_FIELDS.map((f) => (
                  <div key={f.key + f.label} className={f.wide ? "col-span-2" : ""}>
                    <label className={lbl}>{f.label}</label>
                    <input className={input} value={nb.info[f.key] || ""} onChange={(e) => update({ info: { ...nb.info, [f.key]: e.target.value } })} />
                  </div>
                ))}
              </div>
            </section>

            {SESSIONS.map((d) => {
              const s = nb.sessions.find((x) => x.n === d.n)!;
              const open = openSession === d.n;
              return (
                <section key={d.n} id={`session-${d.n}`} className={`scroll-mt-4 overflow-hidden rounded-2xl border bg-white shadow-2xs ${sessionDone(s) ? "border-emerald-300" : "border-gray-200"}`}>
                  <button type="button" onClick={() => setOpenSession(open ? null : d.n)} className="flex w-full items-center gap-2 bg-gray-50 px-4 py-3 text-right">
                    <ChevronDown className={`h-4 w-4 shrink-0 text-gray-400 transition ${open ? "" : "-rotate-90"}`} />
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-black ${sessionDone(s) ? "bg-emerald-600 text-white" : "bg-gray-200 text-gray-700"}`}>
                      {sessionDone(s) ? <Check className="h-3.5 w-3.5" /> : d.n}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-black">
                      الحصة {d.n}: {d.title}
                    </span>
                    <span className="text-[11px] text-gray-500">{s.date ? longArabicDate(s.date) : s.proposedDate ? `مقترحة: ${s.proposedDate}` : ""}</span>
                  </button>
                  {open && (
                    <div className="space-y-3 p-4">
                      <p className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">{d.description}</p>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className={lbl}>التاريخ</label>
                          <input type="date" className={input} value={s.date || ""} onChange={(e) => setSession(d.n, { date: e.target.value || undefined })} />
                        </div>
                        <div>
                          <label className={lbl}>من الساعة</label>
                          <input type="time" className={input} value={s.from || ""} onChange={(e) => setSession(d.n, { from: e.target.value })} />
                        </div>
                        <div>
                          <label className={lbl}>إلى الساعة</label>
                          <input type="time" className={input} value={s.to || ""} onChange={(e) => setSession(d.n, { to: e.target.value })} />
                        </div>
                      </div>
                      <div className="grid gap-2 md:grid-cols-3">
                        {d.fields.map((f) =>
                          f.kind === "line" ? (
                            <div key={f.key}>
                              <label className={lbl}>{f.label}</label>
                              <input className={input} value={s.values?.[f.key] || ""} onChange={(e) => setValue(d.n, f.key, e.target.value)} />
                            </div>
                          ) : null
                        )}
                      </div>
                      {d.fields.some((f) => f.kind === "yesno") && (
                        <div className="space-y-1 rounded-xl border border-gray-200 p-3">
                          {d.fields
                            .filter((f) => f.kind === "yesno")
                            .map((f) => (
                              <div key={f.key} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span>{f.label}</span>
                                <span className="flex gap-1">
                                  {["نعم", "جزئياً", "لا"].map((v) => (
                                    <button
                                      key={v}
                                      type="button"
                                      onClick={() => setValue(d.n, f.key, s.values?.[f.key] === v ? "" : v)}
                                      className={`rounded-lg px-2 py-0.5 font-black ring-1 ${s.values?.[f.key] === v ? "bg-sky-700 text-white ring-sky-700" : "bg-white text-gray-600 ring-gray-200"}`}
                                    >
                                      {v}
                                    </button>
                                  ))}
                                </span>
                              </div>
                            ))}
                        </div>
                      )}
                      {d.fields
                        .filter((f) => !f.kind || f.kind === "text")
                        .map((f) => (
                          <div key={f.key}>
                            <label className={lbl}>{f.label}</label>
                            <textarea rows={2} className={area} value={s.values?.[f.key] || ""} onChange={(e) => setValue(d.n, f.key, e.target.value)} />
                          </div>
                        ))}
                      <div>
                        <label className={lbl}>ملاحظات الأستاذ المكون</label>
                        <textarea rows={3} className={area} value={s.notes || ""} onChange={(e) => setSession(d.n, { notes: e.target.value })} />
                      </div>
                      {d.request && <p className="text-[11px] font-bold text-rose-700">ملاحظة هامة: {d.request}</p>}
                      <label className="flex items-center gap-2 text-xs font-black">
                        <input type="checkbox" checked={Boolean(s.done)} onChange={(e) => setSession(d.n, { done: e.target.checked || undefined })} />
                        أُنجزت هذه الحصة
                      </label>
                    </div>
                  )}
                </section>
              );
            })}

            <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-2xs">
              <label className={lbl}>ملاحظات وتوجيهات (في نهاية عملية المرافقة يسجل الأستاذ المكون مجموعة من الملاحظات والتوجيهات)</label>
              <textarea rows={4} className={area} value={nb.finalNotes || ""} onChange={(e) => update({ finalNotes: e.target.value })} />
            </section>
          </div>
        )}

        {/* ───── الرزنامة ───── */}
        {tab === "calendar" && (
          <section className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-2xs">
            <table className="w-full min-w-[640px] text-xs">
              <thead className="bg-gray-50 text-[11px] font-black text-gray-600">
                <tr>
                  <th className="p-2 text-right">الحصة</th>
                  <th className="p-2 text-right">التاريخ المقترح</th>
                  <th className="p-2 text-right">التاريخ البديل</th>
                  <th className="p-2 text-right">ملاحظات (سبب تغيير التاريخ)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {nb.sessions.map((s) => (
                  <tr key={s.n}>
                    <td className="p-2">
                      <button
                        type="button"
                        onClick={() => showSession(s.n)}
                        className="text-right font-black text-sky-800 hover:underline"
                      >
                        الحصة {String(s.n).padStart(2, "0")}
                      </button>
                      <div className="text-[10px] text-gray-500">{SESSIONS[s.n - 1].title}</div>
                    </td>
                    <td className="p-2">
                      <input type="date" className={input} value={s.proposedDate || ""} onChange={(e) => setSession(s.n, { proposedDate: e.target.value || undefined })} />
                    </td>
                    <td className="p-2">
                      <input type="date" className={input} value={s.altDate || ""} onChange={(e) => setSession(s.n, { altDate: e.target.value || undefined })} />
                    </td>
                    <td className="p-2">
                      <input className={input} value={s.changeReason || ""} onChange={(e) => setSession(s.n, { changeReason: e.target.value })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {/* ───── بطاقة التقويم ───── */}
        {tab === "evaluation" && (
          <section className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-2xs">
            <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
              <div>
                <label className={lbl}>مديرية التربية لولاية</label>
                <input className={input} value={nb.directorate || ""} onChange={(e) => update({ directorate: e.target.value })} />
              </div>
              <div>
                <label className={lbl}>تاريخ التقويم</label>
                <input type="date" className={input} value={nb.evaluation.date || ""} onChange={(e) => update({ evaluation: { ...nb.evaluation, date: e.target.value || undefined } })} />
              </div>
            </div>
            <p className="text-[11px] text-gray-500">عمود «تقويم المكون» يُطبع في البطاقة الرسمية. عمود «تقويمي الذاتي» لك فقط، لمقارنة نظرتك بنظرة المكون.</p>
            <EvalSummaryRow nb={nb} />
            {EVAL_GROUPS.map((g) => (
              <div key={g.title} className="overflow-hidden rounded-xl border border-gray-200">
                <div className="bg-gray-50 px-3 py-2 text-xs font-black">{g.title}</div>
                {g.items.map((it) => (
                  <div key={it.n} className="flex flex-wrap items-center gap-2 border-t border-gray-100 px-3 py-2 text-xs">
                    <span className="w-6 font-mono font-black text-gray-500">{it.n}</span>
                    <span className="min-w-40 flex-1">{it.text}</span>
                    {(["mentor", "self"] as const).map((who) => (
                      <span key={who} className="flex items-center gap-1">
                        <span className="text-[10px] font-bold text-gray-400">{who === "mentor" ? "المكون" : "ذاتي"}</span>
                        {EVAL_LEVELS.map((l) => {
                          const on = nb.evaluation[who][it.n] === l.key;
                          return (
                            <button
                              key={l.key}
                              type="button"
                              title={l.label}
                              onClick={() => {
                                const next = { ...nb.evaluation[who] };
                                if (on) delete next[it.n];
                                else next[it.n] = l.key;
                                update({ evaluation: { ...nb.evaluation, [who]: next } });
                              }}
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ring-1 ${on ? LEVEL_TONE[l.key] : "bg-white text-gray-500 ring-gray-200"}`}
                            >
                              {l.label}
                            </button>
                          );
                        })}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </section>
        )}

        {/* ───── الندوات الداخلية ───── */}
        {tab === "seminars" && (
          <div className="space-y-3">
            <p className="text-[11px] text-gray-500">
              رزنامة الندوات الداخلية بين أساتذة المادة (من أكتوبر إلى ماي)، ولكل ندوة «وثيقة تقييم أستاذ للدرس والوثائق التربوية» يملؤها الأساتذة الزائرون.
            </p>
            {nb.seminars.map((sm) => {
              const open = openSeminar === sm.id;
              return (
                <section key={sm.id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xs">
                  <div className="flex flex-wrap items-center gap-2 bg-gray-50 px-3 py-2">
                    <button type="button" onClick={() => setOpenSeminar(open ? null : sm.id)} className="rounded p-1 text-gray-500" aria-label="فتح">
                      <ChevronDown className={`h-4 w-4 transition ${open ? "" : "-rotate-90"}`} />
                    </button>
                    <select className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-black" value={sm.month} onChange={(e) => setSeminar(sm.id, { month: e.target.value })} aria-label="الشهر">
                      {SEMINAR_MONTHS.map((m) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                    <input type="date" className="rounded-lg border border-slate-300 px-2 py-1 text-xs" value={sm.header.date || ""} onChange={(e) => setSeminar(sm.id, { header: { ...sm.header, date: e.target.value } })} aria-label="التاريخ" />
                    <input className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2 py-1 text-xs" placeholder="الموضوع المحتمل" value={sm.topic || ""} onChange={(e) => setSeminar(sm.id, { topic: e.target.value })} />
                    <button type="button" onClick={() => setPrinting({ seminar: sm.id })} className="rounded-lg border border-gray-200 bg-white p-1.5 text-gray-600" aria-label="طباعة وثيقة التقييم" title="طباعة وثيقة التقييم">
                      <Printer className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => window.confirm("حذف هذه الندوة؟") && update({ seminars: nb.seminars.filter((x) => x.id !== sm.id) })}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                      aria-label="حذف الندوة"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {open && (
                    <div className="space-y-3 p-4">
                      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                        {SEMINAR_HEADER.filter((f) => f.key !== "date").map((f) => (
                          <div key={f.key} className={f.wide ? "col-span-2" : ""}>
                            <label className={lbl}>{f.label}</label>
                            <input className={input} value={sm.header[f.key] || ""} onChange={(e) => setSeminar(sm.id, { header: { ...sm.header, [f.key]: e.target.value } })} />
                          </div>
                        ))}
                      </div>
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-2 text-[11px] font-black text-slate-600">
                          <span>إنجاز أنشطة التعلم</span>
                          <span>ملاحظات وتقويم</span>
                        </div>
                        {sm.activities.map((a, i) => (
                          <div key={a.id} className="grid grid-cols-2 gap-2">
                            <textarea rows={2} className={area} value={a.activity} onChange={(e) => setSeminar(sm.id, { activities: sm.activities.map((x, j) => (j === i ? { ...x, activity: e.target.value } : x)) })} />
                            <textarea rows={2} className={area} value={a.remark} onChange={(e) => setSeminar(sm.id, { activities: sm.activities.map((x, j) => (j === i ? { ...x, remark: e.target.value } : x)) })} />
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => setSeminar(sm.id, { activities: [...sm.activities, { id: newId("a"), activity: "", remark: "" }] })}
                          className="flex items-center gap-1 text-[11px] font-black text-sky-700"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          نشاط
                        </button>
                      </div>
                      <div className="grid gap-2 md:grid-cols-2">
                        {SEMINAR_GRID.map((g) => (
                          <div key={g.title} className="rounded-xl border border-gray-200 p-2">
                            <div className="mb-1 text-[11px] font-black">{g.title}</div>
                            {g.items.map((it) => (
                              <div key={it.key} className="flex items-center gap-2 py-0.5 text-xs">
                                <span className="w-40 shrink-0">{it.label}</span>
                                <input className={`${input} py-0.5 text-xs`} value={sm.grid[it.key] || ""} onChange={(e) => setSeminar(sm.id, { grid: { ...sm.grid, [it.key]: e.target.value } })} />
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                      <div>
                        <label className={lbl}>التوجيهات المقدمة للأستاذ(ة)</label>
                        <textarea rows={3} className={area} value={sm.guidance || ""} onChange={(e) => setSeminar(sm.id, { guidance: e.target.value })} />
                      </div>
                      <div>
                        <label className={lbl}>ملاحظات (في الرزنامة)</label>
                        <input className={input} value={sm.calendarNotes || ""} onChange={(e) => setSeminar(sm.id, { calendarNotes: e.target.value })} />
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
            <button
              type="button"
              onClick={() => {
                const id = newId("sem");
                const m = new Date().getMonth();
                const month = ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "", "", "", "", "أكتوبر", "نوفمبر", "ديسمبر"][m] || "أكتوبر";
                update({ seminars: [...nb.seminars, { id, month, header: { date: ymd(new Date()) }, activities: [], grid: {} }] });
                setOpenSeminar(id);
              }}
              className="flex items-center gap-1 rounded-xl border border-dashed border-sky-300 px-3 py-2 text-xs font-black text-sky-700 hover:bg-sky-50"
            >
              <Plus className="h-4 w-4" />
              ندوة جديدة
            </button>
          </div>
        )}
      </div>

      {printing && (
        <InternshipPrint
          kind={printing}
          nb={nb}
          settings={settings}
          onSaveSettings={saveSettings}
          onClose={() => setPrinting(null)}
        />
      )}
      <Toast toast={toast} />
    </main>
  );
}

const LEVEL_TONE: Record<EvalLevel, string> = {
  full: "bg-emerald-600 text-white ring-emerald-600",
  partial: "bg-amber-500 text-white ring-amber-500",
  none: "bg-rose-600 text-white ring-rose-600",
};

function EvalSummaryRow({ nb }: { nb: InternshipNotebook }) {
  return (
    <div className="flex flex-wrap gap-3 text-[11px] font-bold">
      {(["mentor", "self"] as const).map((who) => {
        const s = evalSummary(nb.evaluation[who]);
        return (
          <span key={who} className="rounded-lg bg-gray-50 px-2 py-1 ring-1 ring-gray-200">
            {who === "mentor" ? "المكون" : "ذاتي"}: {s.full} متحكم • {s.partial} جزئياً • {s.none} غير متحكم{s.empty ? ` • ${s.empty} بلا تقدير` : ""}
          </span>
        );
      })}
    </div>
  );
}

// ───────── الطباعة ─────────

const th: React.CSSProperties = { background: "#e5e7eb", fontWeight: 700, textAlign: "center" };
const cell: React.CSSProperties = { whiteSpace: "pre-wrap" };

function OfficialHead({ sub }: { sub?: string }) {
  return (
    <div style={{ textAlign: "center", fontWeight: 700, fontSize: "10.5pt", lineHeight: 1.5, marginBottom: "3mm" }}>
      <div>الجمهورية الجزائرية الديمقراطية الشعبية</div>
      <div>وزارة التربية الوطنية</div>
      {sub && <div>{sub}</div>}
    </div>
  );
}

function InternshipPrint({
  kind,
  nb,
  settings,
  onSaveSettings,
  onClose,
}: {
  kind: PrintKind;
  nb: InternshipNotebook;
  settings: Parameters<typeof DiaryPrintShell>[0]["settings"];
  onSaveSettings: Parameters<typeof DiaryPrintShell>[0]["onSaveSettings"];
  onClose: () => void;
}) {
  const i = nb.info;
  const shell = (title: string, pages: React.ReactNode[], landscape = false) => (
    <DiaryPrintShell title={title} landscape={landscape} settings={settings} onSaveSettings={onSaveSettings} onClose={onClose} pages={pages} noHeader />
  );

  if (kind === "card") {
    const info = (
      <div key="info" style={{ fontSize: "10pt", lineHeight: 2 }}>
        <OfficialHead sub="المفتشية العامة للبيداغوجيا" />
        <div style={{ textAlign: "center", fontWeight: 700, fontSize: "14pt", margin: "2mm 0 4mm" }}>بطاقة مرافقة الأستاذ المتربص (مرحلة التعليم المتوسط)</div>
        <table style={{ tableLayout: "fixed" }}>
          <tbody>
            <tr>
              <td>الولاية: {dots(i.wilaya)}</td>
              <td>البلدية: {dots(i.commune)}</td>
              <td>المؤسسة: {dots(i.school)}</td>
            </tr>
            <tr>
              <td colSpan={2}>اسم ولقب الأستاذ المتربص: {dots(i.traineeName)}</td>
              <td>تاريخ ومكان الميلاد: {dots(i.birth)}</td>
            </tr>
            <tr>
              <td>تاريخ بداية التربص: {dots(i.startDate)}</td>
              <td>تأشيرة الوظيف العمومي رقم: {dots(i.visaNumber)}</td>
              <td>بتاريخ: {dots(i.visaDate)}</td>
            </tr>
            <tr>
              <td>الشهادة المتحصل عليها: {dots(i.degree)}</td>
              <td>بتاريخ: {dots(i.degreeDate)}</td>
              <td>من جامعة: {dots(i.university)}</td>
            </tr>
            <tr>
              <td colSpan={2}>الأستاذ المرافق (المكون): {dots(i.mentorName)}</td>
              <td>مؤسسة العمل: {dots(i.mentorSchool)}</td>
            </tr>
            <tr>
              <td colSpan={2}>المفتش المشرف: {dots(i.inspectorName)}</td>
              <td>المادة: {dots(i.subject)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    );
    const sessionsTable = (
      <table key="sessions" style={{ fontSize: "9pt", tableLayout: "fixed" }}>
        <colgroup>
          <col />
          <col style={{ width: "32mm" }} />
        </colgroup>
        <tbody>
          {SESSIONS.map((d) => {
            const s = nb.sessions.find((x) => x.n === d.n)!;
            return (
              <tr key={d.n} className="dp-avoid">
                <td>
                  <div style={{ fontWeight: 700, fontSize: "10pt" }}>
                    الحصة {d.n}: {d.title}
                  </div>
                  <div>
                    التاريخ: {s.date ? longArabicDate(s.date) : dots()} — الفترة: من الساعة {dots(s.from)} إلى الساعة {dots(s.to)}
                  </div>
                  {d.fields.some((f) => f.kind === "line") && (
                    <div>{d.fields.filter((f) => f.kind === "line").map((f) => `${f.label}: ${dots(s.values?.[f.key])}`).join(" — ")}</div>
                  )}
                  <div style={{ fontSize: "8.5pt", margin: "1mm 0" }}>{d.description}</div>
                  {d.fields
                    .filter((f) => f.kind === "yesno")
                    .map((f) => (
                      <div key={f.key}>
                        - {f.label} <b>{s.values?.[f.key] || ""}</b>
                      </div>
                    ))}
                  {d.fields
                    .filter((f) => !f.kind || f.kind === "text")
                    .map((f) => (
                      <div key={f.key} style={cell}>
                        <b>{f.label}:</b> {s.values?.[f.key] || dots()}
                      </div>
                    ))}
                  <div style={cell}>
                    <b>ملاحظات الأستاذ المكون:</b> {s.notes || dots()}
                  </div>
                  {d.request && <div style={{ fontSize: "8.5pt" }}>ملاحظة هامة: {d.request}</div>}
                </td>
                <td style={{ textAlign: "center", fontWeight: 700, verticalAlign: "top" }}>إمضاء الأستاذ المرافق</td>
              </tr>
            );
          })}
          <tr className="dp-avoid">
            <td style={{ ...cell, height: "30mm" }}>
              <b>ملاحظات وتوجيهات:</b> {nb.finalNotes || ""}
            </td>
            <td style={{ textAlign: "center", fontWeight: 700 }}>إمضاء الأستاذ المرافق</td>
          </tr>
        </tbody>
      </table>
    );
    const stamps = (
      <div key="stamps" className="dp-avoid" style={{ display: "flex", gap: "8mm", marginTop: "5mm", fontSize: "9.5pt", fontWeight: 700 }}>
        <div style={{ flex: 1, border: "0.6pt solid #000", height: "28mm", padding: "2mm", textAlign: "center" }}>
          ختم مدير المؤسسة وإمضاؤه
          <div style={{ fontWeight: 400, fontSize: "8pt" }}>(المؤسسة التي تمت فيها عملية المرافقة)</div>
        </div>
        <div style={{ flex: 1, border: "0.6pt solid #000", height: "28mm", padding: "2mm", textAlign: "center" }}>ختم المفتش وإمضاؤه</div>
      </div>
    );
    return shell("بطاقة مرافقة الأستاذ المتربص", [
      <div key="p1">{info}</div>,
      <div key="p2">
        {sessionsTable}
        {stamps}
      </div>,
    ]);
  }

  if (kind === "calendar") {
    return shell("رزنامة مرافقة الأستاذ المتربص", [
      <div key="c" style={{ fontSize: "10pt" }}>
        <OfficialHead sub={`مديرية التربية لولاية: ${dots(nb.directorate || i.wilaya)}`} />
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, margin: "2mm 0" }}>
          <span>الأستاذ المتربص: {dots(i.traineeName)}</span>
          <span>مؤسسة العمل: {dots(i.school)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, marginBottom: "3mm" }}>
          <span>الأستاذ المكون: {dots(i.mentorName)}</span>
          <span>مؤسسة العمل: {dots(i.mentorSchool)}</span>
        </div>
        <div style={{ textAlign: "center", fontWeight: 700, fontSize: "13pt", marginBottom: "3mm" }}>رزنامة مرافقة الأستاذ المتربص</div>
        <table style={{ tableLayout: "fixed" }}>
          <thead>
            <tr>
              <th style={th}>الحصص</th>
              <th style={th}>التاريخ المقترح</th>
              <th style={th}>التاريخ البديل</th>
              <th style={th}>ملاحظات (سبب تغيير التاريخ)</th>
            </tr>
          </thead>
          <tbody>
            {nb.sessions.map((s) => (
              <tr key={s.n} style={{ height: "9mm" }}>
                <td style={{ fontWeight: 700 }}>الحصة {String(s.n).padStart(2, "0")}</td>
                <td style={{ textAlign: "center", fontFamily: "Arial" }}>{s.proposedDate || ""}</td>
                <td style={{ textAlign: "center", fontFamily: "Arial" }}>{s.altDate || ""}</td>
                <td>{s.changeReason || ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ol style={{ fontSize: "8.5pt", margin: "3mm 0", paddingRight: "5mm" }}>
          <li>تحدد هذه الرزنامة تواريخ اللقاءات المبرمجة بين الأستاذ المكون والأستاذ المتربص.</li>
          <li>تحدد هذه التواريخ في بداية السنة الدراسية أثناء اللقاء الذي يجمع الأستاذين بالمفتش كما ورد في دليل مرافقة الأستاذ المتربص.</li>
          <li>في حالة تعذر احترام موعد من المواعيد يعوض بتاريخ آخر (تاريخ بديل).</li>
          <li>تسلم نسخة من هذه الرزنامة للسادة مديري المؤسستين اللتين ينتمي إليهما كل من الأستاذ المتربص والأستاذ المكون.</li>
        </ol>
        <div className="dp-avoid" style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, marginTop: "4mm" }}>
          <span>إمضاء الأستاذ المكون</span>
          <span>إمضاء الأستاذ المتربص</span>
          <span>ختم المفتش وإمضاؤه</span>
        </div>
      </div>,
    ]);
  }

  if (kind === "evaluation") {
    return shell("بطاقة تقويم أستاذ متربص", [
      <div key="e" style={{ fontSize: "9.5pt" }}>
        <OfficialHead sub={`مديرية التربية لولاية: ${dots(nb.directorate || i.wilaya)}`} />
        <div style={{ textAlign: "center", fontWeight: 700, fontSize: "13pt", marginBottom: "3mm" }}>بطاقة تقويم أستاذ متربص</div>
        <table style={{ tableLayout: "fixed", marginBottom: "3mm" }}>
          <tbody>
            <tr>
              <td>اسم ولقب الأستاذ المتربص: {dots(i.traineeName)}</td>
              <td>مؤسسة العمل: {dots(i.school)}</td>
            </tr>
            <tr>
              <td>مادة التدريس: {dots(i.subject)}</td>
              <td>التاريخ: {nb.evaluation.date || dots()}</td>
            </tr>
            <tr>
              <td>اسم ولقب الأستاذ المكون: {dots(i.mentorName)}</td>
              <td>مؤسسة العمل: {dots(i.mentorSchool)}</td>
            </tr>
          </tbody>
        </table>
        <table style={{ tableLayout: "fixed" }}>
          <colgroup>
            <col style={{ width: "36mm" }} />
            <col style={{ width: "8mm" }} />
            <col />
            <col style={{ width: "17mm" }} />
            <col style={{ width: "17mm" }} />
            <col style={{ width: "17mm" }} />
          </colgroup>
          <thead>
            <tr>
              <th style={th}>الكفاءة</th>
              <th style={th} colSpan={2}>
                مركبات الكفاءة
              </th>
              {EVAL_LEVELS.map((l) => (
                <th key={l.key} style={th}>
                  {l.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {EVAL_GROUPS.map((g) =>
              g.items.map((it, k) => (
                <tr key={it.n}>
                  {k === 0 && (
                    <td rowSpan={g.items.length} style={{ fontWeight: 700, verticalAlign: "middle" }}>
                      {g.title}
                    </td>
                  )}
                  <td style={{ textAlign: "center" }}>{it.n}</td>
                  <td>{it.text}</td>
                  {EVAL_LEVELS.map((l) => (
                    <td key={l.key} style={{ textAlign: "center", fontWeight: 700 }}>
                      {nb.evaluation.mentor[it.n] === l.key ? "×" : ""}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="dp-avoid" style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, marginTop: "6mm" }}>
          <span>إمضاء الأستاذ المكون</span>
          <span style={{ textAlign: "center" }}>
            ختم مدير المؤسسة وإمضاؤه
            <div style={{ fontWeight: 400, fontSize: "8pt" }}>(المؤسسة التي تمت فيها عملية المرافقة)</div>
          </span>
        </div>
      </div>,
    ]);
  }

  if (kind === "seminarCalendar") {
    const sorted = [...nb.seminars].sort((a, b) => SEMINAR_MONTHS.indexOf(a.month) - SEMINAR_MONTHS.indexOf(b.month) || (a.header.date || "").localeCompare(b.header.date || ""));
    return shell(
      "رزنامة الندوات الداخلية",
      [
        <div key="s" style={{ fontSize: "9.5pt" }}>
          <OfficialHead />
          <div style={{ textAlign: "center", fontWeight: 700, fontSize: "13pt", marginBottom: "3mm" }}>رزنامة الندوات الداخلية بين أساتذة المادة</div>
          <table style={{ tableLayout: "fixed" }}>
            <thead>
              <tr>
                {["الشهر", "التاريخ", "التوقيت والقسم", "الأستاذ المنشط", "الموضوع المحتمل", "الأساتذة الحاضرون", "ملاحظات"].map((h) => (
                  <th key={h} style={th}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SEMINAR_MONTHS.flatMap((m) => {
                const rows = sorted.filter((s) => s.month === m);
                if (!rows.length)
                  return [
                    <tr key={m} style={{ height: "9mm" }}>
                      <td style={{ fontWeight: 700 }}>{m}</td>
                      <td />
                      <td />
                      <td />
                      <td />
                      <td />
                      <td />
                    </tr>,
                  ];
                return rows.map((s, k) => (
                  <tr key={s.id}>
                    {k === 0 && (
                      <td rowSpan={rows.length} style={{ fontWeight: 700 }}>
                        {m}
                      </td>
                    )}
                    <td style={{ fontFamily: "Arial" }}>{s.header.date || ""}</td>
                    <td>{[s.header.time, s.header.className].filter(Boolean).join(" — ")}</td>
                    <td>{s.header.presenter || ""}</td>
                    <td>{s.topic || ""}</td>
                    <td style={cell}>{s.header.attendees || ""}</td>
                    <td style={cell}>{s.calendarNotes || ""}</td>
                  </tr>
                ));
              })}
            </tbody>
          </table>
        </div>,
      ],
      true
    );
  }

  const sm = nb.seminars.find((s) => s.id === kind.seminar);
  if (!sm) return null;
  const h = sm.header;
  return shell("وثيقة تقييم أستاذ للدرس والوثائق التربوية", [
    <div key="f1" style={{ fontSize: "9.5pt" }}>
      <div style={{ textAlign: "center", fontWeight: 700, fontSize: "13pt", margin: "1mm 0 3mm" }}>وثيقة تقييم أستاذ للدرس والوثائق التربوية</div>
      <table style={{ tableLayout: "fixed", marginBottom: "3mm" }}>
        <tbody>
          <tr>
            <td>المتوسطة: {dots(h.school)}</td>
            <td>التاريخ: {dots(h.date)}</td>
            <td>التوقيت: {dots(h.time)}</td>
          </tr>
          <tr>
            <td>القسم: {dots(h.className)}</td>
            <td>عدد التلاميذ: {dots(h.studentsCount)}</td>
            <td>الصفة: {dots(h.role)}</td>
          </tr>
          <tr>
            <td colSpan={3}>الأستاذ(ة) المنشط(ة) للدرس: {dots(h.presenter)}</td>
          </tr>
          <tr>
            <td colSpan={3}>الأساتذة الحاضرون: {dots(h.attendees)}</td>
          </tr>
          <tr>
            <td>الميدان: {dots(h.field)}</td>
            <td>المقطع: {dots(h.section)}</td>
            <td>المورد: {dots(h.resource)}</td>
          </tr>
          <tr>
            <td colSpan={3}>الكفاءة المستهدفة: {dots(h.competence)}</td>
          </tr>
        </tbody>
      </table>
      <table style={{ tableLayout: "fixed" }}>
        <thead>
          <tr>
            <th style={th}>إنجاز أنشطة التعلم</th>
            <th style={th}>ملاحظات وتقويم</th>
          </tr>
        </thead>
        <tbody>
          {(sm.activities.length ? sm.activities : [{ id: "e", activity: "", remark: "" }]).map((a) => (
            <tr key={a.id} className="dp-avoid">
              <td style={{ ...cell, height: sm.activities.length ? undefined : "120mm" }}>{a.activity}</td>
              <td style={cell}>{a.remark}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>,
    <div key="f2" style={{ fontSize: "9.5pt" }}>
      <div style={{ ...cell, border: "0.6pt solid #000", minHeight: "45mm", padding: "2mm", marginBottom: "4mm" }}>
        <b>التوجيهات المقدمة للأستاذ(ة):</b> {sm.guidance || ""}
      </div>
      <table style={{ tableLayout: "fixed" }}>
        <thead>
          <tr>
            {SEMINAR_GRID.map((g) => (
              <th key={g.title} style={th} colSpan={2}>
                {g.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: Math.max(...SEMINAR_GRID.map((g) => g.items.length)) }).map((_, r) => (
            <tr key={r}>
              {SEMINAR_GRID.map((g) => {
                const it = g.items[r];
                return it ? (
                  <FragmentPair key={g.title} label={it.label} value={sm.grid[it.key] || ""} />
                ) : (
                  <FragmentPair key={g.title} label="" value="" />
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>,
  ]);
}

function FragmentPair({ label, value }: { label: string; value: string }) {
  return (
    <>
      <td style={{ fontSize: "8.5pt" }}>{label}</td>
      <td style={{ fontSize: "8.5pt", width: "12mm" }}>{value}</td>
    </>
  );
}
