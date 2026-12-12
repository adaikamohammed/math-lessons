"use client";

import { useMemo, useState } from "react";
import { Check, Undo2 } from "lucide-react";
import {
  DEFAULT_SUGGESTION,
  DEFAULT_LENIENT_FLOOR,
  LENIENT_FLOORS,
  lenientOptions,
  realContinuous,
  type RaiseSystem,
  impactOfContinuous,
  parseScore,
  suggestForClass,
  type ContinuousSuggestion,
  type SuggestionOptions,
} from "@/lib/gradeInsights";
import type { FollowRow } from "./FollowUpPanel";

type Filter = "todo" | "below10" | "big" | "approved";

const PRESETS: { label: string; opts: SuggestionOptions }[] = [
  { label: "محافظ", opts: { fullMarkThreshold: 18.5, examWeight: 2, step: 0.5 } },
  { label: "متوازن", opts: DEFAULT_SUGGESTION },
  { label: "تشجيعي", opts: { fullMarkThreshold: 16.5, examWeight: 2, step: 0.5 } },
];

const REASON_STYLE: Record<string, string> = {
  full: "bg-emerald-50 text-emerald-800 border-emerald-200",
  raise: "bg-sky-50 text-sky-800 border-sky-200",
  "below-ten": "bg-red-50 text-red-800 border-red-200",
  "single-score": "bg-amber-50 text-amber-800 border-amber-200",
  keep: "bg-slate-50 text-slate-600 border-slate-200",
  none: "bg-slate-50 text-slate-500 border-slate-200",
};

const f = (n: number | null | undefined) => (n === null || n === undefined ? "—" : String(n));

export default function ContinuousSuggestions({ rows, trimester, onChanged }: { rows: FollowRow[]; trimester: 1 | 2 | 3; onChanged: () => void }) {
  const [perfOpts, setOpts] = useState<SuggestionOptions>(DEFAULT_SUGGESTION);
  const [system, setSystem] = useState<RaiseSystem>("performance");
  const [floor, setFloor] = useState<number>(DEFAULT_LENIENT_FLOOR);
  const opts = useMemo<SuggestionOptions>(
    () => (system === "lenient" ? { ...lenientOptions(floor), step: perfOpts.step } : { ...perfOpts, system: "performance" }),
    [system, floor, perfOpts]
  );
  const systemMode = system === "lenient" ? `lenient:${floor}` : "performance";
  const [filter, setFilter] = useState<Filter>("todo");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [custom, setCustom] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const byName = useMemo(() => new Map(rows.map((r) => [r.studentName.trim(), r])), [rows]);
  const all = useMemo(() => suggestForClass(rows, opts), [rows, opts]);
  const isApproved = (s: ContinuousSuggestion) => parseScore(byName.get(s.name)?.continuousAdjusted) !== null;

  const list = useMemo(() => {
    switch (filter) {
      case "below10": return all.filter((s) => s.belowTen);
      case "big": return all.filter((s) => s.largeGap);
      case "approved": return all.filter(isApproved);
      default: return all.filter((s) => s.suggested !== null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, filter, byName]);

  const counts = useMemo(
    () => ({
      todo: all.filter((s) => s.suggested !== null).length,
      below10: all.filter((s) => s.belowTen).length,
      big: all.filter((s) => s.largeGap).length,
      approved: all.filter(isApproved).length,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [all, byName],
  );

  const send = async (items: { name: string; value: number | null; suggested?: number | null; reason?: string; mode?: string }[]) => {
    setBusy(true);
    setMsg("");
    try {
      const payload = items.map((i) => {
        const r = byName.get(i.name)!;
        return { studentId: r.studentId, studentName: r.studentName, className: r.className, value: i.value, suggested: i.suggested ?? undefined, reason: i.reason, mode: i.mode };
      });
      const res = await fetch("/api/admin/grades/adjust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trimester, items: payload }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "تعذّر الحفظ");
      setMsg(`تم: ${j.applied} تلميذاً${j.skipped?.length ? ` • تخطّي: ${j.skipped.join("، ")}` : ""}`);
      setSelected(new Set());
      onChanged();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "خطأ");
    } finally {
      setBusy(false);
    }
  };

  // القيمة المقترحة تُسجَّل بنظامها، وأي قيمة أخرى (10 أو يدوية) تُسجَّل «يدوية»
  const approve = (s: ContinuousSuggestion, value: number) =>
    send([{ name: s.name, value, suggested: s.suggested, reason: s.reasonText, mode: value === s.suggested ? systemMode : "manual" }]);

  const approveSelected = () => {
    const items = list
      .filter((s) => selected.has(s.name) && s.suggested !== null)
      .map((s) => ({ name: s.name, value: s.suggested as number, suggested: s.suggested, reason: s.reasonText, mode: systemMode }));
    if (items.length) send(items);
  };

  const toggle = (name: string) =>
    setSelected((p) => {
      const n = new Set(p);
      if (n.has(name)) n.delete(name); else n.add(name);
      return n;
    });
  // تحديد الكل لا يشمل «تحت 10»: قرارها لك فردياً
  const selectSafe = () => setSelected(new Set(list.filter((s) => s.suggested !== null && !s.belowTen).map((s) => s.name)));

  return (
    <div className="space-y-4">
      <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-sm font-black text-slate-900">قاعدة الاقتراح</h2>
          <div className="flex rounded-xl border border-slate-200 overflow-hidden text-xs">
            {([["performance", "نظام الأداء"], ["lenient", "نظام التساهل"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => { setSystem(k); setSelected(new Set()); }} className={`px-3 py-1.5 font-black ${system === k ? (k === "lenient" ? "bg-amber-600 text-white" : "bg-sky-700 text-white") : "bg-white hover:bg-slate-50 text-slate-700"}`}>
                {l}
              </button>
            ))}
          </div>
        </div>
        {system === "lenient" ? (
          <p className="text-xs text-slate-600 leading-6">
            التقويم = الحد الأدنى + (20 − الحد الأدنى) × متوسط الفرض والاختبار ÷ 20، مُقرَّباً للأعلى. مثال بحد 15: متوسط 8 ← 17، متوسط 12 ← 18، متوسط 20 ← 20.
            لا يُخفَّض التقويم أبداً، والتقويم الحقيقي (الخانات) يبقى محفوظاً.
          </p>
        ) : (
          <p className="text-xs text-slate-600 leading-6">
            مؤشر الأداء = (الفرض + الاختبار × الوزن) ÷ (1 + الوزن). إن بلغ المؤشر العتبة فالمقترح 20، وإلا يُقرَّب المؤشر للأعلى.
            لا يُخفَّض التقويم أبداً. ما كان مقترحه تحت 10 يبقى لقرارك: تبقيه أو ترفعه إلى 10 أو أي قيمة.
          </p>
        )}
        {system === "lenient" ? (
          <div className="flex flex-wrap items-end gap-3 text-xs font-bold text-slate-700">
            <label>الحد الأدنى
              <select value={floor} onChange={(e) => setFloor(Number(e.target.value))} className="block mt-1 border border-slate-200 rounded-lg px-2 py-1">
                {LENIENT_FLOORS.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </label>
          </div>
        ) : (
        <div className="flex flex-wrap items-end gap-3 text-xs font-bold text-slate-700">
          <div className="flex rounded-xl border border-slate-200 overflow-hidden">
            {PRESETS.map((p) => (
              <button key={p.label} onClick={() => setOpts(p.opts)} className={`px-3 py-1.5 font-black ${JSON.stringify(perfOpts) === JSON.stringify(p.opts) ? "bg-slate-900 text-white" : "bg-white hover:bg-slate-50"}`}>
                {p.label}
              </button>
            ))}
          </div>
          <label>عتبة 20
            <input type="number" step="0.5" min="10" max="20" value={perfOpts.fullMarkThreshold} onChange={(e) => setOpts({ ...perfOpts, fullMarkThreshold: Number(e.target.value) || 17.5 })} className="block w-20 mt-1 border border-slate-200 rounded-lg px-2 py-1" />
          </label>
          <label>وزن الاختبار
            <input type="number" step="0.5" min="1" max="4" value={perfOpts.examWeight} onChange={(e) => setOpts({ ...perfOpts, examWeight: Number(e.target.value) || 2 })} className="block w-20 mt-1 border border-slate-200 rounded-lg px-2 py-1" />
          </label>
          <label>التقريب
            <select value={perfOpts.step} onChange={(e) => setOpts({ ...perfOpts, step: Number(e.target.value) })} className="block mt-1 border border-slate-200 rounded-lg px-2 py-1">
              <option value={0.25}>0.25</option>
              <option value={0.5}>0.5</option>
              <option value={1}>1</option>
            </select>
          </label>
        </div>
        )}
      </section>

      <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {([["todo", "اقتراحات"], ["below10", "المقترح تحت 10"], ["big", "فرق كبير"], ["approved", "المعتمدة"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => { setFilter(k); setSelected(new Set()); }} className={`px-3 py-1.5 rounded-xl border text-xs font-black ${filter === k ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`}>
              {l} ({counts[k]})
            </button>
          ))}
          <div className="mr-auto flex gap-2">
            <button onClick={selectSafe} className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-black text-slate-700">تحديد غير «تحت 10»</button>
            <button disabled={busy || selected.size === 0} onClick={approveSelected} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-black disabled:opacity-50">
              اعتماد المحدد ({selected.size})
            </button>
          </div>
        </div>
        {msg && <div className="text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-2.5">{msg}</div>}

        {list.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">لا شيء في هذه القائمة.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs min-w-[920px]">
              <thead>
                <tr className="text-slate-500 border-b border-slate-200">
                  {["", "التلميذ", "الحقيقي", "التقويم الحالي", "الفرض", "الاختبار", "المؤشر", "المقترح", "الفرق", "المعدل (قبل ← بعد)", "السبب", "القرار"].map((h) => (
                    <th key={h} className="py-2 px-2 text-right font-black whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((s) => {
                  const approved = isApproved(s);
                  const row = byName.get(s.name)!;
                  const target = s.suggested;
                  const imp = target !== null ? impactOfContinuous(row, target) : null;
                  const customVal = parseScore(custom[s.name]);
                  return (
                    <tr key={s.name} className="border-b border-slate-100 align-top">
                      <td className="px-2 py-2">
                        {target !== null && <input type="checkbox" checked={selected.has(s.name)} onChange={() => toggle(s.name)} aria-label={`تحديد ${s.name}`} />}
                      </td>
                      <td className="px-2 py-2 font-black text-slate-800 whitespace-nowrap">{s.name}</td>
                      <td className="px-2 py-2 text-slate-500">{f(realContinuous(row))}</td>
                      <td className="px-2 py-2">
                        {f(s.current)}
                        {approved && <span className="mr-1 text-[10px] font-black text-emerald-700">✎ معتمد</span>}
                      </td>
                      <td className="px-2 py-2">{f(s.test)}</td>
                      <td className="px-2 py-2">{f(s.exam)}</td>
                      <td className="px-2 py-2">{f(s.performance)}</td>
                      <td className="px-2 py-2 font-black text-emerald-700">{f(target)}</td>
                      <td className={`px-2 py-2 font-black ${s.largeGap ? "text-red-600" : "text-slate-700"}`}>{s.delta === null ? "—" : `+${s.delta}`}{s.largeGap ? " ⚠" : ""}</td>
                      <td className="px-2 py-2 whitespace-nowrap">{imp ? `${f(imp.before.average)} ← ${f(imp.after.average)}` : "—"}</td>
                      <td className="px-2 py-2">
                        <span className={`inline-block px-2 py-0.5 rounded-lg border text-[11px] font-bold ${REASON_STYLE[s.reason]}`}>{s.reasonText}</span>
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex flex-wrap items-center gap-1">
                          {target !== null && (
                            <button disabled={busy} onClick={() => approve(s, target)} className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 text-white font-black disabled:opacity-50">
                              <Check className="w-3 h-3" />{target}
                            </button>
                          )}
                          {s.floorOption !== null && (
                            <button disabled={busy} onClick={() => approve(s, s.floorOption as number)} className="px-2 py-1 rounded-lg border border-red-300 text-red-700 font-black bg-white disabled:opacity-50">
                              ارفع إلى 10
                            </button>
                          )}
                          {(target !== null || approved) && (
                            <span className="flex items-center gap-1">
                              <input
                                inputMode="decimal"
                                placeholder="قيمة"
                                value={custom[s.name] ?? ""}
                                onChange={(e) => setCustom({ ...custom, [s.name]: e.target.value })}
                                className="w-14 border border-slate-200 rounded-lg px-1.5 py-1"
                                aria-label={`قيمة أخرى لـ ${s.name}`}
                              />
                              <button
                                disabled={busy || customVal === null || customVal < 0 || customVal > 20}
                                onClick={() => approve(s, customVal as number)}
                                className="px-2 py-1 rounded-lg border border-slate-300 font-black bg-white disabled:opacity-40"
                              >
                                اعتمد
                              </button>
                            </span>
                          )}
                          {approved && (
                            <button disabled={busy} onClick={() => send([{ name: s.name, value: null }])} className="flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-300 text-slate-700 font-black bg-white disabled:opacity-50">
                              <Undo2 className="w-3 h-3" />تراجع
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-[11px] text-slate-500">بعد الاعتماد يتقدّم «التقويم المعتمد» في المراقبة والمعدل والترتيب وكشف الأولياء، ويمكنك التراجع في أي وقت.</p>
      </section>
    </div>
  );
}
