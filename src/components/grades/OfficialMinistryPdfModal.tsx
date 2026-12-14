"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Printer, X } from "lucide-react";
import { parseScore, realContinuous, type GradeLike } from "@/lib/gradeInsights";

export interface StudentMinistryRow {
  studentId: string;
  studentName: string;
  className: string;
  groupName: string;
  behaviorScore: string | number;
  quiz1Score: string | number;
  homework1Score: string | number;
  quiz2Score: string | number;
  homework2Score: string | number;
  notebook1Score: string | number;
  notebook2Score: string | number;
  bonusScore: string | number;
  continuousScore: string | number; // المعتمد (بعد الرفع إن وُجد)
  continuousAdjusted?: unknown;
  continuousBase?: unknown;
  test1Score: string | number;
  continuousMonitoring: string | number; // محسوبة بالمعتمد
  examScore: string | number;
  termAverage: string | number; // محسوب بالمعتمد
  appreciation: string;
  rank?: number;
}

interface OfficialMinistryPdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  classNameTitle: string;
  trimester: 1 | 2 | 3;
  students: StudentMinistryRow[];
  /** كل الأفواج + طريقة جلب نقاط فوج آخر، لطباعة الأفواج كلها في ملف واحد */
  classes?: readonly string[];
  loadClass?: (className: string) => Promise<StudentMinistryRow[]>;
}

export const SCHOOL_LINE = "متوسطة المجاهد باهي علي — حي المنظر الجميل";
const TRI_NAME = { 1: "الأول", 2: "الثاني", 3: "الثالث" } as const;

const CELLS: { key: keyof StudentMinistryRow; label: string }[] = [
  { key: "behaviorScore", label: "مشاركة (4)" },
  { key: "quiz1Score", label: "استجواب 1 (4)" },
  { key: "homework1Score", label: "وظيفة 1 (2)" },
  { key: "quiz2Score", label: "استجواب 2 (4)" },
  { key: "homework2Score", label: "وظيفة 2 (2)" },
  { key: "notebook1Score", label: "كراس 1 (2)" },
  { key: "notebook2Score", label: "كراس 2 (2)" },
  { key: "bonusScore", label: "إضافي (+)" },
];

const show = (v: unknown) => (v === "" || v === null || v === undefined ? "—" : String(v));
const fmt = (n: number | null) => (n === null ? "—" : String(Math.round(n * 100) / 100));

/** إحصائيات الفوج والرتب (بالمعدل المحسوب بالتقويم المعتمد) */
export function ministryClassStats(rows: Pick<StudentMinistryRow, "termAverage">[]) {
  const avgs = rows.map((r) => parseScore(r.termAverage));
  const graded = avgs.filter((a): a is number => a !== null);
  const absent = rows.filter((r) => ["غ", "غياب"].includes(String(r.termAverage).trim())).length;
  const passing = graded.filter((a) => a >= 10).length;
  const ranks = avgs.map((a) => (a === null ? null : 1 + graded.filter((g) => g > a).length));
  return {
    total: rows.length,
    absent,
    graded: graded.length,
    classAverage: graded.length ? (graded.reduce((x, y) => x + y, 0) / graded.length).toFixed(2) : "—",
    highest: graded.length ? Math.max(...graded).toFixed(2) : "—",
    lowest: graded.length ? Math.min(...graded).toFixed(2) : "—",
    passing,
    passRate: graded.length ? ((passing / graded.length) * 100).toFixed(1) : "0.0",
    ranks,
  };
}

function ClassPage({ cls, trimester, rows }: { cls: string; trimester: 1 | 2 | 3; rows: StudentMinistryRow[] }) {
  const st = useMemo(() => ministryClassStats(rows), [rows]);
  // ارتفاع الصف حتى يتسع الفوج كاملاً في صفحة أفقية واحدة
  const rowMm = Math.max(2.5, Math.min(5.2, 150 / Math.max(rows.length, 1)));
  const fontPt = rowMm < 3 ? 6 : rowMm < 3.6 ? 6.5 : rowMm < 4.2 ? 7 : 7.8;
  const td: React.CSSProperties = { border: "0.5pt solid #000", padding: "0 2px", textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", lineHeight: 1.05 };
  const th: React.CSSProperties = { ...td, fontWeight: 700, background: "#e5e7eb", whiteSpace: "normal", lineHeight: 1.15 };

  return (
    <div className="ms-page" style={{ width: "297mm", height: "210mm", padding: "6mm", background: "#fff", color: "#000", overflow: "hidden" }}>
      <div style={{ textAlign: "center", fontWeight: 700, fontSize: "10.5pt", lineHeight: 1.35 }}>
        <div>الجمهورية الجزائرية الديمقراطية الشعبية</div>
        <div style={{ fontSize: "9.5pt" }}>وزارة التربية الوطنية — مديرية التربية لولاية الوادي</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "8.5pt", fontWeight: 700, margin: "1.5mm 0", borderBottom: "1pt solid #000", paddingBottom: "1mm" }}>
        <span>المؤسسة: {SCHOOL_LINE}</span>
        <span>السنة الدراسية: 2026 / 2027</span>
        <span>المادة: الرياضيات</span>
        <span>أستاذ المادة: محمد عدايكة</span>
        <span>القسم: {cls}</span>
        <span>الفصل: {TRI_NAME[trimester]}</span>
      </div>
      <div style={{ textAlign: "center", fontWeight: 700, fontSize: "9.5pt", marginBottom: "1.5mm" }}>دفتر التنقيط والتقويم البيداغوجي الفصلي</div>

      <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", fontSize: `${fontPt}pt` }}>
        <colgroup>
          <col style={{ width: "2.4%" }} />
          <col style={{ width: "13%" }} />
          <col style={{ width: "3.6%" }} />
          {CELLS.map((c) => (
            <col key={c.key} style={{ width: "4.1%" }} />
          ))}
          <col style={{ width: "5%" }} />
          <col style={{ width: "5%" }} />
          <col style={{ width: "4.4%" }} />
          <col style={{ width: "5%" }} />
          <col style={{ width: "4.6%" }} />
          <col style={{ width: "5%" }} />
          <col style={{ width: "3.2%" }} />
          <col />
        </colgroup>
        <thead>
          <tr>
            <th style={th} rowSpan={2}>#</th>
            <th style={{ ...th, textAlign: "right" }} rowSpan={2}>اللقب والاسم</th>
            <th style={th} rowSpan={2}>الفوج</th>
            <th style={th} colSpan={8}>عناصر التقويم المستمر</th>
            <th style={{ ...th, background: "#fee2e2" }} rowSpan={2}>التقويم الحقيقي /20</th>
            <th style={{ ...th, background: "#d1fae5" }} rowSpan={2}>التقويم المعتمد /20</th>
            <th style={th} rowSpan={2}>الفرض /20</th>
            <th style={th} rowSpan={2}>المراقبة المستمرة /20</th>
            <th style={th} rowSpan={2}>الاختبار /20</th>
            <th style={{ ...th, background: "#fef3c7" }} rowSpan={2}>المعدل الفصلي</th>
            <th style={th} rowSpan={2}>الرتبة</th>
            <th style={{ ...th, textAlign: "right" }} rowSpan={2}>ملاحظات الأستاذ</th>
          </tr>
          <tr>
            {CELLS.map((c) => (
              <th key={c.key} style={{ ...th, fontSize: `${fontPt - 0.8}pt` }}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((s, i) => {
            const real = realContinuous(s as unknown as GradeLike);
            const avg = parseScore(s.termAverage);
            return (
              <tr key={s.studentId} style={{ height: `${rowMm}mm`, background: i % 2 ? "#f8fafc" : "#fff" }}>
                <td style={td}>{i + 1}</td>
                <td style={{ ...td, textAlign: "right", fontWeight: 700 }}>{s.studentName}</td>
                <td style={td}>{show(s.groupName)}</td>
                {CELLS.map((c) => (
                  <td key={c.key} style={td}>
                    {c.key === "bonusScore" && s.bonusScore ? `+${s.bonusScore}` : show(s[c.key])}
                  </td>
                ))}
                <td style={{ ...td, color: "#b91c1c", fontWeight: 700 }}>{fmt(real)}</td>
                <td style={{ ...td, color: "#065f46", fontWeight: 700 }}>{show(s.continuousScore)}</td>
                <td style={{ ...td, fontWeight: 700 }}>{show(s.test1Score)}</td>
                <td style={{ ...td, fontWeight: 700 }}>{show(s.continuousMonitoring)}</td>
                <td style={{ ...td, fontWeight: 700 }}>{show(s.examScore)}</td>
                <td style={{ ...td, fontWeight: 700, background: avg !== null && avg >= 10 ? "#fef3c7" : undefined }}>{show(s.termAverage)}</td>
                <td style={td}>{st.ranks[i] ?? "—"}</td>
                <td style={{ ...td, textAlign: "right", fontSize: `${fontPt - 0.8}pt` }}>{s.appreciation || ""}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div style={{ display: "flex", gap: "2mm", marginTop: "2mm", fontSize: "7.8pt", fontWeight: 700 }}>
        {[
          ["عدد التلاميذ", st.total],
          ["الغائبون", st.absent],
          ["أعلى معدل", st.highest],
          ["أدنى معدل", st.lowest],
          ["معدل الفوج", st.classAverage],
          ["الحاصلون على المعدل", st.passing],
          ["نسبة النجاح", `${st.passRate}%`],
        ].map(([k, v]) => (
          <div key={String(k)} style={{ flex: 1, border: "0.5pt solid #000", padding: "0.8mm 1.5mm", display: "flex", justifyContent: "space-between" }}>
            <span>{k}</span>
            <span>{v}</span>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "2.5mm", fontSize: "8pt", fontWeight: 700 }}>
        <span>حرر بـ: حي المنظر الجميل، ولاية الوادي في: ....................</span>
        <span>إمضاء أستاذ المادة: محمد عدايكة</span>
        <span>إمضاء وختم السيد المدير</span>
      </div>
    </div>
  );
}

export default function OfficialMinistryPdfModal({
  isOpen,
  onClose,
  classNameTitle,
  trimester,
  students,
  classes,
  loadClass,
}: OfficialMinistryPdfModalProps) {
  const [scope, setScope] = useState<"one" | "all">("one");
  const [all, setAll] = useState<{ cls: string; rows: StudentMinistryRow[] }[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  // تحميل الأفواج الأخرى عند اختيار «كل الأفواج» (الفوج الحالي من الشاشة مباشرة)
  useEffect(() => {
    if (scope !== "all" || all || !classes || !loadClass) return;
    let cancel = false;
    setBusy(true);
    setErr("");
    Promise.all(classes.map(async (cls) => ({ cls, rows: cls === classNameTitle ? students : await loadClass(cls) })))
      .then((res) => !cancel && setAll(res))
      .catch(() => !cancel && setErr("تعذّر جلب نقاط بعض الأفواج"))
      .finally(() => !cancel && setBusy(false));
    return () => {
      cancel = true;
    };
  }, [scope, all, classes, loadClass, classNameTitle, students]);

  if (!isOpen) return null;
  const pages = scope === "all" && all ? all : [{ cls: classNameTitle, rows: students }];

  return createPortal(
    <div id="ministry-print" className="fixed inset-0 z-[10000] overflow-auto bg-slate-700/90" dir="rtl">
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 0; }
          html, body { background: #fff !important; }
          body > *:not(#ministry-print) { display: none !important; }
          #ministry-print { position: static !important; overflow: visible !important; background: #fff !important; }
          #ministry-print .ms-bar { display: none !important; }
          #ministry-print .ms-wrap { margin: 0 !important; box-shadow: none !important; }
          #ministry-print .ms-wrap + .ms-wrap { break-before: page; }
        }
        #ministry-print .ms-page { font-family: Arial, "Cairo", sans-serif; }
      `}</style>

      <div className="ms-bar sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-3 shadow">
        <div className="text-sm font-black text-slate-900">كشف النقاط الرسمي — الفصل {TRI_NAME[trimester]}</div>
        <div className="flex flex-wrap items-center gap-2">
          {classes && loadClass && (
            <div className="flex items-center rounded-xl bg-slate-100 p-1 text-xs font-black">
              <button type="button" onClick={() => setScope("one")} className={`rounded-lg px-3 py-1.5 ${scope === "one" ? "bg-emerald-700 text-white" : "text-slate-600"}`}>
                الفوج {classNameTitle}
              </button>
              <button type="button" onClick={() => setScope("all")} className={`rounded-lg px-3 py-1.5 ${scope === "all" ? "bg-emerald-700 text-white" : "text-slate-600"}`}>
                كل الأفواج ({classes.length} صفحات)
              </button>
            </div>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-black text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}
            {busy ? "جارٍ جلب الأفواج…" : "طباعة / حفظ PDF"}
          </button>
          <button type="button" onClick={onClose} className="rounded-xl bg-slate-200 p-2 text-slate-700" aria-label="إغلاق">
            <X className="h-4 w-4" />
          </button>
        </div>
        {err && <p className="w-full text-xs font-bold text-red-600">{err}</p>}
      </div>

      {pages.map((p) => (
        <div key={p.cls} className="ms-wrap mx-auto my-6 w-fit shadow-lg">
          <ClassPage cls={p.cls} trimester={trimester} rows={p.rows} />
        </div>
      ))}
    </div>,
    document.body
  );
}
