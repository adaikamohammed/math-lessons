"use client";

import { useCallback, useEffect, useState } from "react";
import type { ClassViewSummary, ViewsSummary } from "@/lib/gradesViews";

/** عدّاد اطلاع الأولياء على كشف النقاط: لكل فوج، بلا أسماء */
export default function GradesViewsPanel() {
  const [trimester, setTrimester] = useState(1);
  const [data, setData] = useState<ViewsSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetch(`/api/grades/views?trimester=${trimester}&_t=${Date.now()}`, { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "تعذر التحميل");
        setData(d);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "تعذر التحميل"))
      .finally(() => setLoading(false));
  }, [trimester]);

  useEffect(load, [load]);

  const maxDay = Math.max(1, ...(data?.days.map((d) => d.views) || [0]));

  return (
    <div className="p-3 rounded-2xl border-2 border-sky-200 bg-sky-50/50 space-y-3 col-span-full">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-lg">👀</span>
          <div>
            <div className="text-xs font-black text-slate-900">من اطّلع على كشف النقاط؟</div>
            <div className="text-[10px] font-bold text-slate-500">
              أعداد فقط بلا أسماء. يُحسب الجهاز مرة واحدة لكل تلميذ في الفصل، ولا يُحسب بحثك كأستاذ مسجّل.
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {[1, 2, 3].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTrimester(t)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-black border ${
                trimester === t ? "bg-sky-600 text-white border-sky-600" : "bg-white text-slate-700 border-slate-200"
              }`}
            >
              الفصل {t}
            </button>
          ))}
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="px-2.5 py-1 rounded-lg text-[11px] font-black border bg-white text-slate-700 border-slate-200 disabled:opacity-50"
          >
            {loading ? "…" : "↻ تحديث"}
          </button>
        </div>
      </div>

      {error && <div className="text-[11px] font-black text-rose-700">{error}</div>}

      {data && (
        <>
          <Row c={data.total} strong />
          <div className="space-y-1.5">
            {data.classes.map((c) => (
              <Row key={c.className} c={c} />
            ))}
          </div>

          <div>
            <div className="text-[10px] font-black text-slate-600 mb-1">الاطلاعات الجديدة في آخر 14 يوماً</div>
            <div className="flex items-end gap-1 h-16" dir="ltr">
              {data.days.map((d) => (
                <div key={d.date} className="flex-1 flex flex-col items-center justify-end h-full" title={`${d.date}: ${d.views}`}>
                  {d.views > 0 && <span className="text-[9px] font-black text-sky-800">{d.views}</span>}
                  <div
                    className="w-full rounded-t bg-sky-500"
                    style={{ height: `${(d.views / maxDay) * 100}%`, minHeight: d.views ? 3 : 1, opacity: d.views ? 1 : 0.25 }}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-between text-[9px] font-bold text-slate-400 mt-0.5" dir="ltr">
              <span>{data.days[0]?.date.slice(5)}</span>
              <span>{data.days[data.days.length - 1]?.date.slice(5)}</span>
            </div>
          </div>

          <p className="text-[10px] text-slate-500 font-bold leading-relaxed">
            ملاحظة: العدد يخص الأجهزة وليس الأولياء بالضبط؛ وليّ يبحث من هاتفين يُحسب مرتين، ووليّان على نفس الهاتف يُحسبان جهازاً واحداً لكل تلميذ.
          </p>
        </>
      )}
    </div>
  );
}

function Row({ c, strong = false }: { c: ClassViewSummary; strong?: boolean }) {
  return (
    <div className={`rounded-xl p-2 ${strong ? "bg-white border border-sky-200" : "bg-white/70"}`}>
      <div className="flex items-center justify-between gap-2 text-[11px] font-black text-slate-800 flex-wrap">
        <span className={strong ? "text-sky-900" : ""}>{c.className}</span>
        <span className="text-slate-600">
          <b className="text-slate-900">{c.students}</b> من {c.totalStudents} تلميذاً ({c.pct}%) · {c.devices} جهازاً · الموقع{" "}
          {c.web} · التطبيق {c.app}
        </span>
      </div>
      <div className="h-2 mt-1 rounded-full bg-slate-200 overflow-hidden">
        <div className="h-full rounded-full bg-sky-500" style={{ width: `${Math.min(100, c.pct)}%` }} />
      </div>
    </div>
  );
}
