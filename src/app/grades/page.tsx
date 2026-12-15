"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { PARENT_VERDICT_META, type ParentComparison } from "@/lib/gradeComparison";
import Link from "next/link";
import {
  ArrowRight,
  Search,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Clock,
  Printer,
  Sparkles,
  Trophy,
  BookOpen,
  Award,
  TrendingUp,
  User,
  ShieldCheck,
  ChevronDown,
  FileSpreadsheet,
  Calculator,
  RotateCcw,
  Target,
  HelpCircle,
  Info,
  X,
  HeartHandshake,
  Share2,
  LayoutGrid,
  Table as TableIcon,
} from "lucide-react";
import FeatureViewBadge from "@/components/FeatureViewBadge";

const CLASSES = ["1م1", "1م2", "1م3", "2م3"];

export const COLUMN_MAX_LIMITS: Record<string, number> = {
  behaviorScore: 4,
  quiz1Score: 4,
  homework1Score: 2,
  quiz2Score: 4,
  homework2Score: 2,
  notebook1Score: 2,
  notebook2Score: 2,
  bonusScore: 5,
  continuousScore: 20,
  test1Score: 20,
  examScore: 20,
};

type LookupResult = {
  student: {
    id: string;
    studentName: string;
    className: string;
    groupName?: string;
    gender?: string;
  };
  trimester: number;
  grade: {
    behaviorScore?: number | string;
    quiz1Score?: number | string;
    homework1Score?: number | string;
    quiz2Score?: number | string;
    homework2Score?: number | string;
    notebook1Score?: number | string;
    notebook2Score?: number | string;
    bonusScore?: number | string;
    continuousScore?: number | string;
    continuousRaised?: boolean; // تقويم مرفوع: continuousScore هو المعتمد
    continuousReal?: number | null; // التقويم الحقيقي (مجموع الخانات) عند الرفع
    test1Score?: number | string;
    continuousMonitoring?: number | string;
    examScore?: number | string;
    termAverage?: number | string;
    rank?: number;
    totalStudents?: number;
    appreciation?: string;
    updatedAt?: string;
  } | null;
  comparison?: ParentComparison | null;
  stats?: {
    totalStudents: number;
    highestAvg: number | null;
    lowestAvg: number | null;
    classAvg: number | null;
  };
  schoolInfo: {
    schoolName: string;
    teacherName: string;
    subjectName: string;
  };
};

export default function GradesLookupPage() {
  // حالة فضاء الاستعلام: يغلقه الأستاذ مع ملاحظة (null = قيد التحميل)
  const [portal, setPortal] = useState<{ open: boolean; message: string; isAdmin: boolean; statsOpen: boolean } | null>(null);
  useEffect(() => {
    fetch("/api/grades/portal", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setPortal({ open: d.open !== false, message: d.message || "", isAdmin: !!d.isAdmin, statsOpen: d.statsOpen === true }))
      .catch(() => setPortal({ open: true, message: "", isAdmin: false, statsOpen: false }));
  }, []);
  // الغلق يشمل الجميع، حتى الأستاذ المسجّل
  const portalClosed = portal !== null && !portal.open;

  const [selectedClass, setSelectedClass] = useState<string>("1م1");
  const [studentName, setStudentName] = useState<string>("");
  const [birthDate, setBirthDate] = useState<string>("");
  const [trimester, setTrimester] = useState<number>(1);
  const [classStudents, setClassStudents] = useState<string[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [isStudentListOpen, setIsStudentListOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LookupResult | null>(null);

  // حالة محاكي وتجربة النقاط التفاعلية للتلميذ والولي
  const [simScores, setSimScores] = useState<Record<string, string | number>>({});
  const [showExplanation, setShowExplanation] = useState(false);


  // مشاركة كشف النقاط عبر واتساب
  const handleShareWhatsApp = () => {
    if (!result || !calculatedSim) return;
    const name = result.student.studentName;
    const cls = result.student.className;
    const tri = result.trimester;
    const cont =
      calculatedSim.continuousScore === null
        ? "قيد الرصد"
        : calculatedSim.isRaised
          ? `${calculatedSim.continuousScore} / 20 (المعتمد) — الحقيقي ${calculatedSim.continuousReal ?? "—"} / 20`
          : `${calculatedSim.continuousScore} / 20`;
    const test = simScores.test1Score ? `${simScores.test1Score} / 20` : "قيد الرصد";
    const mon = calculatedSim.continuousMonitoring !== null ? `${calculatedSim.continuousMonitoring} / 20` : "قيد الرصد";
    const avg = calculatedSim.termAverage !== null ? `${calculatedSim.termAverage} / 20` : "معلق للاختبار";
    const notes = result.grade?.appreciation ? `\n💬 ملاحظة الأستاذ: ${result.grade.appreciation}` : "";

    const text = `السلام عليكم ورحمة الله 🌸\nنتائج مادة الرياضيات — متوسطة المجاهد باهي علي:\n👤 التلميذ(ة): ${name} (${cls})\n📅 الفصل الدراسي: ${tri}\n📝 مجموع التقويم: ${cont}\n📊 الفرض المحروس: ${test}\n📈 المراقبة المستمرة: ${mon}\n🏆 المعدل الفصلي: ${avg}${notes}\n\n🔗 رابط المنصة للاطلاع والمحاكاة التفاعلية:\nhttps://math-lessons-eta.vercel.app/grades`;

    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  };

  // عند تغيير القسم نصفّر الاختيار
  useEffect(() => {
    setStudentName("");
    setClassStudents([]);
    setIsStudentListOpen(false);
    setResult(null);
    setError(null);
  }, [selectedClass]);

  // اقتراحات الأسماء: لا نحمّل قائمة القسم كاملة (خصوصية التلاميذ)، بل نقترح بعد كتابة 3 أحرف
  useEffect(() => {
    const typed = studentName.trim();
    if (typed.length < 3) {
      setClassStudents([]);
      setLoadingStudents(false);
      return;
    }
    setLoadingStudents(true);
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(
        `/api/grades/lookup?className=${encodeURIComponent(selectedClass)}&q=${encodeURIComponent(typed)}`,
        { signal: controller.signal }
      )
        .then((res) => res.json())
        .then((data) => {
          setClassStudents(data.students && Array.isArray(data.students) ? data.students : []);
        })
        .catch(() => {})
        .finally(() => setLoadingStudents(false));
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [studentName, selectedClass]);

  // تطبيع الحروف العربية للبحث المرن (أ/إ/آ -> ا، ة -> ه، ى -> ي)
  const normalizeArabicSearch = (text: string) => {
    return text
      .trim()
      .replace(/[\u064B-\u0652\u0640]/g, "")
      .replace(/[إأآا]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/\s+/g, " ")
      .toLowerCase();
  };

  const filteredStudents = useMemo(() => {
    if (!studentName.trim()) return classStudents;
    const query = normalizeArabicSearch(studentName);
    const words = query.split(" ").filter(Boolean);
    return classStudents.filter((name) => {
      const n = normalizeArabicSearch(name);
      return words.every((w) => n.includes(w));
    });
  }, [classStudents, studentName]);

  // تعبئة بيانات المحاكي فور تحميل نتائج التلميذ
  useEffect(() => {
    if (result && result.grade) {
      setSimScores({
        behaviorScore: result.grade.behaviorScore ?? "",
        quiz1Score: result.grade.quiz1Score ?? "",
        homework1Score: result.grade.homework1Score ?? "",
        quiz2Score: result.grade.quiz2Score ?? "",
        homework2Score: result.grade.homework2Score ?? "",
        notebook1Score: result.grade.notebook1Score ?? "",
        notebook2Score: result.grade.notebook2Score ?? "",
        bonusScore: result.grade.bonusScore ?? "",
        test1Score: result.grade.test1Score ?? "",
        examScore: result.grade.examScore ?? "",
      });
    }
  }, [result]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (!selectedClass) {
      setError("يرجى اختيار القسم (الفوج)");
      return;
    }
    if (!studentName.trim()) {
      setError("يرجى اختيار أو كتابة اسم ولقب التلميذ");
      return;
    }
    if (!birthDate.trim()) {
      setError("يرجى إدخال تاريخ ميلاد التلميذ للتحقق من الهوية وحماية الخصوصية");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/grades/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          className: selectedClass,
          studentName: studentName.trim(),
          birthDate: birthDate.trim(),
          trimester,
          // معرّف الجهاز المحلي لعدّاد الاطلاع (بلا أسماء): لا يُعاد عدّ نفس الجهاز
          deviceId: typeof window !== "undefined" ? localStorage.getItem("dz_math_device_id") : null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "تعذر العثور على بيانات التلميذ");
      }

      setResult(data);
    } catch (err: any) {
      setError(err.message || "حدث خطأ أثناء الاستعلام");
    } finally {
      setLoading(false);
    }
  };

  // استرجاع العلامات الأصلية للأستاذ
  const handleResetToOfficial = () => {
    if (!result?.grade) return;
    setSimScores({
      behaviorScore: result.grade.behaviorScore ?? "",
      quiz1Score: result.grade.quiz1Score ?? "",
      homework1Score: result.grade.homework1Score ?? "",
      quiz2Score: result.grade.quiz2Score ?? "",
      homework2Score: result.grade.homework2Score ?? "",
      notebook1Score: result.grade.notebook1Score ?? "",
      notebook2Score: result.grade.notebook2Score ?? "",
      bonusScore: result.grade.bonusScore ?? "",
      test1Score: result.grade.test1Score ?? "",
      examScore: result.grade.examScore ?? "",
    });
  };

  // تعديل قيمة في المحاكي من قبل التلميذ أو الولي مع التحقق الصارم من الحد الأقصى لكل خانة
  const handleSimChange = (colKey: string, val: string) => {
    const clean = val.replace(/[,،]/g, ".").trim();
    if (clean === "" || clean === "غ" || clean === "غياب" || clean === "—" || clean === "-") {
      setSimScores((prev) => ({
        ...prev,
        [colKey]: clean,
      }));
      return;
    }

    const maxLimit = COLUMN_MAX_LIMITS[colKey] ?? 20;
    const num = parseFloat(clean);
    if (!isNaN(num)) {
      if (num > maxLimit) {
        setSimScores((prev) => ({
          ...prev,
          [colKey]: String(maxLimit),
        }));
        return;
      }
      if (num < 0) {
        setSimScores((prev) => ({
          ...prev,
          [colKey]: "0",
        }));
        return;
      }
    }

    setSimScores((prev) => ({
      ...prev,
      [colKey]: clean,
    }));
  };

  // الحسابات اللحظية للمحاكي
  const calculatedSim = useMemo(() => {
    if (!result?.grade) return null;

    const parseNum = (v: any): number | null => {
      if (v === "" || v === undefined || v === null || v === "—" || v === "ليس الآن" || v === "-") return null;
      if (v === "غ" || v === "غياب") return null;
      const str = String(v).replace(/[,،]/g, ".").trim();
      if (str === "" || str === ".") return null;
      const n = parseFloat(str);
      return isNaN(n) ? null : n;
    };

    const clampVal = (v: any, max: number): number | null => {
      const n = parseNum(v);
      if (n === null) return null;
      return Math.min(max, Math.max(0, n));
    };

    const b = clampVal(simScores.behaviorScore, 4);
    const q1 = clampVal(simScores.quiz1Score, 4);
    const hw1 = clampVal(simScores.homework1Score, 2);
    const q2 = clampVal(simScores.quiz2Score, 4);
    const hw2 = clampVal(simScores.homework2Score, 2);
    const nb1 = clampVal(simScores.notebook1Score, 2);
    const nb2 = clampVal(simScores.notebook2Score, 2);
    const bonus = clampVal(simScores.bonusScore, 5) || 0;

    const evalItems = [b, q1, hw1, q2, hw2, nb1, nb2];
    const hasAnyEval = evalItems.some((x) => x !== null) || bonus > 0;

    // التقويم المعتمد من الأستاذ (بلا خانات تفصيلية)
    const raisedContinuous = result.grade.continuousRaised ? parseNum(result.grade.continuousScore) : null;

    // التقويم الحقيقي = مجموع الخانات (يتغير في المحاكي)، والمعتمد (إن رُفع) هو المحتسب في المعدل
    let continuousReal: number | null = null;
    if (hasAnyEval) {
      const s = (b || 0) + (q1 || 0) + (hw1 || 0) + (q2 || 0) + (hw2 || 0) + (nb1 || 0) + (nb2 || 0) + bonus;
      continuousReal = Number(Math.min(20, Math.max(0, s)).toFixed(2));
    } else if (raisedContinuous !== null) {
      continuousReal = parseNum(result.grade.continuousReal);
    }

    let continuousScore: number | null = null;
    if (raisedContinuous !== null) {
      continuousScore = Math.min(20, Math.max(0, raisedContinuous));
    } else if (hasAnyEval) {
      const sum = (b || 0) + (q1 || 0) + (hw1 || 0) + (q2 || 0) + (hw2 || 0) + (nb1 || 0) + (nb2 || 0) + bonus;
      continuousScore = Number(Math.min(20, Math.max(0, sum)).toFixed(2));
    }

    const isTestAbsent = simScores.test1Score === "غ" || simScores.test1Score === "غياب";
    const isExamAbsent = simScores.examScore === "غ" || simScores.examScore === "غياب";

    const test1 = clampVal(simScores.test1Score, 20);
    const exam = clampVal(simScores.examScore, 20);

    let continuousMonitoring: number | null = null;
    if (isTestAbsent) {
      continuousMonitoring = null;
    } else if (continuousScore !== null && test1 !== null) {
      continuousMonitoring = Number(((continuousScore + test1) / 2).toFixed(2));
    } else if (continuousScore !== null) {
      continuousMonitoring = continuousScore;
    } else if (test1 !== null) {
      continuousMonitoring = test1;
    }

    let termAverage: number | null = null;
    let isPendingExam = true;
    if (isExamAbsent || isTestAbsent) {
      termAverage = null;
      isPendingExam = true;
    } else if (continuousMonitoring !== null && exam !== null) {
      termAverage = Number(((continuousMonitoring + exam * 2) / 3).toFixed(2));
      isPendingExam = false;
    } else if (continuousMonitoring !== null) {
      termAverage = continuousMonitoring;
      isPendingExam = true;
    }

    // التحقق هل يحتوي الكشف على أي غياب "غ" لتوجيه الولي برسالة الطمأنة
    const hasAnyAbsent = Object.values(simScores).some(
      (v) => v === "غ" || v === "غياب"
    );

    // حساب العلامة المطلوبة في الاختبار لتحقيق هدف معدل معين
    // Avg = (Monitoring + Exam * 2) / 3  =>  Exam = (Avg * 3 - Monitoring) / 2
    const calcRequiredExam = (targetAvg: number): { score: number; possible: boolean; alreadyDone: boolean } => {
      if (continuousMonitoring === null) return { score: 0, possible: false, alreadyDone: false };
      const req = (targetAvg * 3 - continuousMonitoring) / 2;
      if (req <= 0) return { score: 0, possible: true, alreadyDone: true };
      if (req > 20) return { score: Number(req.toFixed(2)), possible: false, alreadyDone: false };
      return { score: Number(req.toFixed(2)), possible: true, alreadyDone: false };
    };

    // التحقق هل تم تعديل أي علامة مقارنة برصد الأستاذ
    const orig = result.grade;
    const isModified =
      String(simScores.behaviorScore ?? "") !== String(orig.behaviorScore ?? "") ||
      String(simScores.quiz1Score ?? "") !== String(orig.quiz1Score ?? "") ||
      String(simScores.homework1Score ?? "") !== String(orig.homework1Score ?? "") ||
      String(simScores.quiz2Score ?? "") !== String(orig.quiz2Score ?? "") ||
      String(simScores.homework2Score ?? "") !== String(orig.homework2Score ?? "") ||
      String(simScores.notebook1Score ?? "") !== String(orig.notebook1Score ?? "") ||
      String(simScores.notebook2Score ?? "") !== String(orig.notebook2Score ?? "") ||
      String(simScores.bonusScore ?? "") !== String(orig.bonusScore ?? "") ||
      String(simScores.test1Score ?? "") !== String(orig.test1Score ?? "") ||
      String(simScores.examScore ?? "") !== String(orig.examScore ?? "");

    // تحديد التقدير التلقائي بناءً على المعدل
    let appreciation = orig.appreciation || "";
    if (isModified && termAverage !== null) {
      if (!isPendingExam) {
        if (termAverage >= 18) appreciation = "ممتاز جداً 🌟 واصل التألق والريادة";
        else if (termAverage >= 15) appreciation = "جيد جداً 👏 نتائج ممتازة ومشرفة";
        else if (termAverage >= 12) appreciation = "مقبول إلى جيد 👍 خطوة طيبة ويمكنك بلوغ الأفضل";
        else if (termAverage >= 10) appreciation = "مقبول، يحتاج لمزيد من المراجعة والتركيز 📖";
        else appreciation = "دون المتوسط، يحتاج مرافقة واجتهاداً أكبر في الاختبارات القادمة ⚠️";
      } else {
        appreciation = "معدل مرحلي مشجع قبل أسبوع الاختبارات ⏳";
      }
    }

    return {
      continuousScore,
      continuousReal,
      isRaised: raisedContinuous !== null,
      test1,
      continuousMonitoring,
      exam,
      termAverage,
      isPendingExam,
      isModified,
      appreciation,
      hasAnyAbsent,
      target10: calcRequiredExam(10),
      target12: calcRequiredExam(12),
      target14: calcRequiredExam(14),
      target16: calcRequiredExam(16),
    };
  }, [simScores, result]);

  return (
    <div className="pb-16 pt-3 max-w-3xl mx-auto space-y-4 fade-up" dir="rtl">
      {/* رأس الصفحة الترحيبي */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-emerald-500/10 to-transparent rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            <img
              src="/icons/icon-192.png"
              alt="شعار مادة الرياضيات"
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl shadow-md shadow-emerald-900/15 object-cover border border-emerald-500/20 shrink-0"
            />
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>فضاء أولياء وتلاميذ الرياضيات • كشف نقاط تفاعلي وحساب فوري للمعدل</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900" style={{ fontFamily: "'Cairo', sans-serif" }}>
                كشف النقاط وبطاقة التقويم المستمر والمعدل
              </h1>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <p className="text-xs sm:text-sm text-slate-500 font-bold">
                  متوسطة المجاهد باهي علي — الأستاذ محمد عدايكة — الوادي
                </p>
                <FeatureViewBadge
                  featureKey="grades"
                  trackOnMount={true}
                  size="xs"
                  variant="emerald"
                />
              </div>
            </div>
          </div>

          <Link
            href="/"
            className="self-start sm:self-center px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-black flex items-center gap-2 transition"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للدروس</span>
          </Link>
        </div>
      </div>

      {/* رابط سريع لمحاكي معدل الرياضيات الرسمي بالمعامل */}
      <Link
        href="/calculator"
        className="flex items-center justify-between p-3.5 bg-gradient-to-r from-teal-50 via-emerald-50 to-cyan-50 rounded-2xl border border-teal-200 shadow-2xs hover:border-teal-400 transition group print:hidden"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center font-black shadow-xs shrink-0 group-hover:scale-105 transition-transform">
            <Calculator className="w-5 h-5 text-teal-100" />
          </div>
          <div>
            <div className="text-xs font-black text-teal-950 flex items-center gap-1.5">
              <span>محاكي معدل الفصل الأول لمادة الرياضيات 🧮</span>
              <span className="text-[10px] bg-teal-200/80 text-teal-900 px-1.5 py-0.2 rounded font-bold">
                حساب بالمعامل (1م: 2 | 2م: 3)
              </span>
            </div>
            <div className="text-[11px] text-teal-700/80 font-medium">
              جرّب علامة الاختبار المتوقعة واحسب معدل مادتك وحاسبة الهدف العكسي
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 text-xs font-black text-teal-800 shrink-0">
          <span>فتح المحاكي</span>
          <ArrowRight className="w-4 h-4 text-teal-600 group-hover:-translate-x-1 transition-transform" />
        </div>
      </Link>

      {/* مستوى الأفواج: أرقام مجمّعة بلا أسماء، تظهر حين ينشرها الأستاذ */}
      {portal?.statsOpen && (
        <Link
          href="/grades/stats"
          className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3 print:hidden group"
        >
          <div>
            <div className="text-xs font-black text-indigo-950">📊 مستوى الأفواج</div>
            <div className="text-[11px] text-indigo-700/80 font-medium">معدل كل فوج ونسب النجاح وتوزيع النتائج، دون أي اسم</div>
          </div>
          <ArrowRight className="w-4 h-4 text-indigo-600 shrink-0 group-hover:-translate-x-1 transition-transform" />
        </Link>
      )}

      {/* الفضاء مغلق: رسالة الأستاذ بدل نموذج البحث */}
      {portalClosed ? (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-amber-200 shadow-sm text-center space-y-3 print:hidden">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-2xl">🔒</div>
          <h2 className="text-lg font-black text-slate-900" style={{ fontFamily: "'Cairo', sans-serif" }}>
            فضاء الاستعلام عن النقاط مغلق مؤقتاً
          </h2>
          <p className="text-sm text-slate-700 font-bold leading-loose whitespace-pre-line">
            {portal?.message || "سيُعاد فتحه قريباً، شكراً لتفهمكم."}
          </p>
          <p className="text-[11px] text-slate-400 font-medium">— الأستاذ محمد عدايكة</p>
          {portal?.isAdmin && (
            <Link href="/admin" className="inline-block mt-1 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-black">
              أنت مسجّل كأستاذ: افتح الفضاء من لوحة الإدارة لرؤية النقاط
            </Link>
          )}
        </div>
      ) : (
      <>
      {/* نموذج البحث وتاريخ الميلاد */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm space-y-5 print:hidden">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-emerald-600" />
            <h2 className="text-sm font-black text-slate-900">الاطلاع على كشف النقاط</h2>
          </div>
          <span className="text-[11px] font-bold text-slate-400">🔒 محمي بتاريخ الميلاد</span>
        </div>

        <form onSubmit={handleLookup} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* اختيار القسم */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-700 block">1. القسم</label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="w-full h-12 px-3 text-sm font-black bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 outline-none"
              >
                {CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    فوج {cls}
                  </option>
                ))}
              </select>
            </div>

            {/* اسم التلميذ - يدعم البحث المباشر بالكتابة والاقتراحات الفورية والقائمة المنسدلة */}
            <div className="space-y-1.5 relative sm:col-span-2">
              <label className="text-xs font-black text-slate-700 block">2. الاسم واللقب</label>

              <div className="relative">
                <input
                  type="text"
                  list="class-students-datalist"
                  value={studentName}
                  onChange={(e) => {
                    setStudentName(e.target.value);
                    setIsStudentListOpen(true);
                  }}
                  onFocus={() => setIsStudentListOpen(true)}
                  placeholder="اكتب 3 أحرف من الاسم أو اللقب ثم اختر"
                  className="w-full h-12 pr-9 pl-16 text-sm font-black bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 focus:bg-white outline-none transition"
                  autoComplete="off"
                />

                {/* أيقونة البحث في اليمين */}
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3.5 pointer-events-none" />

                {/* أزرار الحذف وفتح القائمة في اليسار */}
                <div className="absolute left-2 top-2 flex items-center gap-1">
                  {studentName && (
                    <button
                      type="button"
                      onClick={() => {
                        setStudentName("");
                        setIsStudentListOpen(true);
                      }}
                      className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                      title="مسح الاسم"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsStudentListOpen((prev) => !prev)}
                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition cursor-pointer"
                    title="فتح / إغلاق قائمة تلاميذ القسم"
                  >
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isStudentListOpen ? "rotate-180" : ""}`} />
                  </button>
                </div>

                {/* datalist للمتصفحات والهواتف المحمولة */}
                <datalist id="class-students-datalist">
                  {classStudents.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>

                {/* القائمة المقترحة المنسدلة التفاعلية */}
                {isStudentListOpen && studentName.trim().length > 0 && studentName.trim().length < 3 && (
                  <div className="absolute top-full mt-1.5 right-0 left-0 bg-white border border-slate-200 rounded-2xl shadow-lg z-30 p-3 text-center text-xs font-bold text-slate-500">
                    اكتب {3 - studentName.trim().length} {3 - studentName.trim().length === 1 ? "حرفاً آخر" : "أحرف أخرى"}…
                  </div>
                )}
                {isStudentListOpen && studentName.trim().length >= 3 && loadingStudents && classStudents.length === 0 && (
                  <div className="absolute top-full mt-1.5 right-0 left-0 bg-white border border-slate-200 rounded-2xl shadow-lg z-30 p-3 text-center text-xs font-bold text-slate-500">
                    جاري البحث…
                  </div>
                )}
                {isStudentListOpen && classStudents.length > 0 && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setIsStudentListOpen(false)}
                    />
                    <div className="absolute top-full mt-1.5 right-0 left-0 max-h-56 overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-xl z-30 divide-y divide-slate-100 py-1 animate-in fade-in zoom-in-95 duration-150">
                      <div className="px-3 py-1.5 bg-slate-50 text-[10px] font-black text-slate-500 flex items-center justify-between">
                        <span>
                          {filteredStudents.length > 0
                            ? `النتائج المطابقة (${filteredStudents.length} تلميذ)`
                            : "لا يوجد تلميذ مطابق للاسم المكتوب"}
                        </span>
                        <span className="text-emerald-700">اضغط للاختيار</span>
                      </div>

                      {filteredStudents.length > 0 ? (
                        filteredStudents.map((name, idx) => {
                          const isSelected = studentName.trim() === name.trim();
                          return (
                            <button
                              key={name}
                              type="button"
                              onClick={() => {
                                setStudentName(name);
                                setIsStudentListOpen(false);
                              }}
                              className={`w-full text-right px-3.5 py-3 text-sm font-black flex items-center justify-between transition cursor-pointer ${
                                isSelected
                                  ? "bg-emerald-50 text-emerald-900"
                                  : "text-slate-800 hover:bg-slate-50"
                              }`}
                            >
                              <span className="flex items-center gap-2">
                                <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-500 text-[10px] flex items-center justify-center font-mono font-bold">
                                  {idx + 1}
                                </span>
                                <span style={{ fontFamily: "'Cairo', sans-serif" }}>{name}</span>
                              </span>
                              {isSelected && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                            </button>
                          );
                        })
                      ) : (
                        <div className="p-3 text-center text-xs text-slate-400 font-bold">
                          لم يتم العثور على اسم مطابق في هذا الفوج، يمكنك متابعة كتابة اسمك مباشرة
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* تاريخ الميلاد: يوم / شهر / سنة */}
            <div className="space-y-1.5 sm:col-span-3">
              <label className="text-xs font-black text-slate-700 block">3. تاريخ الميلاد (الرمز السري)</label>
              <BirthDateInput value={birthDate} onChange={setBirthDate} />
            </div>
          </div>

          {/* الفصل الدراسي */}
          <div className="flex items-center gap-2 pt-1 flex-wrap">
            <span className="text-xs font-black text-slate-700">الفصل الدراسي:</span>
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl">
              {([1, 2, 3] as const).map((tri) => (
                <button
                  type="button"
                  key={tri}
                  onClick={() => setTrimester(tri)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                    trimester === tri
                      ? "bg-emerald-700 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  الفصل {tri}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-black flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-black text-sm flex items-center justify-center gap-2 shadow-sm shadow-emerald-600/20 active:scale-[0.99] transition disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>جاري التحقق واستخراج الكشف...</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                <span>عرض كشف النقاط</span>
              </>
            )}
          </button>
        </form>

        <p className="flex items-center gap-1.5 text-[11px] text-slate-500 font-bold">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          لا تظهر النقاط إلا لمن يعرف الاسم وتاريخ الميلاد معاً، ولا يُحفظ شيء على جهازك.
        </p>
      </div>
      </>
      )}

      {/* ─── كشف النقاط الرسمي والمحاكي التفاعلي للتلميذ ─── */}
      {result && calculatedSim && (
        <div id="student-report-card" className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm space-y-5 fade-up">
          {/* ترويسة الكشف */}
          <div className="border-b border-slate-200/80 pb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold text-slate-400">الجمهورية الجزائرية الديمقراطية الشعبية</div>
              <div className="text-xs font-black text-slate-800 mt-0.5">
                {result.schoolInfo.schoolName} — {result.schoolInfo.teacherName}
              </div>
              <div className="text-sm font-black text-emerald-800 mt-1 flex items-center gap-2">
                <span>كشف نقاط {result.schoolInfo.subjectName}</span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                  الفصل {result.trimester}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 print:hidden flex-wrap">
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black flex items-center gap-1.5 active:scale-95 transition cursor-pointer shadow-xs"
                title="مشاركة كشف النقاط عبر واتساب"
              >
                <Share2 className="w-4 h-4" />
                <span>مشاركة واتساب 📱</span>
              </button>

              <button
                type="button"
                onClick={() => setShowExplanation(!showExplanation)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
                <span>طريقة الحساب</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-black flex items-center gap-1.5 active:scale-95 transition cursor-pointer"
              >
                <Printer className="w-4 h-4 text-slate-500" />
                <span>طباعة الكشف</span>
              </button>
            </div>
          </div>

          {/* معلومات التلميذ */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-100 text-xs font-bold">
            <div>
              <span className="text-slate-400 block text-[10px]">اسم التلميذ:</span>
              <span className="font-black text-slate-900 text-sm" style={{ fontFamily: "'Cairo', sans-serif" }}>
                {result.student.studentName}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">القسم والفوج:</span>
              <span className="font-black text-slate-900 font-mono">
                {result.student.className} {result.student.groupName ? `(${result.student.groupName})` : ""}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">المادة:</span>
              <span className="font-black text-emerald-700">الرياضيات</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">حالة الرصد:</span>
              <span className="font-black text-slate-800">
                {result.grade?.examScore !== undefined && result.grade?.examScore !== ""
                  ? "مكتمل (رُصد الاختبار) ✅"
                  : "قيد المتابعة والتقويم ⏳"}
              </span>
            </div>
          </div>

          {/* ─── بطاقة توجيه وملاحظة الأستاذ للولي ─── */}
          {result.grade?.appreciation && (
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-teal-50 via-emerald-50 to-white border-2 border-teal-300 shadow-2xs space-y-1.5 animate-in fade-in">
              <div className="flex items-center gap-2 text-teal-950 font-black text-xs sm:text-sm">
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                <span>💬 ملاحظة وتوجيه الأستاذ محمد عدايكة للتلميذ وولي أمره:</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-800 font-bold leading-relaxed pr-6" style={{ fontFamily: "'Cairo', sans-serif" }}>
                "{result.grade.appreciation}"
              </p>
            </div>
          )}

          {/* ─── مقارنة الفرض ↔ الاختبار (تظهر فقط إذا فعّلها الأستاذ) ─── */}
          {result.comparison && <ParentComparisonCard c={result.comparison} />}

          {/* ─── نقاط التلميذ: نفس مربعات دفتر الأستاذ ─── */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-emerald-700" />
                نقاط التلميذ
              </h3>
              {calculatedSim.isModified ? (
                <button
                  type="button"
                  onClick={handleResetToOfficial}
                  className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-black flex items-center gap-1.5 cursor-pointer active:scale-95 print:hidden"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  وضع التجربة — استرجاع نقاط الأستاذ
                </button>
              ) : (
                <span className="text-[11px] font-bold text-slate-400 print:hidden">غيّر أي خانة لتجربة المعدل</span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5">
              {PARENT_CELLS.map((c) => (
                <ScoreBox
                  key={c.key}
                  title={c.title}
                  max={c.max}
                  tone={c.key === "bonusScore" ? "bonus" : "cell"}
                  value={simScores[c.key] ?? ""}
                  onChange={(v) => handleSimChange(c.key, v)}
                />
              ))}
              <ScoreBox
                title="التقويم الحقيقي"
                max="/ 20"
                tone="real"
                value={(calculatedSim.isRaised ? calculatedSim.continuousReal : calculatedSim.continuousScore) ?? ""}
                note="مجموع الخانات"
              />
              <ScoreBox
                title="التقويم المعتمد"
                max="/ 20"
                tone="approved"
                value={calculatedSim.continuousScore ?? ""}
                note={calculatedSim.isRaised ? "المحتسب في المعدل" : "= التقويم الحقيقي"}
              />
              <ScoreBox
                title="الفرض"
                max="/ 20"
                tone="test"
                value={simScores.test1Score ?? ""}
                onChange={(v) => handleSimChange("test1Score", v)}
              />
              <ScoreBox
                title="الاختبار"
                max="/ 20"
                tone="exam"
                value={simScores.examScore ?? ""}
                onChange={(v) => handleSimChange("examScore", v)}
                note="معامل 2"
              />
            </div>
          </div>

          {/* ─── بطاقة المعدل الفصلي والتوجيه ─── */}
          <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-amber-500/5 border-2 border-emerald-400 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-sm font-black text-slate-900 block" style={{ fontFamily: "'Cairo', sans-serif" }}>
                  {!calculatedSim.isPendingExam ? "المعدل الفصلي" : "المعدل الفصلي (في انتظار الاختبار)"}
                </span>
                <span className="text-xs text-slate-500 font-bold block mt-0.5">
                  (المراقبة المستمرة + الاختبار × 2) ÷ 3
                </span>
              </div>

              <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                {calculatedSim.termAverage !== null ? (
                  <div className="text-3xl sm:text-4xl font-black text-emerald-800 font-mono">
                    {calculatedSim.termAverage}{" "}
                    <span className="text-xs sm:text-sm text-slate-400 font-normal">/ 20</span>
                  </div>
                ) : (simScores.examScore === "غ" || simScores.examScore === "غياب" || simScores.test1Score === "غ" || simScores.test1Score === "غياب") ? (
                  <div className="px-3.5 py-1.5 rounded-2xl bg-red-100 border border-red-300 text-red-700 font-sans font-black text-base">
                    غ (معلق للغياب)
                  </div>
                ) : null}
                <div className="px-3.5 py-2 rounded-2xl bg-white border border-teal-200 shadow-xs text-center font-bold">
                  <span className="text-[10px] text-slate-400 block">المراقبة المستمرة</span>
                  <span className="text-sm font-black text-teal-800 font-mono">
                    {calculatedSim.continuousMonitoring !== null ? `${calculatedSim.continuousMonitoring} / 20` : "—"}
                  </span>
                </div>
                {result.grade?.rank && (
                  <div className="px-3.5 py-2 rounded-2xl bg-white border border-emerald-200 shadow-xs text-center font-bold">
                    <span className="text-[10px] text-slate-400 block">الترتيب بالفوج</span>
                    <span className="text-xs font-black text-emerald-800 font-mono">
                      #{result.grade.rank} {result.grade.totalStudents ? `من ${result.grade.totalStudents}` : ""}
                    </span>
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* ─── حاسبة الهدف: كم تحتاج في الاختبار الفصلي لتحقيق هدفك؟ ─── */}
          {calculatedSim.continuousMonitoring !== null && (
            <div className="bg-slate-50 border border-slate-200 rounded-3xl p-4 sm:p-5 space-y-3 print:hidden">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-emerald-700" />
                <h4 className="text-xs sm:text-sm font-black text-slate-900">
                  🎯 حاسبة الهدف: كم تحتاج في الاختبار الفصلي لتحقيق معدلك المستهدف؟
                </h4>
              </div>
              <p className="text-[11px] text-slate-500 font-bold">
                بناءً على نقطة مراقبتك المستمرة الحالية ({calculatedSim.continuousMonitoring} / 20)، هذه هي العلامة التي يجب أن تسعى للحصول عليها في الاختبار:
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                {/* هدف معدل 10 */}
                <div
                  onClick={() => handleSimChange("examScore", String(calculatedSim.target10.score))}
                  className="p-3 bg-white rounded-2xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/30 transition cursor-pointer text-center space-y-1 shadow-2xs"
                  title="انقر لتجربة هذه النقطة في الاختبار فوراً"
                >
                  <span className="text-[11px] font-bold text-slate-500 block">لمعدل 10 / 20</span>
                  <div className="text-lg font-black font-mono text-emerald-700">
                    {calculatedSim.target10.alreadyDone
                      ? "ناجح مسبقاً! 🎉"
                      : calculatedSim.target10.possible
                      ? `${calculatedSim.target10.score} / 20`
                      : "تحتاج تعويضاً"}
                  </div>
                  <span className="text-[10px] text-slate-400 block font-bold">انقر لتجربتها 👆</span>
                </div>

                {/* هدف معدل 12 */}
                <div
                  onClick={() => handleSimChange("examScore", String(calculatedSim.target12.score))}
                  className="p-3 bg-white rounded-2xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/30 transition cursor-pointer text-center space-y-1 shadow-2xs"
                  title="انقر لتجربة هذه النقطة في الاختبار فوراً"
                >
                  <span className="text-[11px] font-bold text-slate-500 block">لمعدل 12 / 20</span>
                  <div className="text-lg font-black font-mono text-teal-700">
                    {calculatedSim.target12.alreadyDone
                      ? "متحقق بالفعل! 👏"
                      : calculatedSim.target12.possible
                      ? `${calculatedSim.target12.score} / 20`
                      : "غير متاح"}
                  </div>
                  <span className="text-[10px] text-slate-400 block font-bold">انقر لتجربتها 👆</span>
                </div>

                {/* هدف معدل 14 */}
                <div
                  onClick={() => handleSimChange("examScore", String(calculatedSim.target14.score))}
                  className="p-3 bg-white rounded-2xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/30 transition cursor-pointer text-center space-y-1 shadow-2xs"
                  title="انقر لتجربة هذه النقطة في الاختبار فوراً"
                >
                  <span className="text-[11px] font-bold text-slate-500 block">لمعدل 14 / 20</span>
                  <div className="text-lg font-black font-mono text-blue-700">
                    {calculatedSim.target14.possible
                      ? `${calculatedSim.target14.score} / 20`
                      : "تحتاج معدل أعلى"}
                  </div>
                  <span className="text-[10px] text-slate-400 block font-bold">انقر لتجربتها 👆</span>
                </div>

                {/* هدف معدل 16 */}
                <div
                  onClick={() => handleSimChange("examScore", String(calculatedSim.target16.score))}
                  className="p-3 bg-white rounded-2xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/30 transition cursor-pointer text-center space-y-1 shadow-2xs"
                  title="انقر لتجربة هذه النقطة في الاختبار فوراً"
                >
                  <span className="text-[11px] font-bold text-slate-500 block">لمعدل 16 / 20</span>
                  <div className="text-lg font-black font-mono text-indigo-700">
                    {calculatedSim.target16.possible
                      ? `${calculatedSim.target16.score} / 20`
                      : "تتطلب تفوقاً"}
                  </div>
                  <span className="text-[10px] text-slate-400 block font-bold">انقر لتجربتها 👆</span>
                </div>
              </div>
            </div>
          )}

          {/* ─── دليل وشرح طريقة الحساب بالتفصيل للأولياء والتلاميذ ─── */}
          {showExplanation && (
            <div className="p-4 sm:p-5 rounded-3xl bg-slate-100/90 border border-slate-200 space-y-3 text-xs font-bold text-slate-800 animate-in fade-in">
              <div className="flex items-center gap-2 text-emerald-800 font-black text-sm">
                <Info className="w-4 h-4 text-emerald-600" />
                <span>دليل وقوانين حساب مادة الرياضيات في مرحلة التعليم المتوسط:</span>
              </div>

              <div className="space-y-2 text-slate-600 leading-relaxed pr-2">
                <p>
                  1️⃣ <strong>التقويم المستمر (من 20):</strong> يشمل تقييم جهد التلميذ اليومي: المشاركة والانضباط (4 نقاط) + استجوابان كتابيان (4+4 نقاط) + وظيفتان منزليتان (2+2 نقطتان) + كراسان (2+2 نقطتان) + نقاط إضافية تشجيعية عند حل الواجبات.
                </p>
                <p>
                  2️⃣ <strong>المراقبة المستمرة (من 20):</strong> هي حاصل جمع علامة الفرض المحروس مع نقطة التقويم المستمر مقسومين على 2. المعادلة: <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200 font-bold text-slate-900">(الفرض + التقويم) ÷ 2</span>.
                </p>
                <p>
                  3️⃣ <strong>المعدل الفصلي لمادة الرياضيات (من 20):</strong> يُحسب وفق المنشور الوزاري بضرب علامة الاختبار في 2 وإضافتها للمراقبة المستمرة ثم القسمة على 3: <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200 font-bold text-slate-900">(المراقبة المستمرة + الاختبار × 2) ÷ 3</span>.
                </p>
                <p>
                  4️⃣ <strong>ما معنى «لم يُقوّم بعد»؟</strong> تعني أن التلميذ لم يتم تفويجه أو مراقبة ذلك العنصر بعد (مثلاً كراس 2)، وهي لا تُخصم إطلاقاً من حق التلميذ في المعدل.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}


/** بطاقة الولي: فرض ابنه مقابل اختباره، مع متوسط الفوج بلا أسماء */
function ParentComparisonCard({ c }: { c: ParentComparison }) {
  const meta = PARENT_VERDICT_META[c.verdict];
  const stateText = (v: number | null, st: string) =>
    v !== null ? v.toLocaleString("ar-DZ", { maximumFractionDigits: 2 }) : st === "absent" ? "غائب" : "لم تُرصد";
  const tone =
    c.verdict === "bigUp" || c.verdict === "up"
      ? "border-emerald-300 bg-emerald-50/70 text-emerald-800"
      : c.verdict === "stable"
        ? "border-sky-300 bg-sky-50/70 text-sky-800"
        : c.verdict === "incomplete"
          ? "border-slate-300 bg-slate-50 text-slate-700"
          : "border-amber-300 bg-amber-50/80 text-amber-900";
  const signed = (d: number) => (
    <bdi dir="ltr" className="font-mono">
      {`${d > 0 ? "+" : d < 0 ? "−" : ""}${Math.abs(d).toLocaleString("ar-DZ", { maximumFractionDigits: 2 })}`}
    </bdi>
  );
  const bar = (label: string, v: number | null, st: string, color: string, avg: number | null) => (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] font-black text-slate-700">
        <span>{label}</span>
        <span className={`text-sm text-slate-900 ${v !== null ? "font-mono" : ""}`}>
          {stateText(v, st)}
          {v !== null && <span className="text-[10px] text-slate-400"> / 20</span>}
        </span>
      </div>
      <div className="relative h-3.5 rounded-full bg-slate-200/80 overflow-hidden">
        {v !== null && <div className="h-full rounded-full" style={{ width: `${(v / 20) * 100}%`, background: color }} />}
        {avg !== null && (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-slate-900/70"
            style={{ right: `${(avg / 20) * 100}%` }}
            title={`متوسط الفوج: ${avg}`}
          />
        )}
      </div>
    </div>
  );

  return (
    <div className={`p-4 sm:p-5 rounded-2xl border-2 space-y-3 ${tone}`}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="text-xs sm:text-sm font-black text-slate-900">📊 مقارنة نقطة الفرض بنقطة الاختبار</div>
        <span className="px-2.5 py-1 rounded-full bg-white/80 border text-xs font-black">
          {meta.icon} {meta.label}
          {c.delta !== null && <span className="mr-1">({signed(c.delta)})</span>}
        </span>
      </div>

      <div className="space-y-2.5">
        {bar("الفرض", c.test, c.testState, "#3b82f6", c.classTestAvg)}
        {bar("الاختبار", c.exam, c.examState, "#6366f1", c.classExamAvg)}
      </div>

      <p className="text-xs font-bold leading-relaxed text-slate-800">{meta.advice}</p>

      {c.classTestAvg !== null && c.classExamAvg !== null && c.classDeltaAvg !== null ? (
        <div className="text-[11px] font-bold text-slate-600 bg-white/70 rounded-xl p-2.5 border border-white">
          للمقارنة: متوسط الفوج في الفرض <span className="font-mono text-slate-900">{c.classTestAvg}</span> وفي الاختبار{" "}
          <span className="font-mono text-slate-900">{c.classExamAvg}</span> (تغيّر الفوج{" "}
          <span className="text-slate-900">{signed(c.classDeltaAvg)}</span>). الخط الرفيع على الأشرطة يمثل متوسط الفوج.
        </div>
      ) : null}
    </div>
  );
}


/** خانات التقويم بنفس ترتيب دفتر الأستاذ */
const PARENT_CELLS: { key: string; title: string; max: string }[] = [
  { key: "behaviorScore", title: "مشاركة", max: "/ 4" },
  { key: "notebook1Score", title: "كراس 1", max: "/ 2" },
  { key: "notebook2Score", title: "كراس 2", max: "/ 2" },
  { key: "homework1Score", title: "وظيفة 1", max: "/ 2" },
  { key: "homework2Score", title: "وظيفة 2", max: "/ 2" },
  { key: "quiz1Score", title: "استجواب 1", max: "/ 4" },
  { key: "quiz2Score", title: "استجواب 2", max: "/ 4" },
  { key: "bonusScore", title: "إضافي", max: "(+)" },
];

const BOX_TONES = {
  cell: { box: "border-slate-200 bg-white", value: "text-slate-900", title: "text-slate-800" },
  bonus: { box: "border-purple-200 bg-purple-50/50", value: "text-purple-900", title: "text-purple-900" },
  real: { box: "border-red-300 bg-red-50", value: "text-red-700", title: "text-red-800" },
  approved: { box: "border-emerald-400 bg-emerald-50", value: "text-emerald-800", title: "text-emerald-900" },
  test: { box: "border-blue-200 bg-blue-50/50", value: "text-blue-950", title: "text-blue-900" },
  exam: { box: "border-indigo-200 bg-indigo-50/50", value: "text-indigo-950", title: "text-indigo-900" },
} as const;

/** مربع نقطة واحد: عنوان + القيمة (قابلة للتجربة إن وُجد onChange) */
function ScoreBox({
  title,
  max,
  value,
  onChange,
  tone = "cell",
  note,
}: {
  title: string;
  max: string;
  value: string | number;
  onChange?: (v: string) => void;
  tone?: keyof typeof BOX_TONES;
  note?: string;
}) {
  const t = BOX_TONES[tone];
  const v = value === null || value === undefined ? "" : String(value);
  const absent = v === "غ" || v === "غياب";
  const valueCls = `w-full h-12 text-center text-xl font-mono font-black rounded-xl border outline-none transition ${
    absent ? "bg-red-100 text-red-700 border-red-300 font-sans" : `bg-white/90 border-slate-200 ${t.value}`
  }`;
  return (
    <div className={`rounded-2xl border-2 p-3 space-y-2 ${t.box}`}>
      <div className="flex items-center justify-between gap-1">
        <span className={`text-xs font-black leading-tight ${t.title}`} style={{ fontFamily: "'Cairo', sans-serif" }}>
          {title}
        </span>
        <span className="text-[10px] font-mono font-bold bg-white/80 border border-slate-200 text-slate-500 px-1.5 rounded shrink-0">
          {max}
        </span>
      </div>
      {onChange ? (
        <input
          type="text"
          inputMode="decimal"
          value={v}
          onChange={(e) => onChange(e.target.value)}
          placeholder="—"
          aria-label={title}
          className={`${valueCls} focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20`}
        />
      ) : (
        <div className={`${valueCls} flex items-center justify-center`}>{v || "—"}</div>
      )}
      {note && <p className="text-[10px] font-bold text-center text-slate-500 leading-tight">{note}</p>}
    </div>
  );
}

/** تاريخ الميلاد في ثلاث خانات (يوم / شهر / سنة) مع الانتقال التلقائي؛ القيمة: "DD / MM / YYYY" */
function BirthDateInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [d, setD] = useState("");
  const [m, setM] = useState("");
  const [y, setY] = useState("");
  const mRef = useRef<HTMLInputElement | null>(null);
  const yRef = useRef<HTMLInputElement | null>(null);
  const dRef = useRef<HTMLInputElement | null>(null);

  // تفريغ الخانات إذا فرّغ الأب القيمة
  useEffect(() => {
    if (!value) {
      setD("");
      setM("");
      setY("");
    }
  }, [value]);

  const emit = (dd: string, mm: string, yy: string) => {
    if (!dd && !mm && !yy) return onChange("");
    const pad = (x: string) => (x.length === 1 ? `0${x}` : x);
    onChange(`${pad(dd)} / ${pad(mm)} / ${yy}`);
  };

  // لصق تاريخ كامل في أي خانة (30/09/2012 أو 2012-09-30 أو 30092012)
  const tryFull = (text: string): boolean => {
    const t = text.trim();
    let mt = t.match(/^(\d{1,2})\D+(\d{1,2})\D+(\d{4})$/);
    if (mt) return fill(mt[1], mt[2], mt[3]);
    mt = t.match(/^(\d{4})\D+(\d{1,2})\D+(\d{1,2})$/);
    if (mt) return fill(mt[3], mt[2], mt[1]);
    mt = t.match(/^(\d{2})(\d{2})(\d{4})$/);
    if (mt) return fill(mt[1], mt[2], mt[3]);
    return false;
  };
  const fill = (dd: string, mm: string, yy: string) => {
    setD(dd);
    setM(mm);
    setY(yy);
    emit(dd, mm, yy);
    yRef.current?.blur();
    return true;
  };

  const box =
    "h-12 text-center text-lg font-mono font-black bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition";
  const digits = (x: string) => x.replace(/\D/g, "");

  return (
    <div className="space-y-2">
      {/* اليوم ثم الشهر ثم السنة، من اليسار إلى اليمين كما تُكتب الأرقام */}
      <div dir="ltr" className="flex items-center gap-2 max-w-sm">
        <div className="flex-1">
          <input
            ref={dRef}
            inputMode="numeric"
            autoComplete="off"
            aria-label="يوم الميلاد"
            placeholder="يوم"
            value={d}
            onPaste={(e) => tryFull(e.clipboardData.getData("text")) && e.preventDefault()}
            onChange={(e) => {
              if (tryFull(e.target.value)) return;
              let v = digits(e.target.value).slice(0, 2);
              if (v.length === 1 && Number(v) > 3) v = `0${v}`;
              setD(v);
              emit(v, m, y);
              if (v.length === 2) mRef.current?.focus();
            }}
            className={`${box} w-full`}
          />
        </div>
        <span className="text-slate-300 font-black">/</span>
        <div className="flex-1">
          <input
            ref={mRef}
            inputMode="numeric"
            autoComplete="off"
            aria-label="شهر الميلاد"
            placeholder="شهر"
            value={m}
            onPaste={(e) => tryFull(e.clipboardData.getData("text")) && e.preventDefault()}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !m) dRef.current?.focus();
            }}
            onChange={(e) => {
              let v = digits(e.target.value).slice(0, 2);
              if (v.length === 1 && Number(v) > 1) v = `0${v}`;
              setM(v);
              emit(d, v, y);
              if (v.length === 2) yRef.current?.focus();
            }}
            className={`${box} w-full`}
          />
        </div>
        <span className="text-slate-300 font-black">/</span>
        <div className="flex-[1.4]">
          <input
            ref={yRef}
            inputMode="numeric"
            autoComplete="off"
            aria-label="سنة الميلاد"
            placeholder="سنة"
            value={y}
            onPaste={(e) => tryFull(e.clipboardData.getData("text")) && e.preventDefault()}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !y) mRef.current?.focus();
            }}
            onChange={(e) => {
              const v = digits(e.target.value).slice(0, 4);
              setY(v);
              emit(d, m, v);
            }}
            className={`${box} w-full`}
          />
        </div>
      </div>
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[11px] text-slate-400 font-bold">السنة:</span>
        {["2010", "2011", "2012", "2013", "2014"].map((yr) => (
          <button
            key={yr}
            type="button"
            onClick={() => {
              setY(yr);
              emit(d, m, yr);
            }}
            className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold border transition cursor-pointer active:scale-95 ${
              y === yr ? "bg-emerald-700 text-white border-emerald-700" : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-emerald-50"
            }`}
          >
            {yr}
          </button>
        ))}
      </div>
    </div>
  );
}
