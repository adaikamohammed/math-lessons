import Link from "next/link";
import { ExternalLink } from "lucide-react";
import GradesPortalPanel from "@/components/admin/GradesPortalPanel";
import PublicStatsPanel from "@/components/admin/PublicStatsPanel";
import GradesViewsPanel from "@/components/admin/GradesViewsPanel";

/** بطاقات أدوات الأستاذ (الدفتر، التدرج، الرزنامة، الكشوف...) — روابط ثابتة بلا حالة */
export function AdminToolCards() {
  return (
    <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
      <Link
        href="/admin/diary/weekly"
        className="p-3 rounded-2xl bg-gradient-to-r from-sky-50 to-cyan-50 border-2 border-sky-300 hover:border-sky-400 text-sky-950 flex items-center justify-between gap-2 transition group shadow-2xs active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-sky-700 text-white flex items-center justify-center text-sm font-black shrink-0 shadow-xs">
            📒
          </span>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-900 group-hover:text-sky-700 transition truncate flex items-center gap-1.5">
              <span>الدفتر الأسبوعي واليومي</span>
              <span className="text-[9px] bg-sky-600 text-white font-black px-1.5 py-0.2 rounded-full">جديد</span>
            </div>
            <div className="text-[10px] text-slate-500 font-medium truncate">
              تدوين الأسبوع مرة واحدة • الدفتر اليومي ومسودته الآلية • طباعة PDF
            </div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-sky-600 shrink-0" />
      </Link>

      <Link
        href="/admin/diary/progression"
        className="p-3 rounded-2xl bg-gradient-to-r from-indigo-50 to-sky-50 border-2 border-indigo-200 hover:border-indigo-300 text-indigo-950 flex items-center justify-between gap-2 transition group shadow-2xs active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-indigo-700 text-white flex items-center justify-center text-sm font-black shrink-0 shadow-xs">
            🗺️
          </span>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-900 group-hover:text-indigo-700 transition truncate flex items-center gap-1.5">
              <span>التدرج السنوي</span>
              <span className="text-[9px] bg-indigo-600 text-white font-black px-1.5 py-0.2 rounded-full">جديد</span>
            </div>
            <div className="text-[10px] text-slate-500 font-medium truncate">
              المقاطع والموارد وأسابيعها • أين وصل كل فوج • طباعة للمفتش
            </div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-indigo-600 shrink-0" />
      </Link>

      <Link
        href="/admin/diary/monthly"
        className="p-3 rounded-2xl bg-gradient-to-r from-teal-50 to-white border-2 border-teal-200 hover:border-teal-300 text-teal-950 flex items-center justify-between gap-2 transition group shadow-2xs active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-teal-700 text-white flex items-center justify-center text-sm font-black shrink-0 shadow-xs">
            🗓️
          </span>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-900 group-hover:text-teal-700 transition truncate flex items-center gap-1.5">
              <span>المخطط الشهري</span>
              <span className="text-[9px] bg-teal-600 text-white font-black px-1.5 py-0.2 rounded-full">جديد</span>
            </div>
            <div className="text-[10px] text-slate-500 font-medium truncate">
              المبرمج لكل أسبوع والمنجز فعلاً • طباعة
            </div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-teal-600 shrink-0" />
      </Link>

      <Link
        href="/admin/diary/calendar"
        className="p-3 rounded-2xl bg-gradient-to-r from-emerald-50 to-white border-2 border-emerald-200 hover:border-emerald-300 text-emerald-950 flex items-center justify-between gap-2 transition group shadow-2xs active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-emerald-700 text-white flex items-center justify-center text-sm font-black shrink-0 shadow-xs">
            📆
          </span>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-900 group-hover:text-emerald-700 transition truncate flex items-center gap-1.5">
              <span>الرزنامة التنظيمية</span>
              <span className="text-[9px] bg-emerald-600 text-white font-black px-1.5 py-0.2 rounded-full">جديد</span>
            </div>
            <div className="text-[10px] text-slate-500 font-medium truncate">
              التكوين، العطل، الفروض، المرافقة في تقويم واحد • التعارضات • طباعة
            </div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-emerald-600 shrink-0" />
      </Link>

      <Link
        href="/admin/diary/timetable"
        className="p-3 rounded-2xl bg-gradient-to-r from-orange-50 to-white border-2 border-orange-200 hover:border-orange-300 text-orange-950 flex items-center justify-between gap-2 transition group shadow-2xs active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-orange-700 text-white flex items-center justify-center text-sm font-black shrink-0 shadow-xs">
            🕘
          </span>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-900 group-hover:text-orange-700 transition truncate flex items-center gap-1.5">
              <span>جدول التوقيت</span>
              <span className="text-[9px] bg-orange-600 text-white font-black px-1.5 py-0.2 rounded-full">جديد</span>
            </div>
            <div className="text-[10px] text-slate-500 font-medium truncate">
              الحصص المنتظرة • تنبيه بما لم يُدوَّن • ملء الأسبوع بنقرة
            </div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-orange-600 shrink-0" />
      </Link>

      <Link
        href="/admin/diary/remedial"
        className="p-3 rounded-2xl bg-gradient-to-r from-cyan-50 to-white border-2 border-cyan-200 hover:border-cyan-300 text-cyan-950 flex items-center justify-between gap-2 transition group shadow-2xs active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-cyan-700 text-white flex items-center justify-center text-sm font-black shrink-0 shadow-xs">
            🩹
          </span>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-900 group-hover:text-cyan-700 transition truncate flex items-center gap-1.5">
              <span>حضور حصص المعالجة</span>
              <span className="text-[9px] bg-cyan-600 text-white font-black px-1.5 py-0.2 rounded-full">جديد</span>
            </div>
            <div className="text-[10px] text-slate-500 font-medium truncate">
              من دُعي ومن حضر • حصيلة كل تلميذ • قائمة إمضاء للطباعة
            </div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-cyan-600 shrink-0" />
      </Link>

      <Link
        href="/admin/diary/textbook"
        className="p-3 rounded-2xl bg-gradient-to-r from-cyan-50 to-white border-2 border-cyan-200 hover:border-cyan-300 text-cyan-950 flex items-center justify-between gap-2 transition group shadow-2xs active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-cyan-700 text-white flex items-center justify-center text-sm font-black shrink-0 shadow-xs">
            📘
          </span>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-900 group-hover:text-cyan-700 transition truncate flex items-center gap-1.5">
              <span>دفتر النصوص</span>
              <span className="text-[9px] bg-cyan-600 text-white font-black px-1.5 py-0.2 rounded-full">جديد</span>
            </div>
            <div className="text-[10px] text-slate-500 font-medium truncate">
              آلي من الأسبوعي • الدروس، الوظائف، الاستجوابات، التطبيقات • طباعة لكل فوج
            </div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-cyan-600 shrink-0" />
      </Link>

      <Link
        href="/admin/diary/readiness"
        className="p-3 rounded-2xl bg-gradient-to-r from-lime-50 to-white border-2 border-lime-200 hover:border-lime-300 text-lime-950 flex items-center justify-between gap-2 transition group shadow-2xs active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-lime-700 text-white flex items-center justify-center text-sm font-black shrink-0 shadow-xs">
            ✅
          </span>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-900 group-hover:text-lime-700 transition truncate flex items-center gap-1.5">
              <span>جاهزية الملف</span>
              <span className="text-[9px] bg-lime-600 text-white font-black px-1.5 py-0.2 rounded-full">جديد</span>
            </div>
            <div className="text-[10px] text-slate-500 font-medium truncate">
              كل ما يفحصه المفتش وحالة كل وثيقة • قائمة للطباعة
            </div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-lime-600 shrink-0" />
      </Link>

      <Link
        href="/admin/diary/internship"
        className="p-3 rounded-2xl bg-gradient-to-r from-amber-50 to-white border-2 border-amber-200 hover:border-amber-300 text-amber-950 flex items-center justify-between gap-2 transition group shadow-2xs active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-amber-700 text-white flex items-center justify-center text-sm font-black shrink-0 shadow-xs">
            🎓
          </span>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-900 group-hover:text-amber-700 transition truncate flex items-center gap-1.5">
              <span>دفتر التربص</span>
              <span className="text-[9px] bg-amber-600 text-white font-black px-1.5 py-0.2 rounded-full">جديد</span>
            </div>
            <div className="text-[10px] text-slate-500 font-medium truncate">
              بطاقة المرافقة (15 حصة) • الرزنامة • التقويم • الندوات
            </div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-amber-600 shrink-0" />
      </Link>

      <Link
        href="/admin/review"
        className="p-3 rounded-2xl bg-gradient-to-r from-rose-50 to-pink-50 border border-rose-200 hover:border-rose-300 text-rose-950 flex items-center justify-between gap-2 transition group shadow-2xs active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-rose-600 text-white flex items-center justify-center text-sm font-black shrink-0 shadow-xs">
            📝
          </span>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-900 group-hover:text-rose-700 transition truncate">
              ماذا تراجع للاختبار
            </div>
            <div className="text-[10px] text-slate-500 font-medium truncate">
              اختر دروساً وملفات وأرسل رسالة للتلاميذ
            </div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-rose-600 shrink-0" />
      </Link>

      <Link
        href="/admin/rewards"
        className="p-3 rounded-2xl bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 border-2 border-amber-300 hover:border-amber-400 text-amber-950 flex items-center justify-between gap-2 transition group shadow-2xs active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center text-sm font-black shrink-0 shadow-xs">
            🎁
          </span>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-900 group-hover:text-amber-800 transition truncate flex items-center gap-1.5">
              <span>كشوف وتأكيدات الهدايا</span>
              <span className="text-[9px] bg-amber-600 text-white font-black px-1.5 py-0.2 rounded-full">
                تحدي 4 فئات
              </span>
            </div>
            <div className="text-[10px] text-slate-500 font-medium truncate">
              معاينة كشوف النقاط المرفوعة من الأولياء واعتماد الفائزين
            </div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-amber-600 shrink-0" />
      </Link>

      <Link
        href="/admin/students"
        className="p-3 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 hover:border-emerald-300 text-emerald-950 flex items-center justify-between gap-2 transition group shadow-2xs active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center text-sm font-black shrink-0 shadow-xs">
            👥
          </span>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-900 group-hover:text-emerald-700 transition truncate">
              إدارة الأفواج والتلاميذ
            </div>
            <div className="text-[10px] text-slate-500 font-medium truncate">
              قوائم 1م1، 1م2، 1م3، 2م3 • تعديل وتصدير Excel
            </div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-emerald-600 shrink-0" />
      </Link>

      <Link
        href="/admin/grades/follow-up"
        className="p-3 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 hover:border-amber-300 text-amber-950 flex items-center justify-between gap-2 transition group shadow-2xs active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center text-sm font-black shrink-0 shadow-xs">
            📋
          </span>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-900 group-hover:text-amber-700 transition truncate">
              متابعة الرصد (غ) واقتراح التقويم
            </div>
            <div className="text-[10px] text-slate-500 font-medium truncate">
              قوائم الغائبين للواتساب • إحصاءات الفرض والاختبار • التقويم المعتمد
            </div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-amber-600 shrink-0" />
      </Link>

      <Link
        href="/admin/grades?tab=stats"
        className="p-3 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 hover:border-emerald-300 text-emerald-950 flex items-center justify-between gap-2 transition group shadow-2xs active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center text-sm font-black shrink-0 shadow-xs">
            📊
          </span>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-900 group-hover:text-emerald-700 transition truncate flex items-center gap-1.5">
              <span>مركز الإحصائيات والتحليل البياني</span>
              <span className="text-[9px] bg-amber-500 text-white font-black px-1.5 py-0.2 rounded-full">جديد</span>
            </div>
            <div className="text-[10px] text-slate-500 font-medium truncate">
              تحليل الفروض والاختبارات، نسب النجاح والشرائح، ومقارنة الأفواج
            </div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-emerald-600 shrink-0" />
      </Link>

      <Link
        href="/admin/grades"
        className="p-3 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 hover:border-blue-300 text-blue-950 flex items-center justify-between gap-2 transition group shadow-2xs active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center text-sm font-black shrink-0 shadow-xs">
            ⚡
          </span>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-900 group-hover:text-blue-700 transition truncate">
              رصد النقاط السريع (Excel)
            </div>
            <div className="text-[10px] text-slate-500 font-medium truncate">
              إدخال مباشر بدون أسهم مع تنقل كامل بالكيبورد
            </div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-blue-600 shrink-0" />
      </Link>

      <Link
        href="/grades"
        className="p-3 rounded-2xl bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 hover:border-purple-300 text-purple-950 flex items-center justify-between gap-2 transition group shadow-2xs active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center text-sm font-black shrink-0 shadow-xs">
            🛡️
          </span>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-900 group-hover:text-purple-700 transition truncate">
              فضاء استعلام الأولياء
            </div>
            <div className="text-[10px] text-slate-500 font-medium truncate">
              معاينة كشف التلميذ برقم وتاريخ الميلاد
            </div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-purple-600 shrink-0" />
      </Link>

      <GradesPortalPanel />
      <PublicStatsPanel />
      <GradesViewsPanel />
    </div>
  );
}
