"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, Printer, Save, Trash2 } from "lucide-react";
import { DEFAULT_CLASSES, longArabicDate, ymd } from "@/lib/diary";
import { attendanceSummary, nextRemedialSlot, type RemedialSession, type RosterLite } from "@/lib/remedial";
import type { Announcement } from "@/lib/types";
import { DiaryGate, Toast, useDiary } from "@/components/diary/shared";
import DiaryPrintShell from "@/components/diary/DiaryPrintShell";

const newId = () => `r_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export default function RemedialPage() {
  const { timetable, settings, status, toast, notify, saveSettings } = useDiary();
  const [sessions, setSessions] = useState<RemedialSession[]>([]);
  const [roster, setRoster] = useState<RosterLite[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [tab, setTab] = useState<"sessions" | "summary">("sessions");
  const [printing, setPrinting] = useState<RemedialSession | "summary" | null>(null);
  const [anns, setAnns] = useState<Announcement[]>([]);
  const today = useMemo(() => ymd(new Date()), []);

  useEffect(() => {
    fetch("/api/admin/remedial", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setSessions(d.sessions || []);
        setRoster(d.roster || []);
        setLoaded(true);
      })
      .catch(() => {});
    fetch("/api/announcements?all=true", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.announcements && setAnns(d.announcements.filter((a: Announcement) => a.category === "remedial")))
      .catch(() => {});
  }, []);

  const summary = useMemo(() => attendanceSummary(sessions, roster), [sessions, roster]);

  if (status !== "ready") {
    return (
      <main dir="rtl" className="min-h-screen bg-gray-50">
        <DiaryGate status={status} />
      </main>
    );
  }

  const change = (list: RemedialSession[]) => {
    setSessions([...list].sort((a, b) => b.date.localeCompare(a.date)));
    setDirty(true);
  };
  const patch = (id: string, p: Partial<RemedialSession>) => change(sessions.map((s) => (s.id === id ? { ...s, ...p } : s)));

  const add = (from?: Announcement) => {
    const slot = nextRemedialSlot(timetable, today);
    const s: RemedialSession = {
      id: newId(),
      date: from?.eventDate || slot?.date || today,
      ...(from?.eventTime || slot?.time ? { time: from?.eventTime || slot?.time } : {}),
      classes: from?.classes?.length ? from.classes.map((c) => c.replace(/\s+/g, "")) : [],
      invited: [],
      present: [],
    };
    change([s, ...sessions]);
    setOpenId(s.id);
  };

  const save = async () => {
    setSaving(true);
    try {
      const r = await fetch("/api/admin/remedial", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessions }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "تعذر الحفظ");
      setSessions(j.sessions);
      setDirty(false);
      notify(true, "تم حفظ الحضور ✅");
    } catch (e) {
      notify(false, e instanceof Error ? e.message : "تعذر الحفظ");
    } finally {
      setSaving(false);
    }
  };

  const toggle = (s: RemedialSession, field: "invited" | "present", id: string) =>
    patch(s.id, { [field]: s[field].includes(id) ? s[field].filter((x) => x !== id) : [...s[field], id] });

  const studentsOf = (s: RemedialSession) => roster.filter((r) => !s.classes.length || s.classes.includes(r.className));
  const unlinkedAnns = anns.filter((a) => a.eventDate && !sessions.some((s) => s.date === a.eventDate));

  return (
    <main dir="rtl" className="min-h-screen bg-linear-to-b from-cyan-50/50 to-white pb-24 text-gray-900">
      <Toast toast={toast} />
      <div className="mx-auto max-w-4xl space-y-4 px-3 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link href="/admin" className="rounded-xl border border-gray-200 bg-white p-2 text-gray-600 hover:bg-gray-50" aria-label="رجوع">
              <ArrowRight className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-black">🩹 حضور حصص المعالجة</h1>
              <p className="text-[11px] font-medium text-gray-500">من دعوتَ ومن حضر في كل حصة، وحصيلة كل تلميذ — قائمة للإمضاء قابلة للطباعة.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => add()} className="flex items-center gap-1.5 rounded-xl bg-cyan-700 px-3 py-2 text-xs font-black text-white hover:bg-cyan-800">
              <Plus className="h-4 w-4" /> حصة جديدة
            </button>
            <button type="button" disabled={!dirty || saving} onClick={save} className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-black text-white hover:bg-emerald-800 disabled:opacity-50">
              <Save className="h-4 w-4" /> حفظ
            </button>
          </div>
        </div>

        {dirty && <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-black text-sky-900">تعديلات غير محفوظة — اضغط «حفظ».</div>}

        {unlinkedAnns.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-cyan-200 bg-cyan-50 p-3 text-xs font-bold text-cyan-900">
            <span>من إعلاناتك:</span>
            {unlinkedAnns.slice(0, 4).map((a) => (
              <button key={a.id} type="button" onClick={() => add(a)} className="rounded-lg bg-white px-2 py-1 font-black text-cyan-800 ring-1 ring-cyan-200 hover:bg-cyan-100">
                + {a.eventDate} — {(a.classes || []).join("، ") || "كل الأفواج"}
              </button>
            ))}
          </div>
        )}

        <div className="flex gap-1.5">
          {(["sessions", "summary"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-xl px-3 py-1.5 text-xs font-black ${tab === t ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-600"}`}
            >
              {t === "sessions" ? `الحصص (${sessions.length})` : `حصيلة التلاميذ (${summary.length})`}
            </button>
          ))}
        </div>

        {loaded && !roster.length && (
          <p className="rounded-xl bg-amber-50 p-3 text-xs font-bold text-amber-900">لا توجد قوائم تلاميذ بعد — أضفها من «إدارة الأفواج والتلاميذ».</p>
        )}

        {tab === "sessions" && (
          <div className="space-y-2">
            {!sessions.length && <p className="text-xs font-bold text-slate-500">لا حصص بعد. اضغط «حصة جديدة» (يُقترح موعدها من جدول التوقيت).</p>}
            {sessions.map((s) => {
              const open = openId === s.id;
              const list = studentsOf(s);
              return (
                <section key={s.id} className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
                  <button type="button" onClick={() => setOpenId(open ? null : s.id)} className="flex w-full flex-wrap items-center justify-between gap-2 p-3 text-right">
                    <span className="text-sm font-black">
                      {longArabicDate(s.date)} {s.time && <span className="text-xs text-slate-400">• {s.time}</span>}
                      <span className="block text-[11px] font-bold text-slate-500">
                        {s.classes.join("، ") || "كل الأفواج"}
                        {s.topic ? ` — ${s.topic}` : ""}
                      </span>
                    </span>
                    <span className="rounded-full bg-cyan-50 px-2 py-0.5 text-[11px] font-black text-cyan-800">
                      حضر {s.present.length}
                      {s.invited.length ? ` / دُعي ${s.invited.length}` : ""}
                    </span>
                  </button>
                  {open && (
                    <div className="space-y-2 border-t border-slate-100 p-3">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <input type="date" value={s.date} onChange={(e) => e.target.value && patch(s.id, { date: e.target.value })} className="rounded-lg border border-slate-200 px-1 py-1" />
                        <input value={s.time || ""} placeholder="16:00 - 17:00" onChange={(e) => patch(s.id, { time: e.target.value })} className="w-28 rounded-lg border border-slate-200 px-2 py-1" />
                        {DEFAULT_CLASSES.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => patch(s.id, { classes: s.classes.includes(c) ? s.classes.filter((x) => x !== c) : [...s.classes, c] })}
                            className={`rounded-lg border px-2 py-1 font-black ${s.classes.includes(c) ? "border-cyan-700 bg-cyan-700 text-white" : "border-slate-200 bg-white text-slate-600"}`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                      <input value={s.topic || ""} placeholder="الموضوع (مثلاً: جمع الكسور)" onChange={(e) => patch(s.id, { topic: e.target.value })} className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs" />
                      <div className="max-h-96 overflow-y-auto rounded-xl border border-slate-100">
                        <table className="w-full text-xs">
                          <thead className="sticky top-0 bg-slate-50 text-[11px] text-slate-500">
                            <tr>
                              <th className="p-1.5 text-right">التلميذ</th>
                              <th className="w-14 p-1.5">مدعو</th>
                              <th className="w-14 p-1.5">حاضر</th>
                            </tr>
                          </thead>
                          <tbody>
                            {list.map((r) => (
                              <tr key={r.id} className={`border-t border-slate-50 ${s.present.includes(r.id) ? "bg-emerald-50/60" : s.invited.includes(r.id) ? "bg-amber-50/50" : ""}`}>
                                <td className="p-1.5 font-bold">
                                  {r.studentName} <span className="text-[10px] text-slate-400">{r.className}</span>
                                </td>
                                <td className="text-center">
                                  <input type="checkbox" checked={s.invited.includes(r.id)} onChange={() => toggle(s, "invited", r.id)} className="h-4 w-4 accent-amber-600" aria-label={`دعوة ${r.studentName}`} />
                                </td>
                                <td className="text-center">
                                  <input type="checkbox" checked={s.present.includes(r.id)} onChange={() => toggle(s, "present", r.id)} className="h-4 w-4 accent-emerald-700" aria-label={`حضور ${r.studentName}`} />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="flex flex-wrap justify-between gap-1.5">
                        <button type="button" onClick={() => setPrinting(s)} className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-black text-slate-700 hover:bg-slate-50">
                          <Printer className="h-3.5 w-3.5" /> قائمة الإمضاء
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm("حذف هذه الحصة؟")) change(sessions.filter((x) => x.id !== s.id));
                          }}
                          className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-black text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> حذف
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {tab === "summary" && (
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black">من يحتاج متابعة: الأقل حضوراً رغم الدعوة أولاً</h2>
              <button type="button" onClick={() => setPrinting("summary")} className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-black text-slate-700 hover:bg-slate-50">
                <Printer className="h-3.5 w-3.5" /> طباعة
              </button>
            </div>
            {!summary.length && <p className="text-xs font-bold text-slate-500">لا بيانات بعد.</p>}
            <table className="w-full text-xs">
              <tbody>
                {summary.map((r) => (
                  <tr key={r.id} className="border-t border-slate-50">
                    <td className="p-1.5 font-bold">
                      {r.studentName} <span className="text-[10px] text-slate-400">{r.className}</span>
                    </td>
                    <td className="p-1.5 text-slate-600">{r.invited ? `حضر ${r.attendedInvited} من ${r.invited} دعوة` : "حضر دون دعوة"}</td>
                    <td className="w-24 p-1.5">
                      {r.rate !== null && (
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div className={`h-full rounded-full ${r.rate < 0.5 ? "bg-rose-500" : r.rate < 1 ? "bg-amber-500" : "bg-emerald-600"}`} style={{ width: `${Math.max(4, r.rate * 100)}%` }} />
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>

      {printing && (
        <DiaryPrintShell title="حضور حصص المعالجة" settings={settings} onSaveSettings={saveSettings} onClose={() => setPrinting(null)}>
          {printing === "summary" ? (
            <div style={{ fontSize: "10pt" }}>
              <div style={{ textAlign: "center", fontWeight: 700, fontSize: "13pt", marginBottom: "3mm" }}>حصيلة حضور حصص المعالجة</div>
              <table className="w-full" style={{ borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    {["التلميذ", "الفوج", "دُعي", "حضر منها", "مجموع الحضور"].map((h) => (
                      <th key={h} style={{ border: "0.6pt solid #64748b", padding: "1mm" }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {summary.map((r) => (
                    <tr key={r.id}>
                      {[r.studentName, r.className, r.invited, r.attendedInvited, r.attended].map((v, i) => (
                        <td key={i} style={{ border: "0.6pt solid #94a3b8", padding: "1mm", textAlign: i ? "center" : "right" }}>
                          {v}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ fontSize: "10pt" }}>
              <div style={{ textAlign: "center", fontWeight: 700, fontSize: "13pt" }}>قائمة حضور حصة المعالجة</div>
              <div style={{ textAlign: "center", marginBottom: "3mm" }}>
                {longArabicDate(printing.date)} {printing.time ? `• ${printing.time}` : ""} • {printing.classes.join("، ") || "كل الأفواج"}
                {printing.topic ? ` • ${printing.topic}` : ""}
              </div>
              <table className="w-full" style={{ borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    {["#", "التلميذ", "الفوج", "حاضر", "الإمضاء"].map((h) => (
                      <th key={h} style={{ border: "0.6pt solid #64748b", padding: "1mm" }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(printing.invited.length ? roster.filter((r) => printing.invited.includes(r.id) || printing.present.includes(r.id)) : studentsOf(printing)).map((r, i) => (
                    <tr key={r.id}>
                      <td style={{ border: "0.6pt solid #94a3b8", padding: "1mm", textAlign: "center", width: "8mm" }}>{i + 1}</td>
                      <td style={{ border: "0.6pt solid #94a3b8", padding: "1mm" }}>{r.studentName}</td>
                      <td style={{ border: "0.6pt solid #94a3b8", padding: "1mm", textAlign: "center", width: "16mm" }}>{r.className}</td>
                      <td style={{ border: "0.6pt solid #94a3b8", padding: "1mm", textAlign: "center", width: "14mm" }}>{printing.present.includes(r.id) ? "✓" : ""}</td>
                      <td style={{ border: "0.6pt solid #94a3b8", padding: "1mm", width: "35mm" }} />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DiaryPrintShell>
      )}
    </main>
  );
}
