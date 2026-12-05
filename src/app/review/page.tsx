import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronLeft, ListChecks } from "lucide-react";
import { getLessonsData } from "@/lib/storage";
import { pageMetadata } from "@/lib/seo";
import { NOTEBOOKS } from "@/lib/types";
import { RatingBadge } from "@/components/RatingBadge";
import { summarizeRatings } from "@/lib/rating";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMetadata("ماذا تراجع للاختبار", "قوائم المراجعة التي حدّدها الأستاذ: الدروس والملفات المطلوبة قبل الاختبار.");

export default async function ReviewPage() {
  const data = await getLessonsData();
  const reviews = (data.examReviews || []).filter((r) => r.active !== false).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const lessons = new Map(data.lessons.map((l) => [l.id, l]));

  return (
    <div className="pb-16 pt-3 space-y-4 fade-up">
      <div className="flex items-center gap-3 bg-white p-3.5 rounded-2xl border border-slate-100 shadow-2xs">
        <Link href="/" aria-label="الرجوع" className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-600 shrink-0"><ArrowRight className="w-5 h-5" /></Link>
        <div>
          <h1 className="text-base font-black text-slate-900">📝 ماذا تراجع للاختبار؟</h1>
          <p className="text-[11px] text-slate-500 font-bold">الدروس والملفات التي حدّدها الأستاذ لكل اختبار</p>
        </div>
      </div>

      {reviews.length === 0 && <p className="text-center text-xs text-slate-500 py-12">لم ينشر الأستاذ قائمة مراجعة بعد.</p>}

      {reviews.map((r) => (
        <details key={r.id} className="group bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <summary className="list-none cursor-pointer select-none p-3.5 bg-emerald-50/50 space-y-1 [&::-webkit-details-marker]:hidden">
            <div className="flex items-center gap-2">
              <h2 className="font-black text-sm text-emerald-900 flex-1">{r.title}</h2>
              <span className="text-[10px] font-black text-emerald-800 bg-white border border-emerald-200 rounded-md px-2 py-0.5">{r.items.length} عنصر</span>
              <ChevronDown className="w-4 h-4 text-emerald-700 transition-transform group-open:rotate-180 shrink-0" />
            </div>
            <div className="flex flex-wrap gap-1.5 text-[10px] font-extrabold">
              {r.level && <span className="bg-white border border-emerald-200 text-emerald-800 px-2 py-0.5 rounded-md">{r.level === 1 ? "1 متوسط" : "2 متوسط"}</span>}
              {r.examDate && <span className="bg-white border border-amber-200 text-amber-800 px-2 py-0.5 rounded-md">🗓️ {r.examDate}</span>}
            </div>
            {r.message && <p className="text-xs text-slate-700 font-bold leading-relaxed whitespace-pre-line pt-1">{r.message}</p>}
          </summary>
          <ul className="divide-y divide-slate-100">
            {r.items.map((it) => {
              const l = lessons.get(it.lessonId);
              if (!l) return null;
              return (
                <li key={it.lessonId}>
                  <Link href={`/lesson/${l.id}`} className="flex items-center gap-3 p-3 hover:bg-slate-50 active:bg-slate-100">
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-black text-slate-900">{l.title}</div>
                      <div className="text-[10px] text-slate-500 font-bold mt-0.5 flex items-center gap-1.5">
                        <span>{NOTEBOOKS[(l.type || "lessons") as keyof typeof NOTEBOOKS]?.short} • {l.level === 1 ? "1 متوسط" : "2 متوسط"}</span>
                        <RatingBadge lesson={(() => { const sm = summarizeRatings(data.siteAnalytics?.ratings?.[l.id]); return { ratingAvg: sm.average, ratingCount: sm.count }; })()} />
                        {l.quiz?.length ? <span className="inline-flex items-center gap-0.5 text-indigo-700"><ListChecks className="w-3 h-3" /> اختبار قصير</span> : null}
                      </div>
                      {it.note && <div className="text-[11px] text-emerald-800 font-bold mt-1">📌 {it.note}</div>}
                    </div>
                    <ChevronLeft className="w-4 h-4 text-slate-300 shrink-0" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </details>
      ))}
    </div>
  );
}
