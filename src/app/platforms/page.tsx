import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink, Star } from "lucide-react";
import { pageMetadata } from "@/lib/seo";
import { NETWORK, NETWORK_SITE, type NetworkItem } from "@/lib/platforms";
import { PlatformLink } from "@/components/PlatformLink";

export const metadata: Metadata = pageMetadata("شبكة تعلّم", "رؤية متكاملة للتعليم الرقمي من AdaikaTech: تعلّم بلس وتطبيقات LearnQuiz ومعدّل+ وغيرها.");

export default function PlatformsPage() {
  const main = NETWORK.find((a) => a.id === "learnplus")!;
  const quizzes = NETWORK.filter((a) => a.quizOf);
  const others = NETWORK.filter((a) => a.group === "students" && a.id !== "learnplus" && !a.quizOf);
  const teachers = NETWORK.filter((a) => a.group === "teachers");
  return (
    <div className="pb-16 pt-3 space-y-5 fade-up">
      <div className="flex items-center gap-3 bg-white p-3.5 rounded-2xl border border-slate-100 shadow-2xs">
        <Link href="/" aria-label="الرجوع" className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-600 shrink-0"><ArrowRight className="w-5 h-5" /></Link>
        <div>
          <h1 className="text-base font-black text-slate-900">🌐 شبكة تعلّم</h1>
          <p className="text-[11px] text-slate-500 font-bold">رؤية متكاملة للتعليم الرقمي — من تطوير AdaikaTech</p>
        </div>
      </div>

      <p className="text-xs text-slate-700 font-bold leading-relaxed bg-emerald-50/60 border border-emerald-100 rounded-2xl p-3.5">
        نسعى لرقمنة وتطوير التعليم في الجزائر. هذا الموقع جزء من «شبكة تعلّم»: منصة أم للدروس، وتطبيقات للتدرّب بالاختبارات، وأدوات للمعدل والملفات والمجتمع، وأخرى تعين الأستاذ. كل ما يهمّك كتلميذ أو ولي في الأقسام الأولى، وللأساتذة قسم أخير.
      </p>

      <Section title="المنصة الأم">
        <Card a={main} big />
      </Section>

      <Section title="LearnQuiz: تعلّم بالاختبارات" hint="لكل مرحلة تطبيق، بأسلوب التحدي كالألعاب">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">{quizzes.map((a) => <Card key={a.id} a={a} />)}</div>
      </Section>

      <Section title="أدوات ومجتمع للتلميذ والولي">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">{others.map((a) => <Card key={a.id} a={a} />)}</div>
      </Section>

      <Section title="للأساتذة">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">{teachers.map((a) => <Card key={a.id} a={a} />)}</div>
      </Section>

      <div className="text-center space-y-1">
        <PlatformLink id="network_site" href={NETWORK_SITE} className="text-[11px] font-black text-emerald-700 underline underline-offset-2">موقع AdaikaTech ←</PlatformLink>
        <p className="text-[10px] text-slate-400">السنة المذكورة هي سنة إطلاق كل منصة، والتقييمات كما تظهر في Google Play وقت إعداد الصفحة.</p>
      </div>
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <div className="flex items-baseline gap-2"><h2 className="text-xs font-black text-slate-600">{title}</h2>{hint && <span className="text-[10px] text-slate-400 font-bold">{hint}</span>}</div>
      {children}
    </section>
  );
}

function Card({ a, big }: { a: NetworkItem; big?: boolean }) {
  const size = big ? 64 : 56;
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-3 flex gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={a.icon} alt={a.name} width={size} height={size} loading="lazy" className={`${big ? "w-16 h-16" : "w-14 h-14"} rounded-2xl shrink-0 border border-slate-100 object-cover`} />
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-black text-sm">{a.name}</span>
          <span className="text-[10px] font-black text-slate-500 bg-slate-100 rounded-md px-1.5 py-0.5">منذ {a.year}</span>
          {a.rating && (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-amber-700 bg-amber-50 border border-amber-200/80 px-1.5 py-0.5 rounded-md">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />{a.rating.toLocaleString("ar-DZ")}
            </span>
          )}
        </div>
        <p className="text-[11px] text-slate-600 font-bold leading-relaxed">{a.tagline}</p>
        <PlatformLink id={a.id} href={a.url} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-black inline-flex items-center gap-1">
          {a.store === "play" ? "حمّل من Google Play" : "افتح الموقع"} <ExternalLink className="w-3 h-3" />
        </PlatformLink>
      </div>
    </div>
  );
}
