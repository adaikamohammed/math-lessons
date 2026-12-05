import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink, Star } from "lucide-react";
import { pageMetadata } from "@/lib/seo";
import { LEARNPLUS_SITE, NETWORK_APPS } from "@/lib/platforms";
import { PlatformLink } from "@/components/PlatformLink";

export const metadata: Metadata = pageMetadata("شبكة تعلّم بلس", "منصة تعلّم بلس وتطبيقات LearnQuiz التعليمية: دروس وتحديات لكل مرحلة.");

export default function PlatformsPage() {
  const main = NETWORK_APPS.find((a) => a.kind === "platform")!;
  const quizzes = NETWORK_APPS.filter((a) => a.kind === "quiz");
  return (
    <div className="pb-16 pt-3 space-y-4 fade-up">
      <div className="flex items-center gap-3 bg-white p-3.5 rounded-2xl border border-slate-100 shadow-2xs">
        <Link href="/" aria-label="الرجوع" className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-600 shrink-0"><ArrowRight className="w-5 h-5" /></Link>
        <div>
          <h1 className="text-base font-black text-slate-900">🌐 شبكة تعلّم بلس</h1>
          <p className="text-[11px] text-slate-500 font-bold">منصات وتطبيقات تعليمية جزائرية تكمّل ما تتعلمه هنا</p>
        </div>
      </div>

      <p className="text-xs text-slate-700 font-bold leading-relaxed bg-emerald-50/60 border border-emerald-100 rounded-2xl p-3.5">
        هذا الموقع جزء من رؤية أوسع: أن يجد كل تلميذ جزائري ما يعينه على الفهم والمراجعة في مكان واحد وبالمجان قدر الإمكان.
        تعلّم بلس هي المنصة الأم، وحولها تطبيقات LearnQuiz للتدرّب بالأسئلة والتحدي، لكل مرحلة تطبيق.
      </p>

      <section className="space-y-2">
        <h2 className="text-xs font-black text-slate-500">المنصة الأم</h2>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-3.5 flex gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={main.icon} alt={main.name} width={64} height={64} className="w-16 h-16 rounded-2xl shrink-0 border border-slate-100" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-center gap-2"><span className="font-black text-sm">{main.name}</span>{main.rating && <Rating v={main.rating} />}</div>
            <p className="text-[11px] text-slate-600 font-bold leading-relaxed">{main.tagline}</p>
            <div className="flex flex-wrap gap-2">
              <PlatformLink id={main.id} href={main.url} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-black inline-flex items-center gap-1">حمّل من Google Play <ExternalLink className="w-3 h-3" /></PlatformLink>
              <PlatformLink id="learnplus_site" href={LEARNPLUS_SITE} className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-[11px] font-black inline-flex items-center gap-1">الموقع <ExternalLink className="w-3 h-3" /></PlatformLink>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-xs font-black text-slate-500">تطبيقات LearnQuiz للتدرّب والتحدي</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {quizzes.map((a) => (
            <div key={a.id} className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-3 flex gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.icon} alt={a.name} width={56} height={56} loading="lazy" className="w-14 h-14 rounded-2xl shrink-0 border border-slate-100" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center gap-2"><span className="font-black text-sm">{a.name}</span>{a.rating && <Rating v={a.rating} />}</div>
                <p className="text-[11px] text-slate-600 font-bold leading-relaxed">{a.tagline}</p>
                <PlatformLink id={a.id} href={a.url} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-black inline-flex items-center gap-1">حمّل من Google Play <ExternalLink className="w-3 h-3" /></PlatformLink>
              </div>
            </div>
          ))}
        </div>
      </section>

      <p className="text-[10px] text-slate-400 text-center">التقييمات كما تظهر في Google Play وقت إعداد الصفحة. التطبيقات من تطوير AdaikaTech.</p>
    </div>
  );
}

function Rating({ v }: { v: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-amber-700 bg-amber-50 border border-amber-200/80 px-1.5 py-0.5 rounded-md">
      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />{v.toLocaleString("ar-DZ")}
    </span>
  );
}
