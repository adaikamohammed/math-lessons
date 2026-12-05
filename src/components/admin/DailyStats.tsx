"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BarChart3, Download, Printer, Share2, RefreshCw, Smartphone, Laptop, Tablet, ArrowLeft } from "lucide-react";
import type { DaysReport } from "@/lib/dayStats";
import { renderReportPng } from "@/lib/statsImage";
import { NO_TRACK_KEY } from "@/lib/analyticsClient";
import { CalendarHeatmap, WeekHourHeatmap } from "./Heatmaps";

type Resp = DaysReport & { labels: Record<string, string> };

const RANGES = [7, 14, 30, 90] as const;
const AR_DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

function dayParts(date: string) {
  const d = new Date(`${date}T12:00:00Z`);
  return { name: AR_DAYS[d.getUTCDay()], short: `${d.getUTCDate()}/${d.getUTCMonth() + 1}` };
}

function delta(cur: number, prev: number) {
  if (prev === 0) return cur > 0 ? { text: "جديد", up: true } : null;
  const p = Math.round(((cur - prev) / prev) * 100);
  return p === 0 ? null : { text: `${p > 0 ? "▲" : "▼"} ${Math.abs(p)}%`, up: p > 0 };
}

export default function DailyStats() {
  const [range, setRange] = useState<(typeof RANGES)[number]>(14);
  const [date, setDate] = useState<string | null>(null);
  const [data, setData] = useState<Resp | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [detailed, setDetailed] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [excluded, setExcluded] = useState(true);

  // جهاز الأستاذ لا يُحسب زائراً (يُفعَّل تلقائياً عند أول فتح للوحة)
  useEffect(() => {
    try {
      if (localStorage.getItem(NO_TRACK_KEY) === null) localStorage.setItem(NO_TRACK_KEY, "1");
      setExcluded(localStorage.getItem(NO_TRACK_KEY) === "1");
    } catch { /* ignore */ }
  }, []);
  const toggleExcluded = (on: boolean) => {
    setExcluded(on);
    try { localStorage.setItem(NO_TRACK_KEY, on ? "1" : "0"); } catch { /* ignore */ }
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const q = new URLSearchParams({ days: "365" });
      if (date) q.set("date", date);
      const r = await fetch(`/api/admin/stats/days?${q}`, { cache: "no-store" });
      if (!r.ok) throw new Error("تعذّر تحميل الإحصائيات");
      setData(await r.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطأ");
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  const bars = useMemo(() => (data ? data.days.slice(-range) : []), [data, range]);
  const maxDay = useMemo(() => Math.max(1, ...bars.map((d) => d.uniqueDevices)), [bars]);
  const sel = data?.selected;
  const idx = data ? data.days.findIndex((d) => d.date === sel?.date) : -1;
  const prev = idx > 0 && data ? data.days[idx - 1] : null;
  const cur = idx >= 0 && data ? data.days[idx] : null;
  const maxHour = Math.max(1, ...(sel?.hours || [1]));
  const maxPage = Math.max(1, ...(sel?.pages.map((p) => p.devices) || [1]));
  const label = (p: string) => data?.labels[p] || p;
  const sp = sel ? dayParts(sel.date) : null;

  const makeImage = async () => {
    if (!data || !sel) throw new Error("لا بيانات");
    return renderReportPng({ days: bars, selected: sel, labels: data.labels, detailed });
  };
  const fileName = () => `تقرير-الموقع-${bars[0]?.date ?? ""}_${bars[bars.length - 1]?.date ?? ""}.png`;
  const runExport = async (kind: "save" | "share" | "print") => {
    setExporting(true);
    setError("");
    try {
      const blob = await makeImage();
      const file = new File([blob], fileName(), { type: "image/png" });
      if (kind === "share" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "تقرير نشاط الموقع" });
      } else if (kind === "print") {
        const url = URL.createObjectURL(blob);
        const w = window.open("", "_blank");
        if (!w) throw new Error("اسمح بالنوافذ المنبثقة لطباعة التقرير");
        w.document.write(`<title>تقرير نشاط الموقع</title><style>@page{margin:8mm}body{margin:0}img{width:100%}</style><img src="${url}" onload="setTimeout(function(){print()},200)">`);
        w.document.close();
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName();
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) setError(e instanceof Error ? e.message : "تعذّر التصدير");
    } finally {
      setExporting(false);
    }
  };

  const cards = cur && sel
    ? [
        { t: "أجهزة فريدة", v: cur.uniqueDevices, d: prev ? delta(cur.uniqueDevices, prev.uniqueDevices) : null, c: "text-emerald-700" },
        { t: "جدد / عائدون", v: `${cur.newDevices} / ${cur.returningDevices}`, d: null, c: "text-slate-900" },
        { t: "الزيارات (جلسات)", v: cur.sessions, d: prev ? delta(cur.sessions, prev.sessions) : null, c: "text-slate-900" },
        { t: "صفحات شوهدت", v: cur.pageViews, d: prev ? delta(cur.pageViews, prev.pageViews) : null, c: "text-slate-900" },
        { t: "ذروة الدخول", v: sel.summary.peakHour === null ? "—" : `${String(sel.summary.peakHour).padStart(2, "0")}:00`, d: null, c: "text-slate-900" },
        { t: "صفحات لكل جهاز", v: cur.uniqueDevices ? (cur.pageViews / cur.uniqueDevices).toFixed(1) : "—", d: null, c: "text-slate-900" },
      ]
    : [];

  return (
    <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-sm space-y-5" aria-label="إحصائيات يومية دقيقة">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center shadow-md">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black text-slate-900">الإحصائيات اليومية الدقيقة</h3>
            <p className="text-[11px] text-slate-500">
              كل يوم منفصل (بتوقيت الجزائر) • الجهاز يُعدّ مرة واحدة في اليوم
              {data?.since ? ` • القياس الدقيق منذ ${data.since}` : ""}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 overflow-hidden text-xs font-black">
            {RANGES.map((r) => (
              <button key={r} onClick={() => setRange(r)} className={`px-3 py-1.5 ${range === r ? "bg-emerald-600 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}>
                {r} يوم
              </button>
            ))}
          </div>
          <button onClick={load} aria-label="تحديث" className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </header>

      <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 cursor-pointer">
        <input type="checkbox" checked={excluded} onChange={(e) => toggleExcluded(e.target.checked)} />
        استثناء هذا الجهاز من الإحصائيات (لا أُحسب زائراً عند تصفح موقعي)
      </label>

      {data && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 p-2.5">
          <span className="text-xs font-black text-emerald-900">تقرير للأولياء ({bars.length} يوماً):</span>
          <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={detailed} onChange={(e) => setDetailed(e.target.checked)} />
            مع «أين ذهبوا» (الأصل: مختصر بلا أسماء صفحات)
          </label>
          <div className="flex gap-1.5 mr-auto">
            <button disabled={exporting} onClick={() => runExport("save")} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-black disabled:opacity-60"><Download className="w-3.5 h-3.5" />حفظ كصورة</button>
            <button disabled={exporting} onClick={() => runExport("share")} className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-300 bg-white text-emerald-800 text-xs font-black disabled:opacity-60"><Share2 className="w-3.5 h-3.5" />مشاركة</button>
            <button disabled={exporting} onClick={() => runExport("print")} className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-black disabled:opacity-60"><Printer className="w-3.5 h-3.5" />PDF / طباعة</button>
          </div>
        </div>
      )}

      {error && <div className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">{error}</div>}

      {data && (
        <>
          {/* أعمدة الأيام */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-black text-slate-700">الأجهزة الفريدة في كل يوم</h4>
              <div className="flex items-center gap-3 text-[11px] font-bold text-slate-600">
                <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm bg-emerald-600" /> جدد</span>
                <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm bg-emerald-300" /> عائدون</span>
              </div>
            </div>
            <div className="flex items-end gap-1 h-44 border-b border-slate-200 pt-4" dir="ltr">
              {bars.map((d) => {
                const p = dayParts(d.date);
                const active = d.date === sel?.date;
                const h = (d.uniqueDevices / maxDay) * 100;
                return (
                  <button
                    key={d.date}
                    onClick={() => setDate(d.date)}
                    title={`${p.name} ${p.short}: ${d.uniqueDevices} جهاز`}
                    aria-label={`${p.name} ${p.short}: ${d.uniqueDevices} جهاز فريد`}
                    aria-pressed={active}
                    className={`group flex-1 min-w-0 h-full flex flex-col justify-end items-center rounded-t-md ${active ? "bg-emerald-50" : "hover:bg-slate-50"}`}
                  >
                    <span className="text-[10px] font-black text-slate-700 mb-0.5">{d.uniqueDevices || ""}</span>
                    <div className="w-full max-w-9 flex flex-col justify-end rounded-t-md overflow-hidden" style={{ height: `${h}%`, minHeight: d.uniqueDevices ? 3 : 0 }}>
                      <div className="bg-emerald-300" style={{ flex: d.returningDevices }} />
                      <div className="bg-emerald-600" style={{ flex: d.newDevices }} />
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="flex gap-1 mt-1" dir="ltr">
              {bars.map((d, i) => {
                const p = dayParts(d.date);
                const show = bars.length <= 14 || i % Math.ceil(bars.length / 14) === 0;
                return (
                  <div key={d.date} className="flex-1 min-w-0 text-center text-[9px] font-bold text-slate-500 leading-tight">
                    {show ? p.short : ""}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <CalendarHeatmap days={data.days} selected={sel?.date} onSelect={setDate} />
            <WeekHourHeatmap days={bars} />
          </div>

          {/* اليوم المختار */}
          {sel && sp && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-black text-slate-900">
                  {sp.name} {sp.short} <span className="text-slate-500 font-bold text-xs">({sel.date})</span>
                </h4>
                <input
                  type="date"
                  value={sel.date}
                  max={data.days[data.days.length - 1].date}
                  onChange={(e) => e.target.value && setDate(e.target.value)}
                  className="text-xs font-bold border border-slate-200 rounded-xl px-2 py-1.5"
                  aria-label="اختيار تاريخ"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {cards.map((c) => (
                  <div key={c.t} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="text-[11px] font-bold text-slate-500">{c.t}</div>
                    <div className={`text-xl font-black ${c.c}`}>{c.v}</div>
                    {c.d && <div className={`text-[11px] font-black ${c.d.up ? "text-emerald-700" : "text-red-700"}`}>{c.d.text} عن اليوم السابق</div>}
                  </div>
                ))}
              </div>

              {cur && cur.uniqueDevices === 0 ? (
                <p className="text-xs font-bold text-slate-500 bg-slate-50 border border-dashed border-slate-300 rounded-xl p-4 text-center">
                  لا توجد بيانات دقيقة لهذا اليوم{data.since && sel.date < data.since ? ` (القياس الدقيق بدأ في ${data.since})` : ""}.
                </p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* الساعات */}
                  <div className="rounded-xl border border-slate-200 p-3">
                    <h5 className="text-xs font-black text-slate-700 mb-2">متى دخلوا؟ (أجهزة جديدة في كل ساعة)</h5>
                    <div className="flex items-end gap-0.5 h-24" dir="ltr">
                      {sel.hours.map((v, h) => (
                        <div key={h} className="flex-1 h-full flex flex-col justify-end items-center" title={`${String(h).padStart(2, "0")}:00 — ${v}`}>
                          <div className="w-full rounded-t-sm bg-teal-500" style={{ height: `${(v / maxHour) * 100}%`, minHeight: v ? 2 : 0 }} />
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between text-[9px] font-bold text-slate-500 mt-1" dir="ltr">
                      <span>00</span><span>06</span><span>12</span><span>18</span><span>23</span>
                    </div>
                  </div>

                  {/* الأجهزة */}
                  <div className="rounded-xl border border-slate-200 p-3 space-y-2">
                    <h5 className="text-xs font-black text-slate-700">نوع الأجهزة</h5>
                    {([
                      ["mobile", "هاتف", Smartphone],
                      ["desktop", "حاسوب", Laptop],
                      ["tablet", "لوحي", Tablet],
                    ] as const).map(([k, name, Icon]) => {
                      const v = sel.deviceTypes[k];
                      const total = cur?.uniqueDevices || 1;
                      return (
                        <div key={k} className="flex items-center gap-2 text-xs font-bold text-slate-700">
                          <Icon className="w-4 h-4 text-slate-500" />
                          <span className="w-12">{name}</span>
                          <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500" style={{ width: `${(v / total) * 100}%` }} />
                          </div>
                          <span className="w-16 text-left" dir="ltr">{v} ({Math.round((v / total) * 100)}%)</span>
                        </div>
                      );
                    })}
                    <div className="text-[11px] text-slate-500 pt-1">
                      {Object.entries(sel.os).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${v}`).join(" • ")}
                    </div>
                  </div>

                  {/* أين ذهبوا */}
                  <div className="rounded-xl border border-slate-200 p-3 lg:col-span-2">
                    <h5 className="text-xs font-black text-slate-700 mb-2">أين ذهبوا؟ (أجهزة فريدة زارت كل صفحة)</h5>
                    {sel.pages.length === 0 ? (
                      <p className="text-xs text-slate-500">لا تنقّلات مسجّلة لهذا اليوم.</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {sel.pages.slice(0, 12).map((p) => (
                          <li key={p.path} className="flex items-center gap-2 text-xs font-bold text-slate-700">
                            <span className="w-40 sm:w-64 truncate" title={label(p.path)}>{label(p.path)}</span>
                            <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-indigo-500" style={{ width: `${(p.devices / maxPage) * 100}%` }} />
                            </div>
                            <span className="w-20 text-left text-slate-600" dir="ltr">{p.devices} جهاز • {p.views}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* مسارات التنقل */}
                  {sel.flows.length > 0 && (
                    <div className="rounded-xl border border-slate-200 p-3 lg:col-span-2">
                      <h5 className="text-xs font-black text-slate-700 mb-2">أشهر مسارات التنقل</h5>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {sel.flows.slice(0, 8).map((f) => (
                          <li key={`${f.from}>${f.to}`} className="min-w-0 flex items-center gap-1.5 text-[11px] font-bold text-slate-700 bg-slate-50 rounded-lg px-2 py-1.5">
                            <span className="truncate max-w-[40%]">{label(f.from)}</span>
                            <ArrowLeft className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate flex-1">{label(f.to)}</span>
                            <span className="text-emerald-700 shrink-0">{f.count}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
      {!data && !error && <p className="text-xs font-bold text-slate-500">جارٍ التحميل…</p>}
    </section>
  );
}
