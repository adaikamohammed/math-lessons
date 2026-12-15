import Link from "next/link";
import {
  ChevronLeft,
  Calendar,
  Clock,
  Megaphone,
  Users,
  BookOpen,
  Trophy,
  Scale,
  MessageSquare,
  Lock,
  Calculator,
  Eye,
  Gift,
  Sparkles,
  TrendingUp,
  GraduationCap,
  Award,
} from "lucide-react";
import { getLessonsData } from "@/lib/storage";
import { getFeatureMetrics } from "@/lib/types";
import HomeAnnouncements from "@/components/HomeAnnouncements";
import ReplyNotifier from "@/components/ReplyNotifier";
import { isPublicVisible, sortAnnouncements } from "@/lib/announcements";
import FeatureViewBadge from "@/components/FeatureViewBadge";
import { HomeLessonShortcuts } from "@/components/HomeLessonShortcuts";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const years = [
  {
    level: 1,
    title: "السنة الأولى متوسط",
    subtitle: "دروس مصورة للسبورة • حلول الواجبات والتمارين",
    tag: "1م",
    gradient: "from-emerald-600 to-teal-700",
    shadow: "shadow-emerald-600/20",
    border: "border-emerald-200/90 hover:border-emerald-400",
    badgeBg: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  {
    level: 2,
    title: "السنة الثانية متوسط",
    subtitle: "دروس مصورة للسبورة • حلول الواجبات والتمارين",
    tag: "2م",
    gradient: "from-teal-600 to-cyan-700",
    shadow: "shadow-teal-600/20",
    border: "border-teal-200/90 hover:border-teal-400",
    badgeBg: "bg-teal-50 text-teal-800 border-teal-200",
  },
];

export default async function Home() {
  const data = await getLessonsData();
  const todayDz = new Date(Date.now() + 3600000).toISOString().slice(0, 10);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const announcements = sortAnnouncements((data.announcements || []).filter((a) => isPublicVisible(a, todayDz)), todayDz).map(({ viewedDevices, ...a }) => a);
  const level1Lessons = (data.lessons || []).filter((l) => l.level === 1);
  const level2Lessons = (data.lessons || []).filter((l) => l.level === 2);
  const level1Views = level1Lessons.reduce((sum, l) => sum + (l.views || 0), 0);
  const level2Views = level2Lessons.reduce((sum, l) => sum + (l.views || 0), 0);
  const totalLessonViews = level1Views + level2Views;

  const gradesStats = getFeatureMetrics(data.siteAnalytics, "grades");
  const calcStats = getFeatureMetrics(data.siteAnalytics, "calculator");
  const rewardsStats = getFeatureMetrics(data.siteAnalytics, "rewards");
  const parentsStats = getFeatureMetrics(data.siteAnalytics, "parents");
  const honorStats = getFeatureMetrics(data.siteAnalytics, "honor");
  const messagesStats = getFeatureMetrics(data.siteAnalytics, "messages");

  // أحدث الدروس لاختصار «جديد الدروس»
  const shortcutLessons = [...(data.lessons || [])]
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
    .map((l) => ({ id: l.id, title: l.title, number: l.number, level: l.level, createdAt: l.createdAt || "" }));

  const totalLessons = (data.lessons || []).length;
  const totalVisits = data.siteAnalytics?.totalVisits || 0;
  const uniqueDevices =
    data.siteAnalytics?.uniqueDevicesCount ||
    Object.keys(data.siteAnalytics?.knownDevices || {}).length;
  const todayVisits = data.siteAnalytics?.todayVisits || 0;

  return (
    <div className="pt-3 pb-12 fade-up space-y-4 max-w-5xl mx-auto px-1 sm:px-2" dir="rtl">
      {/* 1. رأس الصفحة الرسمي الأنيق */}
      <div className="text-center pt-2">
        <div className="relative inline-block mx-auto">
          <img
            src="/icons/icon-192.png"
            alt="شعار مادة الرياضيات - الأستاذ محمد عدايكة"
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl shadow-xl shadow-emerald-900/20 object-cover border-2 border-emerald-500/30 mx-auto transition-transform hover:scale-105"
          />
        </div>
        <h1 className="mt-2.5 text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
          منصة الأستاذ محمد عدايكة للرياضيات
        </h1>
        <p className="mt-0.5 text-xs sm:text-sm font-bold text-emerald-700">
          الأستاذ محمد عدايكة — متوسطة المجاهد باهي علي
        </p>
      </div>

      {/* 3. شريط الإعلانات والتنبيهات المباشرة (إن وُجدت) */}
      <ReplyNotifier />
      {announcements.length > 0 && <HomeAnnouncements announcements={announcements} />}

      <HomeLessonShortcuts lessons={shortcutLessons} />

      {/* 4. [في القمة والصدارة]: الدروس المصورة للسنة الأولى والثانية متوسط */}
      <div className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-600" />
            <span>اختر سنتك الدراسية لعرض الدروس والواجبات:</span>
          </span>
          <span className="text-[11px] font-black text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 shadow-2xs">
            1 متوسط • 2 متوسط
          </span>
        </div>

        {/* بطاقتا 1م و 2م بتصميم بارز وواضح جداً */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {years.map((y) => {
            const count = y.level === 1 ? level1Lessons.length : level2Lessons.length;
            const views = y.level === 1 ? level1Views : level2Views;

            return (
              <Link
                key={y.level}
                href={`/year/${y.level}`}
                className={`flex items-center gap-3.5 bg-white rounded-2xl p-4 sm:p-5 shadow-xs border-2 ${y.border} active:scale-[0.98] transition group relative overflow-hidden`}
              >
                <div
                  className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${y.gradient} text-white flex items-center justify-center text-xl font-black shadow-md ${y.shadow} shrink-0 group-hover:scale-105 transition-transform`}
                >
                  {y.tag}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-black text-slate-900 group-hover:text-emerald-800 transition">
                      {y.title}
                    </span>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${y.badgeBg}`}>
                      {y.tag}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1 font-medium line-clamp-1">
                    {y.subtitle}
                  </div>
                  <div className="flex items-center flex-wrap gap-2 mt-2">
                    <span className="text-[11px] bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-md font-bold">
                      {count} مورداً تعليمياً
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-md font-black border border-purple-200/70 shadow-2xs">
                      <Eye className="w-3.5 h-3.5 text-purple-600" />
                      <span>+{views} مشاهدة</span>
                    </span>
                  </div>
                </div>
                <div className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:text-emerald-700 group-hover:bg-emerald-50 transition shrink-0 border border-slate-100">
                  <ChevronLeft className="w-5 h-5" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* مجموعات الخدمات */}
      <div className="space-y-2 pt-2">
        <span className="px-1 text-xs font-black text-slate-700">المراجعة والنقاط</span>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/grades" className="flex items-center gap-3 bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs hover:border-emerald-300 active:scale-[0.98] transition group">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0 text-lg">🎓</div>
            <div className="flex-1 min-w-0">
              <span className="font-black text-xs text-slate-900">كشف نقاط التلميذ</span>
              <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">استعلام بتاريخ الميلاد</p>
            </div>
            <ChevronLeft className="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition shrink-0" />
          </Link>
          <Link href="/review" className="flex items-center gap-3 bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs hover:border-emerald-300 active:scale-[0.98] transition group">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0 text-lg">📝</div>
            <div className="flex-1 min-w-0">
              <span className="font-black text-xs text-slate-900">ماذا تراجع للاختبار؟</span>
              <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">الدروس التي حدّدها الأستاذ</p>
            </div>
            <ChevronLeft className="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition shrink-0" />
          </Link>
          <Link href="/calculator" className="flex items-center gap-3 bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs hover:border-emerald-300 active:scale-[0.98] transition group">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0 text-lg">🧮</div>
            <div className="flex-1 min-w-0">
              <span className="font-black text-xs text-slate-900">محاكي المعدل</span>
              <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">احسب معدّلك في الرياضيات</p>
            </div>
            <ChevronLeft className="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition shrink-0" />
          </Link>
        </div>
      </div>
      <div className="space-y-2 pt-2">
        <span className="px-1 text-xs font-black text-slate-700">الأولياء والتميّز</span>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/guide" className="flex items-center gap-3 bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs hover:border-emerald-300 active:scale-[0.98] transition group">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0 text-lg">📘</div>
            <div className="flex-1 min-w-0">
              <span className="font-black text-xs text-slate-900">دليل الولي</span>
              <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">الميثاق، الكراريس والإعلانات</p>
            </div>
            <ChevronLeft className="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition shrink-0" />
          </Link>
          <Link href="/contact" className="flex items-center gap-3 bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs hover:border-emerald-300 active:scale-[0.98] transition group">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0 text-lg">💬</div>
            <div className="flex-1 min-w-0">
              <span className="font-black text-xs text-slate-900">التواصل</span>
              <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">استقبال الأولياء وصندوق الصراحة</p>
            </div>
            <ChevronLeft className="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition shrink-0" />
          </Link>
          <Link href="/excellence" className="flex items-center gap-3 bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs hover:border-emerald-300 active:scale-[0.98] transition group">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0 text-lg">🏆</div>
            <div className="flex-1 min-w-0">
              <span className="font-black text-xs text-slate-900">التميّز</span>
              <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">لوحة الشرف والجوائز</p>
            </div>
            <ChevronLeft className="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition shrink-0" />
          </Link>
        </div>
      </div>
      <div className="space-y-2 pt-2">
        <span className="px-1 text-xs font-black text-slate-700">الشبكة</span>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/platforms" className="flex items-center gap-3 bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs hover:border-emerald-300 active:scale-[0.98] transition group">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0 text-lg">🌐</div>
            <div className="flex-1 min-w-0">
              <span className="font-black text-xs text-slate-900">شبكة تعلّم</span>
              <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">تعلّم بلس • LearnQuiz • معدّل+ • Learn PDF</p>
            </div>
            <ChevronLeft className="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition shrink-0" />
          </Link>
        </div>
      </div>
    </div>
  );
}
