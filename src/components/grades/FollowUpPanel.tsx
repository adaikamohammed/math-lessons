"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ClipboardCopy, RefreshCw, Check } from "lucide-react";
import {
  COLUMNS,
  buildWhatsappText,
  columnStats,
  examVsTest,
  followUpGroups,
  type ColumnKey,
  type GradeLike,
} from "@/lib/gradeInsights";
import ContinuousSuggestions from "./ContinuousSuggestions";

const CLASSES = ["1م1", "1م2", "1م3", "2م3"];
const TRIMESTERS = [
  { v: 1, label: "الفصل الأول" },
  { v: 2, label: "الفصل الثاني" },
  { v: 3, label: "الفصل الثالث" },
] as const;
type View = "follow" | "stats" | "suggest";

export type FollowRow = GradeLike & { studentId: string; className: string };

export default function FollowUpPanel() {
  const [cls, setCls] = useState("1م1");
  const [tri, setTri] = useState<1 | 2 | 3>(1);
  const [view, setView] = useState<View>("follow");
  const [rows, setRows] = useState<FollowRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await fetch(`/api/grades?className=${encodeURIComponent(cls)}&trimester=${tri}`, { cache: "no-store" });
      if (!r.ok) throw new Error(r.status === 401 ? "سجّل الدخول كأستاذ" : "تعذّر تحميل النقاط");
      const j = await r.json();
      setRows(j.students || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطأ");
    } finally {
      setLoading(false);
    }
  }, [cls, tri]);

  useEffect(() => {
    load();
  }, [load]);

  const triLabel = TRIMESTERS.find((t) => t.v === tri)!.label;

  return (
    <div className="space-y-4" dir="rtl">
      <header className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <Link href="/admin/grades" className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label="رجوع">
            <ArrowRight className="w-4 h-4" />
          </Link>
          <h1 className="text-base font-black text-slate-900">متابعة النقاط واقتراح التقويم</h1>
          <button onClick={load} className="mr-auto p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label="تحديث">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex rounded-xl border border-slate-200 overflow-hidden text-xs font-black">
            {CLASSES.map((c) => (
              <button key={c} onClick={() => setCls(c)} className={`px-3 py-1.5 ${cls === c ? "bg-emerald-600 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}>
                {c}
              </button>
            ))}
          </div>
          <select value={tri} onChange={(e) => setTri(Number(e.target.value) as 1 | 2 | 3)} className="text-xs font-black border border-slate-200 rounded-xl px-2 py-1.5 bg-white" aria-label="الفصل">
            {TRIMESTERS.map((t) => <option key={t.v} value={t.v}>{t.label}</option>)}
          </select>
          <span className="text-xs font-bold text-slate-500 self-center">{rows.length} تلميذاً</span>
        </div>
        <nav className="flex gap-1.5 text-xs font-black">
          {([["follow", "متابعة الرصد (غ)"], ["stats", "إحصاءات الأعمدة والاختبار"], ["suggest", "اقتراح التقويم"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setView(k)} className={`px-3 py-2 rounded-xl border ${view === k ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`}>
              {l}
            </button>
          ))}
        </nav>
      </header>

      {error && <div className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">{error}</div>}

      {view === "follow" && <FollowView rows={rows} cls={cls} triLabel={triLabel} />}
      {view === "stats" && <StatsView rows={rows} />}
      {view === "suggest" && <ContinuousSuggestions rows={rows} trimester={tri} onChanged={load} />}
    </div>
  );
}

// ---------------------------------------------------------------------------

function FollowView({ rows, cls, triLabel }: { rows: FollowRow[]; cls: string; triLabel: string }) {
  const [picked, setPicked] = useState<ColumnKey[]>(["homework2Score"]);
  const [copied, setCopied] = useState(false);
  const [outro, setOutro] = useState("يرجى التسليم/التعويض في أقرب حصة.");

  const groups = useMemo(() => followUpGroups(rows, picked), [rows, picked]);
  const text = useMemo(
    () => buildWhatsappText({ className: cls, trimesterLabel: triLabel, groups, total: rows.length, outro }),
    [cls, triLabel, groups, rows.length, outro],
  );
  const counts = useMemo(
    () => Object.fromEntries(COLUMNS.map((c) => [c.key, followUpGroups(rows, [c.key])[0]?.names.length || 0])),
    [rows],
  );

  const toggle = (k: ColumnKey) => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* المتصفح منع النسخ: يمكن تحديد النص يدوياً */
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-4">
      <div>
        <h2 className="text-sm font-black text-slate-900 mb-2">اختر الأعمدة (العدد = من عليهم «غ»)</h2>
        <div className="flex flex-wrap gap-2">
          {COLUMNS.filter((c) => c.key !== "test2Score" || counts[c.key] > 0).map((c) => (
            <button
              key={c.key}
              onClick={() => toggle(c.key)}
              aria-pressed={picked.includes(c.key)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-black ${picked.includes(c.key) ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`}
            >
              {c.label} <span className={picked.includes(c.key) ? "text-emerald-100" : counts[c.key] ? "text-red-600" : "text-slate-400"}>({counts[c.key]})</span>
            </button>
          ))}
          <button onClick={() => setPicked(COLUMNS.filter((c) => counts[c.key] > 0).map((c) => c.key))} className="px-3 py-1.5 rounded-xl border border-dashed border-slate-300 text-xs font-black text-slate-600">
            كل الأعمدة التي فيها غائبون
          </button>
        </div>
      </div>

      <label className="block text-[11px] font-bold text-slate-600">
        عبارة الختام
        <input value={outro} onChange={(e) => setOutro(e.target.value)} className="mt-1 w-full text-xs border border-slate-200 rounded-xl px-3 py-2" />
      </label>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <h3 className="text-xs font-black text-slate-700">النص الجاهز للواتساب</h3>
          <button onClick={copy} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-black">
            {copied ? <Check className="w-3.5 h-3.5" /> : <ClipboardCopy className="w-3.5 h-3.5" />}
            {copied ? "تم النسخ" : "نسخ"}
          </button>
        </div>
        <textarea readOnly value={text} rows={Math.min(18, text.split("\n").length + 1)} className="w-full text-sm leading-7 border border-slate-200 rounded-xl p-3 bg-slate-50 font-medium" />
        <p className="text-[11px] text-slate-500 mt-1">الأسماء كاملة بلا علامات. راجِع القائمة قبل نشرها في القروب لأن الأولياء سيرونها جميعاً.</p>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------

const fmt = (n: number | null) => (n === null ? "—" : String(n));

function StatsView({ rows }: { rows: FollowRow[] }) {
  const stats = useMemo(() => COLUMNS.map((c) => columnStats(rows, c.key)).filter((s) => s.key !== "test2Score" || s.recorded + s.absent > 0), [rows]);
  const ev = useMemo(() => examVsTest(rows), [rows]);
  const exam = stats.find((s) => s.key === "examScore");

  return (
    <div className="space-y-4">
      <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm overflow-x-auto">
        <h2 className="text-sm font-black text-slate-900 mb-3">إحصاءات كل عمود (العلامات المسجّلة فقط)</h2>
        <table className="w-full text-xs min-w-[720px]">
          <thead>
            <tr className="text-slate-500 border-b border-slate-200">
              {["العمود", "مسجَّل", "غ", "معلّق", "فارغ", "المتوسط", "الوسيط", "أدنى", "أعلى", "الانحراف", "نجاح %"].map((h) => (
                <th key={h} className="py-2 px-2 text-right font-black">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {stats.map((s) => (
              <tr key={s.key} className="border-b border-slate-100">
                <td className="py-2 px-2 font-black text-slate-800">{s.label} <span className="text-slate-400">/{s.max}</span></td>
                <td className="px-2">{s.recorded}</td>
                <td className={`px-2 font-black ${s.absent ? "text-red-600" : "text-slate-400"}`}>{s.absent}</td>
                <td className="px-2">{s.pending}</td>
                <td className="px-2">{s.empty}</td>
                <td className="px-2 font-black text-emerald-700">{fmt(s.mean)}</td>
                <td className="px-2">{fmt(s.median)}</td>
                <td className="px-2">{fmt(s.min)}</td>
                <td className="px-2">{fmt(s.max_)}</td>
                <td className="px-2">{fmt(s.stdDev)}</td>
                <td className="px-2">{s.passRate === null ? "—" : `${s.passRate}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {stats.filter((s) => s.max === 20 && s.recorded > 0).map((s) => (
        <section key={s.key} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <h3 className="text-sm font-black text-slate-900 mb-2">توزيع علامات «{s.label}» ({s.recorded} تلميذاً)</h3>
          <div className="space-y-1.5">
            {s.bands.map((b) => (
              <div key={b.label} className="flex items-center gap-2 text-xs font-bold text-slate-700">
                <span className="w-32 shrink-0">{b.label}</span>
                <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500" style={{ width: `${s.recorded ? (b.count / s.recorded) * 100 : 0}%` }} />
                </div>
                <span className="w-8 text-left" dir="ltr">{b.count}</span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            الربع الأول {fmt(s.q1)} • الربع الثالث {fmt(s.q3)} • الأفضل: {s.top.map((t) => `${t.name} (${t.score})`).join("، ") || "—"} • الأضعف: {s.bottom.map((t) => `${t.name} (${t.score})`).join("، ") || "—"}
          </p>
        </section>
      ))}

      <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
        <h2 className="text-sm font-black text-slate-900">الاختبار مقابل الفرض</h2>
        {ev.paired === 0 ? (
          <p className="text-xs text-slate-500">لا يوجد تلاميذ لديهم الفرض والاختبار معاً بعد.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              {[
                ["تحسّنوا", ev.improved, "text-emerald-700"],
                ["تراجعوا", ev.declined, "text-red-700"],
                ["ثبتوا", ev.same, "text-slate-700"],
                ["متوسط الفرق", fmt(ev.avgDelta), ev.avgDelta !== null && ev.avgDelta < 0 ? "text-red-700" : "text-emerald-700"],
              ].map(([l, v, c]) => (
                <div key={String(l)} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[11px] font-bold text-slate-500">{l}</div>
                  <div className={`text-xl font-black ${c}`}>{v}</div>
                </div>
              ))}
            </div>
            <p className="text-xs font-bold text-slate-600">
              نجاح الفرض {ev.testPassRate ?? "—"}% ← نجاح الاختبار {ev.examPassRate ?? "—"}% • غائبون عن الاختبار {ev.examAbsent}
              {exam ? ` • متوسط الاختبار ${fmt(exam.mean)}` : ""}
            </p>
            {ev.needsFollowUp.length > 0 && (
              <div>
                <h3 className="text-xs font-black text-red-700 mb-1">يحتاجون متابعة (تراجع ≥ 3 نقاط أو نزلوا تحت 10)</h3>
                <ul className="text-xs font-bold text-slate-700 space-y-0.5">
                  {ev.needsFollowUp.map((p) => (
                    <li key={p.name}>{p.name}: فرض {p.test} ← اختبار {p.exam} ({p.delta})</li>
                  ))}
                </ul>
              </div>
            )}
            {ev.biggestRise.length > 0 && (
              <p className="text-xs font-bold text-emerald-700">أكبر تقدّم: {ev.biggestRise.map((p) => `${p.name} (+${p.delta})`).join("، ")}</p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
