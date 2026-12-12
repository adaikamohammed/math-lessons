"use client";

import { useState } from "react";
import {
  impactOfContinuous,
  LENIENT_FLOORS,
  raiseChoices,
  raiseModeLabel,
  type GradeLike,
} from "@/lib/gradeInsights";

type Row = GradeLike & {
  studentId: string;
  studentName: string;
  className: string;
  continuousRaiseMode?: string;
};

const fmt = (n: number | null | undefined) =>
  n === null || n === undefined ? "—" : String(Math.round(n * 100) / 100);

/** صندوق «رفع التقويم» داخل بطاقة التلميذ: الحقيقي، نظام الأداء، نظام التساهل، قيمة يدوية */
export default function ContinuousRaiseBox({
  row,
  trimester,
  floor,
  onFloorChange,
  hideAverage = false,
  hideContinuous = false,
  busyBlocked,
  onApplied,
}: {
  row: Row;
  trimester: number;
  floor: number;
  onFloorChange: (f: number) => void;
  /** وضع التلاميذ: إخفاء أثر الرفع على المعدل (يكشف الاختبار) */
  hideAverage?: boolean;
  /** وضع التلاميذ: إخفاء قيمتي التقويم الحقيقي والمعتمد */
  hideContinuous?: boolean;
  busyBlocked: boolean;
  onApplied: (value: number | null, mode?: string) => void;
}) {
  const [manual, setManual] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const c = raiseChoices(row, floor);
  const avgAfter = (v: number | null) => (v === null || hideAverage ? null : impactOfContinuous(row, v).after.average);
  const shown = (v: number | null) => (hideContinuous ? "•••" : fmt(v));

  const apply = async (value: number | null, mode?: string) => {
    if (busyBlocked) {
      setMsg({ ok: false, text: "انتظر اكتمال حفظ تعديلاتك ثم أعد المحاولة" });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/grades/adjust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trimester,
          items: [
            {
              studentId: row.studentId,
              studentName: row.studentName,
              className: row.className,
              value,
              mode,
              suggested: mode === "performance" ? c.performance ?? undefined : mode?.startsWith("lenient") ? c.lenient ?? undefined : undefined,
              reason: mode ? raiseModeLabel(mode) : undefined,
            },
          ],
        }),
      });
      if (!res.ok) throw new Error();
      setMsg({ ok: true, text: value === null ? "↺ عاد التقويم إلى قيمته الحقيقية" : `✓ اعتُمد التقويم ${fmt(value)}` });
      setManual("");
      onApplied(value, value === null ? undefined : mode);
    } catch {
      setMsg({ ok: false, text: "تعذّر الحفظ" });
    } finally {
      setBusy(false);
    }
  };

  const manualValue = (() => {
    const n = Number(manual.replace(/[,،]/g, "."));
    return manual.trim() !== "" && Number.isFinite(n) && n >= 0 && n <= 20 ? n : null;
  })();

  const option = (label: string, value: number | null, mode: string, tone: string) => {
    const same = value !== null && c.approved !== null && value === c.approved;
    const noGain = value !== null && c.real !== null && value <= c.real && c.approved === null;
    return (
      <button
        type="button"
        disabled={busy || value === null || same || noGain}
        onClick={() => apply(value, mode)}
        className={`flex-1 min-w-[120px] rounded-xl border-2 p-2 text-right transition disabled:opacity-50 disabled:cursor-not-allowed ${tone}`}
        title={noGain ? "لا يرفع التقويم الحقيقي" : same ? "هذه هي القيمة المعتمدة حالياً" : "اضغط للاعتماد"}
      >
        <div className="text-[10px] font-black opacity-80">{label}</div>
        <div className="text-base font-black font-mono">{fmt(value)}</div>
        {value !== null && avgAfter(value) !== null && (
          <div className="text-[10px] font-bold opacity-80">المعدل ← {fmt(avgAfter(value))}</div>
        )}
      </button>
    );
  };

  return (
    <div className="p-3 rounded-2xl border-2 border-amber-200 bg-amber-50/60 space-y-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="text-xs font-black text-slate-900">⬆️ رفع التقويم</div>
        <div className="flex items-center gap-2 text-[11px] font-bold text-slate-700 flex-wrap">
          <span>
            الحقيقي: <b className="font-mono text-slate-900">{shown(c.real)}</b>
          </span>
          {c.approved !== null && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-900">
              المعتمد: <b className="font-mono">{shown(c.approved)}</b>
              {row.continuousRaiseMode ? ` (${raiseModeLabel(row.continuousRaiseMode)})` : ""}
            </span>
          )}
        </div>
      </div>

      {c.absent ? (
        <p className="text-[11px] font-bold text-red-700">
          التلميذ غائب عن الفرض أو الاختبار: لا اقتراح آلي، ويمكنك إدخال قيمة يدوية.
        </p>
      ) : c.performanceIndex === null ? (
        <p className="text-[11px] font-bold text-slate-500">لا فرض ولا اختبار مسجّل بعد: لا اقتراح.</p>
      ) : (
        <div className="flex gap-2 flex-wrap">
          {option(`نظام الأداء (مؤشر ${fmt(c.performanceIndex)})`, c.performance, "performance", "border-sky-300 bg-white text-sky-900 hover:bg-sky-50")}
          {option(`نظام التساهل (حد ${floor})`, c.lenient, `lenient:${floor}`, "border-amber-300 bg-white text-amber-900 hover:bg-amber-50")}
        </div>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        <label className="flex items-center gap-1 text-[11px] font-bold text-slate-700">
          حد التساهل:
          <select
            value={floor}
            onChange={(e) => onFloorChange(Number(e.target.value))}
            className="rounded-lg border border-slate-300 bg-white px-1.5 py-1 text-[11px] font-black"
          >
            {LENIENT_FLOORS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>
        <input
          value={manual}
          onChange={(e) => setManual(e.target.value)}
          inputMode="decimal"
          placeholder="قيمة يدوية"
          className="w-24 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-black font-mono text-center"
        />
        <button
          type="button"
          disabled={busy || manualValue === null}
          onClick={() => apply(manualValue, "manual")}
          className="px-2.5 py-1 rounded-lg bg-slate-800 text-white text-[11px] font-black disabled:opacity-40"
        >
          اعتماد{manualValue !== null && avgAfter(manualValue) !== null ? ` (المعدل ${fmt(avgAfter(manualValue))})` : ""}
        </button>
        {c.approved !== null && (
          <button
            type="button"
            disabled={busy}
            onClick={() => apply(null)}
            className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 text-[11px] font-black disabled:opacity-40"
          >
            ↺ تراجع إلى الحقيقي
          </button>
        )}
        {msg && <span className={`text-[11px] font-black ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</span>}
      </div>
    </div>
  );
}
