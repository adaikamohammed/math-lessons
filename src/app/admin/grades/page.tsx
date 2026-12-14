"use client";

import { Fragment, useEffect, useState, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import ContinuousRaiseBox from "@/components/grades/ContinuousRaiseBox";
import { DEFAULT_LENIENT_FLOOR, realContinuous, raiseModeLabel } from "@/lib/gradeInsights";
import type { PrivacyKey } from "@/lib/screenPrivacy";
import { ScreenPrivacyButton, useScreenPrivacy, MaskDots, MASKED_INPUT_STYLE, HIDDEN_TEXT } from "@/components/grades/ScreenPrivacy";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Save,
  SlidersHorizontal,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Settings,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Calculator,
  RefreshCw,
  Clock,
  Sparkles,
  HelpCircle,
  Download,
  Users,
  LayoutGrid,
  Table as TableIcon,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  Check,
  BarChart3,
  Printer,
} from "lucide-react";
import * as XLSX from "xlsx";
import GradesStatsDashboard from "@/components/grades/GradesStatsDashboard";
import OfficialMinistryPdfModal from "@/components/grades/OfficialMinistryPdfModal";
import ExcelFillPanel from "@/components/grades/ExcelFillPanel";
import { suggestContinuous } from "@/lib/gradeInsights";

const CLASSES = ["1م1", "1م2", "1م3", "2م3"] as const;

export type ColumnMeta = {
  key: string;
  title: string;
  subTitle: string;
  category: "eval" | "test" | "exam" | "calc";
  bgHeader: string;
  textHeader: string;
  description: string;
};

export const DEFAULT_COLUMN_KEYS = [
  "behaviorScore",
  "quiz1Score",
  "homework1Score",
  "quiz2Score",
  "homework2Score",
  "notebook1Score",
  "notebook2Score",
  "bonusScore",
  "continuousScore",
  "test1Score",
  "continuousMonitoring",
  "examScore",
  "termAverage",
  "appreciation",
] as const;

export const COLUMN_DEFINITIONS: Record<string, ColumnMeta> = {
  behaviorScore: {
    key: "behaviorScore",
    title: "مشاركة",
    subTitle: "/ 4",
    category: "eval",
    bgHeader: "bg-emerald-50/50",
    textHeader: "text-emerald-700",
    description: "المشاركة والسلوك والانضباط داخل القسم (4 نقاط)",
  },
  quiz1Score: {
    key: "quiz1Score",
    title: "استجواب 1",
    subTitle: "/ 4",
    category: "eval",
    bgHeader: "bg-emerald-50/50",
    textHeader: "text-emerald-700",
    description: "الاستجواب الكتابي الأول (4 نقاط)",
  },
  homework1Score: {
    key: "homework1Score",
    title: "وظيفة 1",
    subTitle: "/ 2",
    category: "eval",
    bgHeader: "bg-emerald-50/50",
    textHeader: "text-emerald-700",
    description: "الوظيفة المنزلية الأولى (نقطتان)",
  },
  quiz2Score: {
    key: "quiz2Score",
    title: "استجواب 2",
    subTitle: "/ 4",
    category: "eval",
    bgHeader: "bg-emerald-50/50",
    textHeader: "text-emerald-700",
    description: "الاستجواب الكتابي الثاني (4 نقاط)",
  },
  homework2Score: {
    key: "homework2Score",
    title: "وظيفة 2",
    subTitle: "/ 2",
    category: "eval",
    bgHeader: "bg-emerald-50/50",
    textHeader: "text-emerald-700",
    description: "الوظيفة المنزلية الثانية (نقطتان)",
  },
  notebook1Score: {
    key: "notebook1Score",
    title: "كراس 1",
    subTitle: "/ 2",
    category: "eval",
    bgHeader: "bg-emerald-50/50",
    textHeader: "text-emerald-700",
    description: "مراقبة الكراس الأولى (نقطتان)",
  },
  notebook2Score: {
    key: "notebook2Score",
    title: "كراس 2",
    subTitle: "/ 2",
    category: "eval",
    bgHeader: "bg-emerald-50/50",
    textHeader: "text-emerald-700",
    description: "مراقبة الكراس الثانية (نقطتان)",
  },
  bonusScore: {
    key: "bonusScore",
    title: "إضافي",
    subTitle: "(+)",
    category: "eval",
    bgHeader: "bg-emerald-50/50",
    textHeader: "text-purple-700",
    description: "نقاط إضافية لحل الواجبات والمبادرات",
  },
  continuousScore: {
    key: "continuousScore",
    title: "التقويم",
    subTitle: "/ 20",
    category: "calc",
    bgHeader: "border-l border-emerald-300 bg-emerald-100/90 text-emerald-950 font-black",
    textHeader: "text-emerald-950 font-mono",
    description: "مجموع التقويم المستمر المحسوب آلياً (من 20)",
  },
  test1Score: {
    key: "test1Score",
    title: "الفرض",
    subTitle: "/ 20",
    category: "test",
    bgHeader: "bg-blue-50/40 text-blue-950 font-black",
    textHeader: "text-blue-700",
    description: "علامة الفرض الفصلي (من 20)",
  },
  continuousMonitoring: {
    key: "continuousMonitoring",
    title: "المراقبة",
    subTitle: "(ف+ت)/2",
    category: "calc",
    bgHeader: "bg-blue-100/90 text-blue-950 font-black",
    textHeader: "text-blue-800 font-mono",
    description: "المراقبة المستمرة = (الفرض + التقويم) / 2",
  },
  examScore: {
    key: "examScore",
    title: "الاختبار",
    subTitle: "/ 20",
    category: "exam",
    bgHeader: "bg-indigo-50/40 text-indigo-950 font-black",
    textHeader: "text-indigo-700",
    description: "علامة الاختبار الفصلي (من 20)",
  },
  termAverage: {
    key: "termAverage",
    title: "المعدل",
    subTitle: "الفصلي",
    category: "calc",
    bgHeader: "bg-gradient-to-b from-amber-100 to-amber-200 text-amber-950 font-black",
    textHeader: "text-amber-900 font-mono",
    description: "المعدل الفصلي = (المراقبة + الاختبار * 2) / 3",
  },
  appreciation: {
    key: "appreciation",
    title: "ملاحظة الأستاذ",
    subTitle: "توجيه للولي",
    category: "eval",
    bgHeader: "bg-teal-50/90 text-teal-950 font-black",
    textHeader: "text-teal-800",
    description: "ملاحظة وتوجيه الأستاذ الفردية لكل تلميذ وتظهر مباشرة للولي في كشف النقاط",
  },
};

export const EVAL_COLS = [
  "behaviorScore",
  "quiz1Score",
  "homework1Score",
  "quiz2Score",
  "homework2Score",
  "notebook1Score",
  "notebook2Score",
  "bonusScore",
  "test1Score",
  "examScore",
  "appreciation",
] as const;

export type EvalColKey = (typeof EVAL_COLS)[number];

export type StudentGradeRow = {
  studentId: string;
  studentName: string;
  className: string;
  groupName: string;
  gender?: string;

  // أعمدة التقويم المستمر المفصلة
  behaviorScore: string | number; // 4
  quiz1Score: string | number; // 4
  homework1Score: string | number; // 2
  quiz2Score: string | number; // 4
  homework2Score: string | number; // 2
  notebook1Score: string | number; // 2
  notebook2Score: string | number; // 2
  bonusScore: string | number; // نقاط إضافية
  continuousScore: string | number; // مجموع التقويم (20)
  continuousAdjusted?: number | string; // التقويم المعتمد بقرار الأستاذ (يتقدم على المحسوب)
  continuousBase?: number | string; // التقويم قبل الاعتماد
  continuousRaiseMode?: string; // نظام الرفع المستعمل

  // الفرض، المراقبة، الاختبار والمعدل
  test1Score: string | number; // الفرض (20)
  test2Score?: string | number;
  continuousMonitoring: string | number; // المراقبة المستمرة = (الفرض + التقويم) / 2
  examScore: string | number; // الاختبار (20)
  termAverage: string | number; // المعدل الفصلي
  appreciation: string;
  rank?: number;
};

// دالة لحساب التقويم والمراقبة والمعدل لأي سطر لحظياً
function normalizeArabic(text?: string): string {
  if (!text) return "";
  return text
    .trim()
    .replace(/[إأآا]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

// يحوّل صفوف /api/grades إلى صفوف الدفتر (التقويم المعتمد والمراقبة والمعدل محسوبة)
function mapGradeRows(list: any[], selectedClass: string): StudentGradeRow[] {
  return list.map((s: any) => {
          const calculated = calculateRowScores({
            behaviorScore: s.behaviorScore ?? "",
            quiz1Score: s.quiz1Score ?? "",
            homework1Score: s.homework1Score ?? "",
            quiz2Score: s.quiz2Score ?? "",
            homework2Score: s.homework2Score ?? "",
            notebook1Score: s.notebook1Score ?? "",
            notebook2Score: s.notebook2Score ?? "",
            bonusScore: s.bonusScore ?? "",
            continuousScore: s.continuousScore ?? "",
            continuousAdjusted: s.continuousAdjusted,
            test1Score: s.test1Score ?? "",
            examScore: s.examScore ?? "",
          });

          return {
            studentId: s.studentId || s.id,
            studentName: s.studentName,
            className: s.className || selectedClass,
            groupName: s.groupName || "فوج 1",
            gender: s.gender,
            behaviorScore: s.behaviorScore ?? "",
            quiz1Score: s.quiz1Score ?? "",
            homework1Score: s.homework1Score ?? "",
            quiz2Score: s.quiz2Score ?? "",
            homework2Score: s.homework2Score ?? "",
            notebook1Score: s.notebook1Score ?? "",
            notebook2Score: s.notebook2Score ?? "",
            bonusScore: s.bonusScore ?? "",
            continuousScore: calculated.continuousScore,
            continuousAdjusted: s.continuousAdjusted,
            continuousBase: s.continuousBase,
            continuousRaiseMode: s.continuousRaiseMode,
            test1Score: s.test1Score ?? "",
            continuousMonitoring: calculated.continuousMonitoring,
            examScore: s.examScore ?? "",
            termAverage: calculated.termAverage,
            appreciation: s.appreciation || "",
            rank: s.rank,
          };
        });
}

export function calculateRowScores(row: Partial<StudentGradeRow>): {
  continuousScore: string | number;
  continuousMonitoring: string | number;
  termAverage: string | number;
} {
  const parseVal = (v: any): number | null => {
    if (v === "" || v === undefined || v === null || v === "—" || v === "ليس الآن" || v === "-") return null;
    if (v === "غ" || v === "غياب") return null;
    const str = String(v).replace(/[,،]/g, ".").trim();
    if (str === "" || str === ".") return null;
    const n = parseFloat(str);
    return isNaN(n) ? null : n;
  };

  const clampVal = (v: any, max: number): number | null => {
    const n = parseVal(v);
    if (n === null) return null;
    return Math.min(max, Math.max(0, n));
  };

  const b = clampVal(row.behaviorScore, 4);
  const q1 = clampVal(row.quiz1Score, 4);
  const hw1 = clampVal(row.homework1Score, 2);
  const q2 = clampVal(row.quiz2Score, 4);
  const hw2 = clampVal(row.homework2Score, 2);
  const nb1 = clampVal(row.notebook1Score, 2);
  const nb2 = clampVal(row.notebook2Score, 2);
  const bonus = clampVal(row.bonusScore, 5) || 0;

  const evalItems = [b, q1, hw1, q2, hw2, nb1, nb2];
  const hasAnyEval = evalItems.some((x) => x !== null) || bonus > 0;

  let continuousScore: string | number = "";
  if (hasAnyEval) {
    const sum =
      (b || 0) +
      (q1 || 0) +
      (hw1 || 0) +
      (q2 || 0) +
      (hw2 || 0) +
      (nb1 || 0) +
      (nb2 || 0) +
      bonus;
    continuousScore = Number(Math.min(20, Math.max(0, sum)).toFixed(2));
  } else if (row.continuousScore !== undefined && row.continuousScore !== "") {
    const c = parseVal(row.continuousScore);
    continuousScore = c !== null ? Math.min(20, Math.max(0, c)) : row.continuousScore;
  }

  // التقويم المعتمد (قرار الأستاذ) يتقدم على المحسوب
  const adjusted = parseVal(row.continuousAdjusted);
  if (adjusted !== null) continuousScore = Math.min(20, Math.max(0, adjusted));

  // حساب المراقبة المستمرة = (الفرض + التقويم) / 2
  const isTestAbsent = row.test1Score === "غ" || row.test1Score === "غياب";
  const isExamAbsent = row.examScore === "غ" || row.examScore === "غياب";

  const numCont = parseVal(continuousScore);
  const numTest = parseVal(row.test1Score);

  let continuousMonitoring: string | number = "";
  if (isTestAbsent) {
    continuousMonitoring = "غ";
  } else if (numCont !== null && numTest !== null) {
    continuousMonitoring = Number(((numCont + numTest) / 2).toFixed(2));
  } else if (numCont !== null) {
    continuousMonitoring = numCont;
  } else if (numTest !== null) {
    continuousMonitoring = numTest;
  }

  // حساب المعدل الفصلي = (المراقبة المستمرة + الاختبار * 2) / 3
  const numMon = parseVal(continuousMonitoring);
  const numExam = parseVal(row.examScore);

  let termAverage: string | number = "";
  if (isExamAbsent || isTestAbsent) {
    termAverage = "غ";
  } else if (numMon !== null && numExam !== null) {
    termAverage = Number(((numMon + numExam * 2) / 3).toFixed(2));
  } else if (numMon !== null) {
    termAverage = numMon;
  }

  return {
    continuousScore,
    continuousMonitoring,
    termAverage,
  };
}

export type QuickChip = { label: string; val: string };

export const QUICK_CHIPS_MAP: Record<string, QuickChip[]> = {
  // خانات من نقطتين (كراس ووظائف)
  homework1Score: [
    { label: "2", val: "2" },
    { label: "1.5", val: "1.5" },
    { label: "1", val: "1" },
    { label: "0.5", val: "0.5" },
    { label: "0", val: "0" },
    { label: "غ", val: "غ" },
    { label: "—", val: "—" },
  ],
  homework2Score: [
    { label: "2", val: "2" },
    { label: "1.5", val: "1.5" },
    { label: "1", val: "1" },
    { label: "0.5", val: "0.5" },
    { label: "0", val: "0" },
    { label: "غ", val: "غ" },
    { label: "—", val: "—" },
  ],
  notebook1Score: [
    { label: "2", val: "2" },
    { label: "1.5", val: "1.5" },
    { label: "1", val: "1" },
    { label: "0.5", val: "0.5" },
    { label: "0", val: "0" },
    { label: "غ", val: "غ" },
    { label: "—", val: "—" },
  ],
  notebook2Score: [
    { label: "2", val: "2" },
    { label: "1.5", val: "1.5" },
    { label: "1", val: "1" },
    { label: "0.5", val: "0.5" },
    { label: "0", val: "0" },
    { label: "غ", val: "غ" },
    { label: "—", val: "—" },
  ],

  // خانات من 4 نقاط (مشاركة واستجوابات)
  behaviorScore: [
    { label: "4", val: "4" },
    { label: "3.5", val: "3.5" },
    { label: "3", val: "3" },
    { label: "2.5", val: "2.5" },
    { label: "2", val: "2" },
    { label: "1", val: "1" },
    { label: "غ", val: "غ" },
    { label: "—", val: "—" },
  ],
  quiz1Score: [
    { label: "4", val: "4" },
    { label: "3.5", val: "3.5" },
    { label: "3", val: "3" },
    { label: "2.5", val: "2.5" },
    { label: "2", val: "2" },
    { label: "1", val: "1" },
    { label: "غ", val: "غ" },
    { label: "—", val: "—" },
  ],
  quiz2Score: [
    { label: "4", val: "4" },
    { label: "3.5", val: "3.5" },
    { label: "3", val: "3" },
    { label: "2.5", val: "2.5" },
    { label: "2", val: "2" },
    { label: "1", val: "1" },
    { label: "غ", val: "غ" },
    { label: "—", val: "—" },
  ],

  // بونص من 5 نقاط
  bonusScore: [
    { label: "+1", val: "1" },
    { label: "+2", val: "2" },
    { label: "+3", val: "3" },
    { label: "+5", val: "5" },
    { label: "0", val: "0" },
    { label: "—", val: "—" },
  ],

  // الفرض والاختبار من 20
  test1Score: [
    { label: "20", val: "20" },
    { label: "18", val: "18" },
    { label: "16", val: "16" },
    { label: "14", val: "14" },
    { label: "12", val: "12" },
    { label: "10", val: "10" },
    { label: "غ", val: "غ" },
    { label: "—", val: "—" },
  ],
  examScore: [
    { label: "20", val: "20" },
    { label: "18", val: "18" },
    { label: "16", val: "16" },
    { label: "14", val: "14" },
    { label: "12", val: "12" },
    { label: "10", val: "10" },
    { label: "غ", val: "غ" },
    { label: "—", val: "—" },
  ],

  // ملاحظات وتوجيهات الأستاذ السريعة
  appreciation: [
    { label: "🌟 ممتاز", val: "ممتاز جداً، واصل التألق والاجتهاد" },
    { label: "👏 مشجع", val: "نتائج مشجعة ومستوى طيب، بمزيد من الجد ستحقق الأفضل" },
    { label: "📖 يحتاج تركيز", val: "تلميذ منضبط، يحتاج لمزيد من التركيز والمراجعة المستمرة" },
    { label: "⚠️ تنبيه متابعة", val: "تراجع في النتائج، نرجو المتابعة الحثيثة في البيت وتدارك النقائص" },
    { label: "✍️ غياب معوض", val: "غياب مبرر، سيتم تعويض الاستجواب/الوظيفة قريباً إن شاء الله" },
  ],
};

export default function AdminGradesExcelPage() {
  const [selectedClass, setSelectedClass] = useState<string>("1م1");
  const [activeMainTab, setActiveMainTab] = useState<"gradebook" | "stats">("gradebook");

  // دعم بارامترات الرابط ?tab=stats&class=1م1&trimester=1
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("tab") === "stats") {
        setActiveMainTab("stats");
      }
      const cls = params.get("class");
      if (cls && (CLASSES as readonly string[]).includes(cls)) {
        setSelectedClass(cls);
      }
      const tri = Number(params.get("trimester"));
      if (tri === 1 || tri === 2 || tri === 3) {
        setTrimester(tri as any);
      }
    }
  }, []);
  const [trimester, setTrimester] = useState<1 | 2 | 3>(1);
  const [students, setStudents] = useState<StudentGradeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [syncStatus, setSyncStatus] = useState<"synced" | "saving" | "unsaved" | "error">("synced");

  // حالة ترتيب الأعمدة القابلة للتخصيص من قبل الأستاذ
  const [columnOrder, setColumnOrder] = useState<string[]>([...DEFAULT_COLUMN_KEYS]);
  const [showColModal, setShowColModal] = useState(false);
  const [showMinistryModal, setShowMinistryModal] = useState(false);
  const tableScrollRef = useRef<HTMLDivElement>(null);

  // استرجاع ترتيب الأعمدة المخصص للأستاذ من التخزين المحلي
  useEffect(() => {
    try {
      const saved = localStorage.getItem("math_gradebook_columns_order");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const valid = parsed.filter((k: string) => COLUMN_DEFINITIONS[k]);
          DEFAULT_COLUMN_KEYS.forEach((k) => {
            if (!valid.includes(k)) valid.push(k);
          });
          setColumnOrder(valid);
        }
      }
    } catch {}
  }, []);

  // دالة نقل العمود خطوة لليمين أو اليسار وحفظ الترتيب
  const moveColumn = (colKey: string, direction: "prev" | "next") => {
    setColumnOrder((prev) => {
      const idx = prev.indexOf(colKey);
      if (idx === -1) return prev;
      if (direction === "prev" && idx === 0) return prev;
      if (direction === "next" && idx === prev.length - 1) return prev;

      const targetIdx = direction === "prev" ? idx - 1 : idx + 1;
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[targetIdx];
      next[targetIdx] = temp;

      try {
        localStorage.setItem("math_gradebook_columns_order", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // استعادة الترتيب الافتراضي للأعمدة
  const resetColumnOrder = () => {
    setColumnOrder([...DEFAULT_COLUMN_KEYS]);
    try {
      localStorage.removeItem("math_gradebook_columns_order");
    } catch {}
  };

  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const latestStudentsRef = useRef<StudentGradeRow[]>([]);
  latestStudentsRef.current = students;

  const [subgroupFilter, setSubgroupFilter] = useState<"all" | "فوج 1" | "فوج 2">("all");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  // وضع «أمام التلاميذ»: إخفاء نقاط مختارة على الشاشة
  const privacy = useScreenPrivacy();
  // حد نظام التساهل (محفوظ على هذا الجهاز)
  const [lenientFloor, setLenientFloor] = useState<number>(DEFAULT_LENIENT_FLOOR);
  useEffect(() => {
    const v = Number(localStorage.getItem("grades_lenient_floor"));
    if (v >= 0 && v <= 20 && localStorage.getItem("grades_lenient_floor") !== null) setLenientFloor(v);
  }, []);
  // بعد اعتماد/تراجع التقويم: تحديث سطر التلميذ في مكانه (دون إعادة تحميل تُفقد موضع التمرير)
  const applyRaiseLocally = (studentId: string, value: number | null, mode?: string) => {
    setStudents((prev) =>
      prev.map((row) => {
        if (row.studentId !== studentId) return row;
        const next: StudentGradeRow = { ...row };
        if (value === null) {
          if (next.continuousBase !== undefined && next.continuousBase !== "") next.continuousScore = next.continuousBase;
          delete next.continuousAdjusted;
          delete next.continuousBase;
          delete next.continuousRaiseMode;
        } else {
          if (next.continuousAdjusted === undefined || next.continuousAdjusted === "") next.continuousBase = row.continuousScore;
          next.continuousAdjusted = value;
          next.continuousRaiseMode = mode;
        }
        const calc = calculateRowScores(next);
        return { ...next, continuousScore: calc.continuousScore, continuousMonitoring: calc.continuousMonitoring, termAverage: calc.termAverage };
      })
    );
  };
  const changeLenientFloor = (f: number) => {
    setLenientFloor(f);
    localStorage.setItem("grades_lenient_floor", String(f));
  };
  const hidden = privacy.hidden;
  // مفتاح الإخفاء لكل عمود: الاختبار، الفرض، أو خانات التقويم
  const privacyKeyOf = (colKey: string): PrivacyKey | null =>
    colKey === "examScore" ? "examScore" : colKey === "test1Score" ? "test1Score" : COLUMN_DEFINITIONS[colKey as keyof typeof COLUMN_DEFINITIONS]?.category === "eval" ? "components" : null;
  // زر العين: إخفاء/إظهار عنصر واحد بنقرة (يفعّل وضع التلاميذ عند الإخفاء)
  const togglePrivacyKey = (k: PrivacyKey) => {
    const st = privacy.state;
    const isOn = st.enabled && st.keys.includes(k);
    if (isOn) privacy.setState({ ...st, keys: st.keys.filter((x) => x !== k) });
    else privacy.setState({ enabled: true, keys: st.keys.includes(k) ? st.keys : [...st.keys, k] });
  };
  const EyeToggle = ({ k, label }: { k: PrivacyKey; label: string }) => {
    const on = privacy.state.enabled && privacy.state.keys.includes(k);
    return (
      <button
        type="button"
        onClick={() => togglePrivacyKey(k)}
        className={`p-1 rounded-lg transition cursor-pointer active:scale-90 ${on ? "bg-violet-600 text-white" : "text-slate-400 hover:text-slate-800 hover:bg-slate-100"}`}
        title={on ? `إظهار ${label}` : `إخفاء ${label} عن التلاميذ`}
        aria-label={on ? `إظهار ${label}` : `إخفاء ${label}`}
      >
        {on ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
      </button>
    );
  };
  const isColHidden = (colKey: string): boolean =>
    colKey === "examScore" ? hidden.examScore : colKey === "test1Score" ? hidden.test1Score : COLUMN_DEFINITIONS[colKey as keyof typeof COLUMN_DEFINITIONS]?.category === "eval" ? hidden.components : false;
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false);

  // اعتماد اقتراح التقويم مباشرة من الجدول (القرار للأستاذ دائماً)
  const approveContinuous = async (row: StudentGradeRow, suggested: number, belowTen: boolean) => {
    if (isDirty) {
      window.alert("انتظر اكتمال حفظ تعديلاتك الحالية ثم أعد المحاولة.");
      return;
    }
    const input = window.prompt(
      `${row.studentName}
التقويم الحالي: ${row.continuousScore}
المقترح: ${suggested}${belowTen ? " (تحت 10: يمكنك رفعه إلى 10 أو أي قيمة)" : ""}

اكتب القيمة المعتمدة:`,
      String(suggested),
    );
    if (input === null) return;
    const value = Number(input.replace(/[,،]/g, "."));
    if (!Number.isFinite(value) || value < 0 || value > 20) {
      window.alert("قيمة غير صالحة (0 إلى 20).");
      return;
    }
    const res = await fetch("/api/admin/grades/adjust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trimester, items: [{ studentId: row.studentId, studentName: row.studentName, className: row.className, value, suggested }] }),
    });
    if (!res.ok) window.alert("تعذّر اعتماد التقويم");
    fetchGrades();
  };

  // مراجع عناصر الإدخال لدعم التنقل بالكيبورد مثل إكسل
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const fetchGrades = useCallback(async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/grades?className=${encodeURIComponent(selectedClass)}&trimester=${trimester}`
      );
      const data = await res.json();
      if (data.students) {
        const rows = mapGradeRows(data.students, selectedClass);
        setStudents(rows);
        setIsDirty(false);
      }
    } catch (err) {
      console.error(err);
      setFeedback({ type: "err", text: "تعذر جلب نقاط التلاميذ" });
    } finally {
      setLoading(false);
    }
  }, [selectedClass, trimester]);

  useEffect(() => {
    fetchGrades();
  }, [fetchGrades]);

  // الكشف عن الهواتف لفتح وضع البطاقات والمربعات تلقائياً
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth > 768) {
      setViewMode("table");
    } else {
      setViewMode("cards");
    }
  }, []);

  // تحذير المستخدم إن حاول إغلاق الصفحة وهناك تعديل قيد الحفظ
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, [isDirty]);

  // تعديل خلية وحساب التقويم والمراقبة والمعدل لحظياً (مع دعم كتابة الفاصلة 0.5 أو 0,5)
  const handleCellChange = (studentIdentifier: string | number, col: EvalColKey, val: string) => {
    setStudents((prev) => {
      const next = [...prev];
      const rowIdx = typeof studentIdentifier === "number"
        ? studentIdentifier
        : next.findIndex((s) => s.studentId === studentIdentifier);
      if (rowIdx === -1 || rowIdx >= next.length) return prev;
      const row = { ...next[rowIdx] };

      // إذا كان التعديل في عمود الملاحظات والتوجيه
      if ((col as string) === "appreciation") {
        row.appreciation = val;
        next[rowIdx] = row;
        latestStudentsRef.current = next;
        setIsDirty(true);
        setSyncStatus("unsaved");
        if (autoSaveTimerRef.current) {
          clearTimeout(autoSaveTimerRef.current);
        }
        autoSaveTimerRef.current = setTimeout(() => {
          performSave(next);
        }, 1000);
        return next;
      }

      // قبول الحروف الخاصة: غ (غائب)، — (ليس الآن)، أو الأرقام
      // دعم الفواصل العربية والفرنسية (0,5 -> 0.5)
      const cleanVal = val.replace(/[,،]/g, ".");
      const trimmed = cleanVal.trim();

      let formattedVal: string | number = cleanVal;

      if (trimmed === "غ" || trimmed.toLowerCase() === "g") {
        formattedVal = "غ";
      } else if (trimmed === "-" || trimmed === "—" || trimmed === "/") {
        formattedVal = "—";
      } else if (trimmed === "") {
        formattedVal = "";
      } else if (trimmed === "." || trimmed.endsWith(".")) {
        // أثناء كتابة الفاصلة (مثل "0." أو "1.")، نتركها كما هي تماماً ليتمكن الأستاذ من إكمال كتابة العُشر
        formattedVal = cleanVal;
      } else {
        const num = parseFloat(trimmed);
        if (!isNaN(num)) {
          // التحقق من السقف لكل عمود
          let maxVal = 20;
          if (
            col === "homework1Score" ||
            col === "homework2Score" ||
            col === "notebook1Score" ||
            col === "notebook2Score"
          ) {
            maxVal = 2;
          } else if (
            col === "behaviorScore" ||
            col === "quiz1Score" ||
            col === "quiz2Score"
          ) {
            maxVal = 4;
          } else if (col === "bonusScore") {
            maxVal = 5;
          }

          if (num > maxVal) {
            formattedVal = maxVal;
          } else if (num < 0) {
            formattedVal = 0;
          } else {
            // نترك ما كتبه الأستاذ كنص أو رقم (مثلاً 0.5 أو 1.5) دون اقتطاع
            formattedVal = trimmed;
          }
        }
      }

      (row as any)[col] = formattedVal;

      // إعادة الحساب الفوري
      const scores = calculateRowScores(row);
      row.continuousScore = scores.continuousScore;
      row.continuousMonitoring = scores.continuousMonitoring;
      row.termAverage = scores.termAverage;

      next[rowIdx] = row;
      latestStudentsRef.current = next;

      // جدولة الحفظ والمزامنة التلقائية فورياً في الخلفية (Debounce 1000ms)
      setIsDirty(true);
      setSyncStatus("unsaved");
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
      autoSaveTimerRef.current = setTimeout(() => {
        performSave(next);
      }, 1000);

      return next;
    });
  };

  // عند الخروج من الخلية (Blur)، نحفظ التعديلات فوراً إن وجدت
  const handleCellBlur = () => {
    if (isDirty && latestStudentsRef.current.length > 0) {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
      performSave(latestStudentsRef.current);
    }
  };

  // تعيين عمود كامل بشرطة «—» (ليس الآن) أو إرجاعه فارغاً بنقرة واحدة لجميع الأعمدة
  const handleBulkSetColumn = (col: EvalColKey) => {
    setStudents((prev) => {
      const isAllPending = prev.length > 0 && prev.every((s) => s[col] === "—" || s[col] === "-");
      const nextVal = isAllPending ? "" : "—";

      const updated = prev.map((s) => {
        const row = { ...s, [col]: nextVal };
        const scores = calculateRowScores(row);
        return {
          ...row,
          continuousScore: scores.continuousScore,
          continuousMonitoring: scores.continuousMonitoring,
          termAverage: scores.termAverage,
        };
      });

      latestStudentsRef.current = updated;
      setIsDirty(true);
      setSyncStatus("unsaved");
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
      performSave(updated);

      return updated;
    });
  };

  // التنقل الذكي بالكيبورد (إكسل) متوافق مع ترتيب الأعمدة الديناميكي
  const handleKeyDown = (e: React.KeyboardEvent, rowIdx: number, colIdx: number) => {
    const totalRows = filteredStudents.length;
    const totalCols = columnOrder.length;

    let targetRow = rowIdx;
    let targetCol = colIdx;

    if (e.key === "ArrowDown" || e.key === "Enter") {
      e.preventDefault();
      if (rowIdx < totalRows - 1) targetRow = rowIdx + 1;
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (rowIdx > 0) targetRow = rowIdx - 1;
    } else if (e.key === "ArrowLeft") {
      let nextCol = colIdx + 1;
      while (nextCol < totalCols) {
        const meta = COLUMN_DEFINITIONS[columnOrder[nextCol]];
        if (meta && meta.category !== "calc") {
          targetCol = nextCol;
          e.preventDefault();
          break;
        }
        nextCol++;
      }
    } else if (e.key === "ArrowRight") {
      let prevCol = colIdx - 1;
      while (prevCol >= 0) {
        const meta = COLUMN_DEFINITIONS[columnOrder[prevCol]];
        if (meta && meta.category !== "calc") {
          targetCol = prevCol;
          e.preventDefault();
          break;
        }
        prevCol--;
      }
    }

    if (targetRow !== rowIdx || targetCol !== colIdx) {
      const nextKey = `cell_${targetRow}_${targetCol}`;
      const el = inputRefs.current[nextKey];
      if (el) {
        el.focus();
        el.select();
      }
    }
  };

  // الدالة المركزية للحفظ والمزامنة السحابية الفورية
  const performSave = useCallback(
    async (rowsToSave: StudentGradeRow[], isManual = false) => {
      if (rowsToSave.length === 0) return;
      setSaving(true);
      setSyncStatus("saving");

      try {
        const res = await fetch("/api/grades", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            trimester,
            updates: rowsToSave.map((s) => ({
              studentId: s.studentId,
              studentName: s.studentName,
              className: s.className,
              behaviorScore: s.behaviorScore,
              quiz1Score: s.quiz1Score,
              homework1Score: s.homework1Score,
              quiz2Score: s.quiz2Score,
              homework2Score: s.homework2Score,
              notebook1Score: s.notebook1Score,
              notebook2Score: s.notebook2Score,
              bonusScore: s.bonusScore,
              continuousScore: s.continuousScore,
              test1Score: s.test1Score,
              continuousMonitoring: s.continuousMonitoring,
              examScore: s.examScore,
              termAverage: s.termAverage,
              appreciation: s.appreciation,
            })),
          }),
        });

        if (!res.ok) throw new Error("فشل الحفظ في السحابة");

        setIsDirty(false);
        setSyncStatus("synced");
        if (isManual) {
          setFeedback({ type: "ok", text: "تم تأكيد حفظ جميع النقاط بنجاح في السحابة!" });
          setTimeout(() => setFeedback(null), 3500);
        }
      } catch (err: any) {
        console.error("Save error:", err);
        setSyncStatus("error");
        setFeedback({ type: "err", text: err.message || "فشل الحفظ السحابي، تأكد من الإنترنت" });
      } finally {
        setSaving(false);
      }
    },
    [trimester]
  );

  // تبديل الفوج مع حفظ أي تعديلات معلقة فوراً
  const handleSwitchClass = async (newCls: (typeof CLASSES)[number]) => {
    if (newCls === selectedClass) return;
    if (isDirty && latestStudentsRef.current.length > 0) {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
      await performSave(latestStudentsRef.current);
    }
    setSelectedClass(newCls);
  };

  // تبديل الفصل مع حفظ أي تعديلات معلقة فوراً
  const handleSwitchTrimester = async (newTri: 1 | 2 | 3) => {
    if (newTri === trimester) return;
    if (isDirty && latestStudentsRef.current.length > 0) {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
      await performSave(latestStudentsRef.current);
    }
    setTrimester(newTri);
  };

  // تصدير دفتر التنقيط المفصل كملف Excel
  const handleExportExcel = () => {
    if (students.length === 0) return;

    const exportRows = students.map((s, idx) => ({
      "الرقم": idx + 1,
      "اسم ولقب التلميذ": s.studentName,
      "الفوج": s.className,
      "الفوج الفرعي": s.groupName,
      "المشاركة والسلوك (4)": s.behaviorScore,
      "استجواب 1 (4)": s.quiz1Score,
      "وظيفة 1 (2)": s.homework1Score,
      "استجواب 2 (4)": s.quiz2Score,
      "وظيفة 2 (2)": s.homework2Score,
      "كراس 1 (2)": s.notebook1Score,
      "كراس 2 (2)": s.notebook2Score,
      "نقاط إضافية": s.bonusScore,
      "مجموع التقويم (20)": s.continuousScore,
      "الفرض (20)": s.test1Score,
      "المراقبة المستمرة (20)": s.continuousMonitoring,
      "الاختبار (20)": s.examScore,
      "المعدل الفصلي (20)": s.termAverage,
      "التقدير": s.appreciation,
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, `نقاط_${selectedClass}`);
    XLSX.writeFile(workbook, `دفتر_تنقيط_${selectedClass}_الفصل_${trimester}.xlsx`);
  };

  // نسخة المفتش: التقويم الحقيقي (الخانات) وما يترتب عليه، مع التقويم المعتمد ونظام الرفع للمقارنة
  const handleExportInspector = () => {
    if (students.length === 0) return;
    const exportRows = students.map((s, idx) => {
      const real = realContinuous(s as any);
      const realCalc = calculateRowScores({ ...s, continuousAdjusted: undefined, continuousScore: real ?? "" });
      const raised = s.continuousAdjusted !== undefined && s.continuousAdjusted !== "";
      return {
        "الرقم": idx + 1,
        "اسم ولقب التلميذ": s.studentName,
        "الفوج": s.className,
        "المشاركة والسلوك (4)": s.behaviorScore,
        "استجواب 1 (4)": s.quiz1Score,
        "وظيفة 1 (2)": s.homework1Score,
        "استجواب 2 (4)": s.quiz2Score,
        "وظيفة 2 (2)": s.homework2Score,
        "كراس 1 (2)": s.notebook1Score,
        "كراس 2 (2)": s.notebook2Score,
        "نقاط إضافية": s.bonusScore,
        "التقويم الحقيقي (20)": real ?? "",
        "الفرض (20)": s.test1Score,
        "الاختبار (20)": s.examScore,
        "المراقبة بالتقويم الحقيقي": realCalc.continuousMonitoring,
        "المعدل بالتقويم الحقيقي": realCalc.termAverage,
        "التقويم المعتمد (20)": raised ? s.continuousAdjusted : "",
        "نظام الرفع": raised ? raiseModeLabel(s.continuousRaiseMode) || "معتمد" : "",
        "المعدل الرسمي": s.termAverage,
      };
    });
    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, `حقيقي_${selectedClass}`);
    XLSX.writeFile(workbook, `نسخة_المفتش_${selectedClass}_الفصل_${trimester}.xlsx`);
  };

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchSub = subgroupFilter === "all" || s.groupName === subgroupFilter;
      const matchSearch =
        !search.trim() ||
        normalizeArabic(s.studentName).includes(normalizeArabic(search));
      return matchSub && matchSearch;
    });
  }, [students, subgroupFilter, search]);

  return (
    <div className="pb-24 pt-3 fade-up space-y-4 max-w-7xl mx-auto px-2 sm:px-4" dir="rtl">
      {/* شريط الإشعارات */}
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-black flex items-center justify-between gap-2 border animate-in fade-in duration-200 shadow-xs ${
            feedback.type === "ok"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-red-50 text-red-700 border-red-200"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "ok" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-slate-600">
            ✕
          </button>
        </div>
      )}

      {/* ─── الرأس وأزرار التحكم ─── */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 hover:bg-emerald-100 active:scale-95 transition shrink-0"
              title="الرجوع للوحة التحكم"
            >
              <ArrowRight className="w-5 h-5" />
            </Link>
            <img
              src="/icons/icon-192.png"
              alt="شعار التطبيق"
              className="w-10 h-10 rounded-xl object-cover shadow-xs border border-emerald-500/20 shrink-0"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-slate-900">
                  دفتر الرصد والتقويم المستمر
                </h1>
                <span className="text-[11px] bg-emerald-100 text-emerald-800 font-black px-2.5 py-0.5 rounded-full border border-emerald-200">
                  فوج {selectedClass} • الفصل {trimester}
                </span>

                {/* شارة حالة المزامنة السحابية الفورية */}
                {syncStatus === "saving" && (
                  <span className="text-[11px] bg-amber-100 text-amber-900 font-black px-2.5 py-0.5 rounded-full border border-amber-300 flex items-center gap-1.5 animate-pulse">
                    <RefreshCw className="w-3 h-3 animate-spin text-amber-700" />
                    <span>جاري الحفظ التلقائي...</span>
                  </span>
                )}
                {syncStatus === "synced" && !isDirty && (
                  <span className="text-[11px] bg-emerald-50 text-emerald-800 font-black px-2.5 py-0.5 rounded-full border border-emerald-300 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>تم الحفظ والمزامنة تلقائياً ✓</span>
                  </span>
                )}
                {syncStatus === "unsaved" && (
                  <span className="text-[11px] bg-blue-50 text-blue-800 font-bold px-2.5 py-0.5 rounded-full border border-blue-200 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-blue-600" />
                    <span>تعديلات جديدة (حفظ تلقائي...)</span>
                  </span>
                )}
                {syncStatus === "error" && (
                  <button
                    type="button"
                    onClick={() => performSave(latestStudentsRef.current, true)}
                    className="text-[11px] bg-red-100 text-red-800 font-black px-2.5 py-0.5 rounded-full border border-red-300 flex items-center gap-1 cursor-pointer"
                  >
                    <AlertCircle className="w-3 h-3 text-red-600" />
                    <span>فشل الحفظ - انقر لإعادة المحاولة ↻</span>
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-500 font-bold">
                حساب تلقائي للتقويم (20) والمراقبة المستمرة والمعدل الفصلي • تنقل بالأسهم والـ Enter كالإكسل
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* زر حفظ التعديلات اليدوي أو التأكيدي */}
            <button
              onClick={() => performSave(latestStudentsRef.current, true)}
              disabled={saving}
              type="button"
              className={`px-4 py-2 rounded-xl text-xs font-black transition shadow-sm flex items-center gap-1.5 cursor-pointer active:scale-95 disabled:opacity-50 ${
                saving
                  ? "bg-amber-600 text-white"
                  : isDirty
                  ? "bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white ring-2 ring-emerald-500/30"
                  : "bg-slate-900 hover:bg-black text-white"
              }`}
              title="يتم الحفظ التلقائي في الخلفية دائماً، ويمكنك النقر للحفظ الفوري المؤكد"
            >
              {saving ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-amber-200" />
                  <span>جاري الحفظ...</span>
                </>
              ) : isDirty ? (
                <>
                  <Save className="w-4 h-4 text-emerald-200" />
                  <span>حفظ فوري 💾</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  <span>محفوظ تلقائياً ✓</span>
                </>
              )}
            </button>

            <ScreenPrivacyButton state={privacy.state} setState={privacy.setState} hidden={hidden} />

            {/* زر التبديل بين وضع البطاقات (المربعات) بالهاتف ووضع جدول الإكسل */}
            <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer ${
                  viewMode === "cards"
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
                title="عرض التلاميذ على شكل مربعات سهلة للتنقيط بالهاتف"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>مربعات الهاتف 📱</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer ${
                  viewMode === "table"
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
                title="عرض جدول الإكسل المتكامل"
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span>جدول إكسل 📊</span>
              </button>
            </div>

            {/* زر تخصيص وترتيب الأعمدة */}
            <button
              type="button"
              onClick={() => setShowColModal(true)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-2xs"
              title="إعادة ترتيب أعمدة دفتر التنقيط كما تريد"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
              <span>ترتيب الأعمدة ⚙️</span>
            </button>

            {/* تصدير إكسل */}
            <button
              onClick={handleExportExcel}
              type="button"
              className="px-3 py-2 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold transition flex items-center gap-1.5 active:scale-95 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-teal-600" />
              <span>تصدير Excel</span>
            </button>

            {/* نسخة المفتش: التقويم الحقيقي بجانب المعتمد */}
            <button
              onClick={handleExportInspector}
              type="button"
              title="ملف Excel بالتقويم الحقيقي (مجموع الخانات) وما يترتب عليه، مع التقويم المعتمد ونظام الرفع"
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 active:scale-95 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
              <span>نسخة المفتش (التقويم الحقيقي)</span>
            </button>

            {/* زر طباعة كشف الوزارة الرسمي (PDF) */}
            <button
              onClick={() => setShowMinistryModal(true)}
              type="button"
              className="px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-950 text-xs font-black transition flex items-center gap-1.5 active:scale-95 shadow-2xs cursor-pointer"
              title="تصدير وطباعة كشف النقاط الرسمي للوزارة بصيغة PDF على ورق A4 عرضي"
            >
              <Printer className="w-3.5 h-3.5 text-emerald-700" />
              <span>كشف الوزارة الرسمي (PDF)</span>
            </button>

            <ExcelFillPanel trimester={trimester} unsaved={isDirty} />
          </div>
        </div>

        {/* شريط التبويبات الرئيسي: التبديل بين دفتر الرصد ومركز الإحصائيات */}
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100 print:hidden">
          <button
            type="button"
            onClick={() => setActiveMainTab("gradebook")}
            className={`px-4 py-2 rounded-2xl text-xs font-black transition flex items-center gap-2 cursor-pointer ${
              activeMainTab === "gradebook"
                ? "bg-slate-900 text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>دفتر رصد العلامات (جدول / بطاقات)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMainTab("stats")}
            className={`px-4 py-2 rounded-2xl text-xs font-black transition flex items-center gap-2 cursor-pointer ${
              activeMainTab === "stats"
                ? "bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-xs"
                : "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>مركز الإحصائيات والتحليل البياني</span>
            <span className="text-[10px] bg-amber-400 text-slate-950 font-black px-1.5 py-0.2 rounded-full">
              جديد
            </span>
          </button>
        </div>
      </div>

      {/* لوحة الإحصائيات والتحليل البياني المستقلة */}
      {activeMainTab === "stats" && (
        <GradesStatsDashboard
          currentClass={selectedClass}
          currentTrimester={trimester}
          students={students}
          availableClasses={Array.from(CLASSES)}
          onClassChange={(cls) => setSelectedClass(cls)}
          onTrimesterChange={(tri) => setTrimester(tri)}
          onBackToGradebook={() => setActiveMainTab("gradebook")}
        />
      )}

      {/* حاوية دفتر الرصد والعلامات (تُخفى عند فتح الإحصائيات مع الحفاظ على حالتها) */}
      <div className={activeMainTab === "stats" ? "hidden" : "space-y-4"}>
        {/* ─── محدد الأفواج والفصول والفلاتر ─── */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* اختيار الفوج */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-black text-slate-700 ml-1">الفوج:</span>
            {CLASSES.map((cls) => (
              <button
                key={cls}
                onClick={() => handleSwitchClass(cls)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                  selectedClass === cls
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                فوج {cls}
              </button>
            ))}
          </div>

          {/* اختيار الفصل */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl">
            {([1, 2, 3] as const).map((tri) => (
              <button
                key={tri}
                onClick={() => handleSwitchTrimester(tri)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                  trimester === tri
                    ? "bg-white text-emerald-800 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                الفصل {tri}
              </button>
            ))}
          </div>

          {/* فلتر الفوج الفرعي والبحث */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl p-0.5 text-xs font-bold">
              <button
                onClick={() => setSubgroupFilter("all")}
                className={`px-2 py-1 rounded-lg ${subgroupFilter === "all" ? "bg-slate-800 text-white" : "text-slate-600"}`}
              >
                الكل
              </button>
              <button
                onClick={() => setSubgroupFilter("فوج 1")}
                className={`px-2 py-1 rounded-lg ${subgroupFilter === "فوج 1" ? "bg-purple-700 text-white" : "text-slate-600"}`}
              >
                فوج 1
              </button>
              <button
                onClick={() => setSubgroupFilter("فوج 2")}
                className={`px-2 py-1 rounded-lg ${subgroupFilter === "فوج 2" ? "bg-amber-700 text-white" : "text-slate-600"}`}
              >
                فوج 2
              </button>
            </div>

            {/* حقل البحث الذكي مع قائمة منسدلة بأسماء التلاميذ */}
            <div className="relative w-56 sm:w-72">
              <div className="relative">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setIsSearchDropdownOpen(true);
                  }}
                  onFocus={() => setIsSearchDropdownOpen(true)}
                  placeholder="ابحث بالاسم (مثال: محمد)..."
                  className="w-full h-9 pr-8 pl-14 text-xs font-black bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 focus:bg-white outline-none transition"
                  autoComplete="off"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />

                <div className="absolute left-1.5 top-1.5 flex items-center gap-0.5">
                  {search && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        setIsSearchDropdownOpen(false);
                      }}
                      className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                      title="مسح البحث"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsSearchDropdownOpen((prev) => !prev);
                    }}
                    className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition cursor-pointer"
                    title="فتح / إغلاق قائمة تلاميذ الفوج"
                  >
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isSearchDropdownOpen ? "rotate-180" : ""}`} />
                  </button>
                </div>
              </div>

              {/* القائمة المنسدلة للبحث واختيار التلميذ */}
              {isSearchDropdownOpen && students.length > 0 && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setIsSearchDropdownOpen(false)}
                  />
                  <div className="absolute top-full mt-1.5 right-0 left-0 max-h-60 overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-xl z-30 divide-y divide-slate-100 py-1 animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-3 py-1.5 bg-slate-50 text-[10px] font-black text-slate-500 flex items-center justify-between">
                      <span>
                        {filteredStudents.length > 0
                          ? `النتائج (${filteredStudents.length} تلميذ)`
                          : "لا يوجد تلميذ مطابق"}
                      </span>
                      <span className="text-emerald-700">اضغط للاختيار</span>
                    </div>

                    {filteredStudents.map((s, idx) => {
                      const isSelected = search.trim() === s.studentName.trim();
                      return (
                        <button
                          key={s.studentId}
                          type="button"
                          onClick={() => {
                            setSearch(s.studentName);
                            setIsSearchDropdownOpen(false);
                            setViewMode("cards"); // التبديل التلقائي لوضع المربعات
                          }}
                          className={`w-full text-right px-3 py-2 text-xs font-black flex items-center justify-between transition cursor-pointer ${
                            isSelected
                              ? "bg-emerald-50 text-emerald-900"
                              : "text-slate-800 hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-500 text-[10px] flex items-center justify-center font-mono font-bold">
                              {idx + 1}
                            </span>
                            <span style={{ fontFamily: "'Cairo', sans-serif" }}>{s.studentName}</span>
                            <span className="text-[10px] font-normal text-slate-400">({s.groupName})</span>
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* إرشادات سريعة للأستاذ */}
        <div className="p-2.5 rounded-2xl bg-emerald-50/60 border border-emerald-100 flex items-center justify-between flex-wrap gap-2 text-[11px] font-bold text-emerald-900">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              💡 <strong>تلميح سريع:</strong> اكتب الرقم مباشرة (مثال: 3.5)، اكتب <kbd className="bg-white px-1.5 py-0.5 rounded border border-emerald-200 font-mono">غ</kbd> للغائب، أو <kbd className="bg-white px-1.5 py-0.5 rounded border border-emerald-200 font-mono">—</kbd> لـ (ليس الآن / معلّق). يتم حساب التقويم والمراقبة والمعدل آلياً!
            </span>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-slate-500">
            <span>المعادلة المعتمدة: المراقبة المستمرة = (الفرض + التقويم) ÷ 2</span>
          </div>
        </div>
      </div>

            {/* ─── وضع البطاقات والمربعات للتنقيط بالهاتف (عند المرور على التلاميذ في الحصة) ─── */}
      {viewMode === "cards" && (
        <div className="space-y-4">
          {loading ? (
            <div className="bg-white rounded-3xl p-12 text-center text-slate-400 font-bold border border-slate-200">
              جاري تحميل قائمة التلاميذ...
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center space-y-3 border border-slate-200">
              <Users className="w-8 h-8 text-slate-300 mx-auto" />
              <h4 className="text-sm font-black text-slate-700">لم يتم العثور على أي تلميذ</h4>
              <p className="text-xs text-slate-400 font-bold">
                تأكد من كتابة الاسم بدقة، أو انقر على الزر أدناه لإلغاء التصفية
              </p>
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="px-4 py-2 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-black hover:bg-emerald-100 transition cursor-pointer"
                >
                  عرض جميع تلاميذ الفوج ↺
                </button>
              )}
            </div>
          ) : (
            <>
              {/* شريط النتائج المتطابقة عند البحث */}
              {search.trim() && (
                <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-2xl flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-emerald-900">
                      نتائج البحث عن «{search}»:
                    </span>
                    <span className="text-xs font-mono font-black bg-emerald-200/80 text-emerald-900 px-2 py-0.5 rounded-full">
                      {filteredStudents.length} تلميذ
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>إلغاء البحث</span>
                  </button>
                </div>
              )}

              {/* بطاقات التلاميذ والمربعات */}
              <div className="space-y-4">
                {filteredStudents.map((s) => {
                  const currentOverallIdx = students.findIndex((st) => st.studentId === s.studentId);
                  const prevStudent = currentOverallIdx > 0 ? students[currentOverallIdx - 1] : null;
                  const nextStudent = currentOverallIdx < students.length - 1 ? students[currentOverallIdx + 1] : null;

                  return (
                    <div
                      key={s.studentId}
                      className="bg-white rounded-3xl border-2 border-slate-200 p-4 sm:p-6 shadow-sm space-y-4 transition hover:border-emerald-300"
                    >
                      {/* رأس بطاقة التلميذ مع أزرار التنقل السريع */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-mono font-black flex items-center justify-center shrink-0">
                              {currentOverallIdx + 1}
                            </span>
                            <h3
                              className="text-base sm:text-lg font-black text-slate-900 tracking-normal"
                              style={{ fontFamily: "'Cairo', sans-serif" }}
                            >
                              {s.studentName}
                            </h3>
                            <span className="text-[11px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-lg border border-slate-200">
                              {s.className} • {s.groupName}
                            </span>
                          </div>
                        </div>

                        {/* مؤشر الحفظ وأزرار التنقل بين التلاميذ أثناء المشي في القسم */}
                        <div className="flex items-center gap-2 self-end sm:self-center">
                          {isDirty ? (
                            <span className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-1 rounded-xl flex items-center gap-1 animate-pulse">
                              <RefreshCw className="w-3 h-3 animate-spin text-amber-600" />
                              <span>جاري الحفظ...</span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-1 rounded-xl flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>محفوظ تلقائياً ✓</span>
                            </span>
                          )}

                          {/* أزرار السابق والتالي للمرور بين التلاميذ بسلاسة بالهاتف */}
                          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                            <button
                              type="button"
                              disabled={!prevStudent}
                              onClick={() => {
                                if (prevStudent) setSearch(prevStudent.studentName);
                              }}
                              className="px-2.5 py-1 rounded-lg text-xs font-black bg-white hover:bg-slate-200 text-slate-800 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer flex items-center gap-1 shadow-2xs"
                              title={prevStudent ? `الانتقال إلى: ${prevStudent.studentName}` : ""}
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">السابق</span>
                            </button>
                            <button
                              type="button"
                              disabled={!nextStudent}
                              onClick={() => {
                                if (nextStudent) setSearch(nextStudent.studentName);
                              }}
                              className="px-2.5 py-1 rounded-lg text-xs font-black bg-white hover:bg-slate-200 text-slate-800 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer flex items-center gap-1 shadow-2xs"
                              title={nextStudent ? `الانتقال إلى: ${nextStudent.studentName}` : ""}
                            >
                              <span className="hidden sm:inline">التالي</span>
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* شريط الإحصائيات الفورية للتلميذ */}
                      <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-2xl border border-slate-100 text-center">
                        <div className="bg-emerald-100/60 p-2 rounded-xl border border-emerald-200/80">
                          <span className="text-[10px] font-bold text-emerald-800 block">مجموع التقويم</span>
                          <span className="text-sm sm:text-base font-black font-mono text-emerald-950">
                            {hidden.continuous ? HIDDEN_TEXT : s.continuousScore !== "" && s.continuousScore !== undefined ? s.continuousScore : "—"}
                          </span>
                          <span className="text-[9px] text-emerald-700 block font-bold">/ 20</span>
                        </div>

                        <div className={`${!hidden.continuousMonitoring && s.continuousMonitoring === "غ" ? "bg-red-100/90 border-red-300 text-red-700" : "bg-blue-100/60 border-blue-200/80 text-blue-950"} p-2 rounded-xl border`}>
                          <span className="text-[10px] font-bold block">المراقبة المستمرة</span>
                          <span className="text-sm sm:text-base font-black font-mono">
                            {hidden.continuousMonitoring ? HIDDEN_TEXT : s.continuousMonitoring === "غ" ? "غ (غائب)" : s.continuousMonitoring !== "" && s.continuousMonitoring !== undefined ? s.continuousMonitoring : "—"}
                          </span>
                          <span className="text-[9px] block font-bold">(ف+ت)/2</span>
                        </div>

                        <div className={`${!hidden.termAverage && s.termAverage === "غ" ? "bg-red-100/90 border-red-300 text-red-700" : "bg-amber-100/60 border-amber-200/80 text-amber-950"} p-2 rounded-xl border`}>
                          <span className="text-[10px] font-bold block">المعدل الفصلي</span>
                          <span className="text-sm sm:text-base font-black font-mono">
                            {hidden.termAverage ? HIDDEN_TEXT : s.termAverage === "غ" ? "غ (غائب)" : s.termAverage !== "" && s.termAverage !== undefined ? s.termAverage : "—"}
                          </span>
                          <span className="text-[9px] block font-bold">معامل 3</span>
                        </div>
                      </div>

                      {/* ─── رفع التقويم: الحقيقي، نظام الأداء، نظام التساهل ─── */}
                      <ContinuousRaiseBox
                        row={s as any}
                        trimester={trimester}
                        floor={lenientFloor}
                        onFloorChange={changeLenientFloor}
                        hideAverage={hidden.termAverage}
                        hideContinuous={hidden.continuous}
                        busyBlocked={isDirty}
                        onApplied={(value, mode) => applyRaiseLocally(s.studentId, value, mode)}
                      />

                      {/* ─── شبكة المربعات العشرة للتنقيط باللمس السريع ─── */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                            <span>مربعات النقاط (اضغط على الرقم السريع أو اكتب مباشرة):</span>
                          </span>
                          <span className="text-[10px] text-slate-400 font-bold">حفظ تلقائي فوري ⚡</span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                          {columnOrder.map((colKey) => {
                            const meta = COLUMN_DEFINITIONS[colKey];
                            if (!meta || meta.category === "calc" || colKey === "appreciation") return null;

                            const val = (s as any)[colKey] ?? "";
                            const hide = isColHidden(colKey);
                            const isAbsent = !hide && val === "غ";
                            const isPending = !hide && (val === "—" || val === "-");
                            const chips = QUICK_CHIPS_MAP[colKey] || [];

                            const cellBox = (
                              <div
                                key={colKey}
                                className="bg-white border-2 border-slate-200 rounded-2xl p-2.5 shadow-2xs flex flex-col justify-between transition hover:border-emerald-400"
                              >
                                <div className="flex items-center justify-between gap-1 mb-1.5">
                                  <span className="text-xs font-black text-slate-800 truncate" style={{ fontFamily: "'Cairo', sans-serif" }}>
                                    {meta.title}
                                  </span>
                                  <span className="flex items-center gap-0.5 shrink-0">
                                    {privacyKeyOf(colKey) && <EyeToggle k={privacyKeyOf(colKey)!} label={meta.title} />}
                                    <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded whitespace-nowrap">
                                      {meta.subTitle}
                                    </span>
                                  </span>
                                </div>

                                {/* مربع النقطة الكبير */}
                                <div className="relative mb-2">
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    value={val}
                                    onChange={(e) => handleCellChange(s.studentId, colKey as EvalColKey, e.target.value)}
                                    onBlur={handleCellBlur}
                                    placeholder="—"
                                    style={hide ? MASKED_INPUT_STYLE : undefined}
                                    className={`w-full h-10 text-center text-base sm:text-lg font-mono font-black rounded-xl border transition outline-none ${
                                      hide
                                        ? "bg-slate-100 border-slate-300"
                                        : isAbsent
                                        ? "bg-red-50 text-red-700 border-red-300 font-sans font-black"
                                        : isPending
                                        ? "bg-slate-100 text-slate-400 border-slate-200 font-bold"
                                        : val !== "" && val !== undefined
                                        ? "bg-emerald-50 text-emerald-950 border-emerald-400 font-black ring-1 ring-emerald-300/40"
                                        : "bg-slate-50 text-slate-400 border-slate-200 focus:bg-white focus:border-emerald-500"
                                    }`}
                                  />
                                  <MaskDots show={hide && val !== ""} />
                                </div>

                                {/* أزرار الاختيار السريع للأستاذ المتنقل */}
                                <div className="flex items-center justify-center gap-1 flex-wrap">
                                  {chips.map((chip) => {
                                    const isChipSelected = !hide && String(val) === chip.val;
                                    return (
                                      <button
                                        key={chip.label}
                                        type="button"
                                        onClick={() => handleCellChange(s.studentId, colKey as EvalColKey, chip.val)}
                                        className={`min-w-[24px] h-6 px-1 rounded-md text-[10px] font-bold font-mono transition cursor-pointer active:scale-90 ${
                                          isChipSelected
                                            ? "bg-emerald-700 text-white font-black shadow-xs ring-1 ring-emerald-800"
                                            : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                                        }`}
                                      >
                                        {chip.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                            if (colKey !== "test1Score") return cellBox;
                            // مربعا التقويم قبل الفرض: الحقيقي (المرجع المحفوظ) والمعتمد (المرسل للإدارة)
                            const real = realContinuous(s as any);
                            const approved = s.continuousAdjusted !== undefined && s.continuousAdjusted !== "" ? Number(s.continuousAdjusted) : null;
                            const contBox = (label: string, value: string, sub: string, tone: string) => (
                              <div className={`border-2 rounded-2xl p-2.5 shadow-2xs flex flex-col justify-between ${tone}`}>
                                <div className="flex items-center justify-between gap-1 mb-1.5">
                                  <span className="text-[11px] font-black text-slate-800 leading-tight" style={{ fontFamily: "'Cairo', sans-serif" }}>{label}</span>
                                  <span className="flex items-center gap-0.5 shrink-0">
                                    <EyeToggle k="continuous" label="التقويم" />
                                    <span className="text-[10px] font-mono font-bold bg-white/80 text-slate-600 px-1 rounded whitespace-nowrap">/20</span>
                                  </span>
                                </div>
                                <div className="h-10 flex items-center justify-center rounded-xl bg-white/80 border border-white text-base sm:text-lg font-mono font-black text-slate-900">
                                  {value}
                                </div>
                                <div className="text-[10px] font-bold text-slate-600 text-center mt-1.5 leading-tight">{sub}</div>
                              </div>
                            );
                            return (
                              <Fragment key={colKey}>
                                {contBox(
                                  "التقويم الحقيقي",
                                  hidden.continuous ? HIDDEN_TEXT : real !== null ? String(real) : "—",
                                  "مجموع الخانات (مرجع محفوظ)",
                                  "border-emerald-300 bg-emerald-50"
                                )}
                                {contBox(
                                  "التقويم المعتمد",
                                  hidden.continuous ? HIDDEN_TEXT : approved !== null ? String(approved) : real !== null ? String(real) : "—",
                                  approved !== null
                                    ? (s.continuousRaiseMode ? raiseModeLabel(s.continuousRaiseMode) : "معتمد من الأستاذ") + " — يُرسل للإدارة"
                                    : "= الحقيقي (لم يُرفع)",
                                  approved !== null ? "border-amber-300 bg-amber-50" : "border-slate-200 bg-slate-50"
                                )}
                                {cellBox}
                              </Fragment>
                            );
                          })}
                        </div>

                        {/* حقل ملاحظات وتوجيهات الأستاذ الفردية لكل تلميذ */}
                        <div className="mt-3 p-3 bg-teal-50/70 rounded-2xl border border-teal-200 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-teal-950 flex items-center gap-1.5" style={{ fontFamily: "'Cairo', sans-serif" }}>
                              <Sparkles className="w-3.5 h-3.5 text-teal-700" />
                              <span>ملاحظة وتوجيه الأستاذ (تظهر للولي في كشف النقاط):</span>
                            </span>
                            <span className="text-[10px] text-teal-700 font-bold">حفظ فوري ⚡</span>
                          </div>

                          <input
                            type="text"
                            value={s.appreciation || ""}
                            onChange={(e) => handleCellChange(s.studentId, "appreciation" as any, e.target.value)}
                            onBlur={handleCellBlur}
                            placeholder="اكتب ملاحظة أو توجيهاً للتلميذ وولي أمره..."
                            className="w-full h-9 px-3 text-xs font-bold text-slate-800 bg-white border border-teal-200 rounded-xl focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none"
                            style={{ fontFamily: "'Cairo', sans-serif" }}
                          />

                          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                            <span className="text-[10px] text-slate-500 font-bold ml-1">توجيهات سريعة:</span>
                            {(QUICK_CHIPS_MAP.appreciation || []).map((chip) => (
                              <button
                                key={chip.label}
                                type="button"
                                onClick={() => handleCellChange(s.studentId, "appreciation" as any, chip.val)}
                                className={`px-2 py-1 rounded-lg border text-[10px] font-black transition cursor-pointer active:scale-95 shadow-2xs ${
                                  s.appreciation === chip.val
                                    ? "bg-teal-700 text-white border-teal-800"
                                    : "bg-white border-teal-200 hover:bg-teal-100 text-teal-900"
                                }`}
                              >
                                {chip.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* ─── جدول الإكسل المتكامل ─── */}
      {viewMode === "table" && (
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-0">
        {/* شريط أدوات التمرير والانتقال السريع بين أقسام الجدول */}
        <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-black text-slate-500 ml-1">انتقال سريع:</span>
            <button
              type="button"
              onClick={() => {
                if (tableScrollRef.current) {
                  tableScrollRef.current.scrollTo({ left: 0, behavior: "smooth" });
                }
              }}
              className="px-2.5 py-1 rounded-xl bg-white border border-emerald-300 hover:bg-emerald-50 text-emerald-950 font-bold text-xs transition cursor-pointer shadow-2xs flex items-center gap-1"
            >
              <span>📝 التقويم المستمر</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (tableScrollRef.current) {
                  tableScrollRef.current.scrollBy({ left: -450, behavior: "smooth" });
                }
              }}
              className="px-2.5 py-1 rounded-xl bg-white border border-blue-300 hover:bg-blue-50 text-blue-950 font-bold text-xs transition cursor-pointer shadow-2xs flex items-center gap-1"
            >
              <span>📊 الفرض والمراقبة</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (tableScrollRef.current) {
                  tableScrollRef.current.scrollBy({ left: -1000, behavior: "smooth" });
                }
              }}
              className="px-2.5 py-1 rounded-xl bg-white border border-amber-300 hover:bg-amber-50 text-amber-950 font-bold text-xs transition cursor-pointer shadow-2xs flex items-center gap-1"
            >
              <span>🏆 المعدل والملاحظات</span>
            </button>
          </div>

          <div className="flex items-center gap-1 text-slate-500">
            <span className="text-[11px] font-bold ml-1 hidden sm:inline">تمرير أفقي:</span>
            <button
              type="button"
              onClick={() => {
                if (tableScrollRef.current) {
                  tableScrollRef.current.scrollBy({ left: 200, behavior: "smooth" });
                }
              }}
              className="p-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition cursor-pointer shadow-2xs"
              title="تمرير لليمين"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (tableScrollRef.current) {
                  tableScrollRef.current.scrollBy({ left: -200, behavior: "smooth" });
                }
              }}
              className="p-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition cursor-pointer shadow-2xs"
              title="تمرير لليسار"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div ref={tableScrollRef} className="overflow-x-auto relative">
          <table className="w-full text-center text-xs border-collapse">
            {/* الرأس العلوي مع تصنيف الأعمدة */}
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-black border-b border-slate-200 text-[11px]">
                <th colSpan={3} className="py-2.5 px-2 border-l border-slate-200 bg-slate-100 sticky right-0 z-30 shadow-[-3px_0_4px_-1px_rgba(0,0,0,0.08)]">
                  بيانات التلميذ (مثبتة 📌)
                </th>
                <th colSpan={8} className="py-2.5 px-2 border-l border-emerald-200 bg-emerald-50/80 text-emerald-950 font-black">
                  📝 أعمدة التقويم المستمر (المجموع: 20 نقطة)
                </th>
                <th colSpan={5} className="py-2.5 px-2 bg-blue-50/80 text-blue-950 font-black">
                  📊 الفرض والاختبار والمعدل وملاحظة الأستاذ
                </th>
              </tr>
              <tr className="bg-slate-50 text-slate-700 font-black border-b border-slate-200 text-[11px]" style={{ fontFamily: "'Cairo', sans-serif" }}>
                <th className="py-2 px-1 w-8 sticky right-0 z-30 bg-slate-100">#</th>
                <th className="py-2 px-3 text-right min-w-[170px] font-black text-slate-900 sticky right-8 z-30 bg-slate-100 shadow-[-3px_0_4px_-1px_rgba(0,0,0,0.08)] border-l-2 border-slate-300">
                  اسم ولقب التلميذ
                </th>
                <th className="py-2 px-2 border-l border-slate-200 w-16">الفوج</th>

                {/* الأعمدة المرتبة ديناميكياً بحسب رغبة الأستاذ */}
                {columnOrder.map((colKey, colIdx) => {
                  const meta = COLUMN_DEFINITIONS[colKey];
                  if (!meta) return null;
                  const isInputCol = meta.category === "eval" || meta.category === "test" || meta.category === "exam";

                  return (
                    <th
                      key={colKey}
                      className={`py-2 px-1 w-16 ${meta.bgHeader}`}
                      title={meta.description}
                    >
                      <div className="flex flex-col items-center gap-0.5">
                        {/* أزرار تقديم وتأخير العمود */}
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => moveColumn(colKey, "prev")}
                            disabled={colIdx === 0}
                            className="p-0.5 rounded hover:bg-black/10 text-slate-500 hover:text-slate-900 disabled:opacity-20 cursor-pointer text-[10px] transition active:scale-90"
                            title="نقل العمود خطوة لليمين ◀"
                          >
                            ◀
                          </button>
                          <span className="leading-tight font-black select-none whitespace-nowrap text-[11px]">
                            {meta.title}
                          </span>
                          <button
                            type="button"
                            onClick={() => moveColumn(colKey, "next")}
                            disabled={colIdx === columnOrder.length - 1}
                            className="p-0.5 rounded hover:bg-black/10 text-slate-500 hover:text-slate-900 disabled:opacity-20 cursor-pointer text-[10px] transition active:scale-90"
                            title="نقل العمود خطوة لليسار ▶"
                          >
                            ▶
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          {privacyKeyOf(colKey) ? (
                            <EyeToggle k={privacyKeyOf(colKey)!} label={meta.title} />
                          ) : colKey === "continuousScore" ? (
                            <EyeToggle k="continuous" label="التقويم" />
                          ) : null}
                          <span className={`text-[10px] ${meta.textHeader} font-normal`}>
                            {meta.subTitle}
                          </span>
                          {isInputCol && (
                            <button
                              type="button"
                              onClick={() => handleBulkSetColumn(colKey as EvalColKey)}
                              className="px-1 py-0.2 rounded bg-slate-200/80 hover:bg-emerald-200 text-slate-800 hover:text-emerald-950 text-[9px] font-black cursor-pointer transition active:scale-95"
                              title="تعيين (-) للعمود كاملاً أو إرجاعه فارغاً"
                            >
                              - للكل
                            </button>
                          )}
                        </div>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            {/* الأسطر */}
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={16} className="py-12 text-center text-slate-400 font-sans">
                    جاري تحميل دفتر التنقيط...
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={16} className="py-12 text-center text-slate-400 font-sans">
                    لا يوجد تلاميذ في هذا الفوج. يرجى رفع ملف التلاميذ أولاً من صفحة التلاميذ!
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s, rowIdx) => {
                  return (
                    <tr key={s.studentId} className="group hover:bg-slate-50 transition">
                      <td className="py-1.5 px-1 text-slate-400 text-[11px] sticky right-0 z-20 bg-white group-hover:bg-slate-50">{rowIdx + 1}</td>
                      <td
                        className="py-1.5 px-3 text-right font-black text-slate-900 whitespace-nowrap text-xs sm:text-sm tracking-normal sticky right-8 z-20 bg-white group-hover:bg-slate-50 shadow-[-3px_0_4px_-1px_rgba(0,0,0,0.08)] border-l-2 border-slate-300"
                        style={{ fontFamily: "'Cairo', sans-serif" }}
                      >
                        {s.studentName}
                      </td>
                      <td className="py-1.5 px-2 border-l border-slate-200 font-sans text-[11px] text-slate-500">
                        <span
                          className={`px-1.5 py-0.5 rounded ${
                            s.groupName === "فوج 1" ? "bg-purple-50 text-purple-700" : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {s.groupName}
                        </span>
                      </td>

                      {/* عرض خلايا السطر بحسب ترتيب الأعمدة المختار من قبل الأستاذ */}
                      {columnOrder.map((colKey, colIdx) => {
                        const meta = COLUMN_DEFINITIONS[colKey];
                        if (!meta) return null;
                        const cellKey = `cell_${rowIdx}_${colIdx}`;

                        // عمود ملاحظات وتوجيهات الأستاذ للولي والتلميذ
                        if (colKey === "appreciation") {
                          const val = s.appreciation || "";
                          const chips = QUICK_CHIPS_MAP.appreciation || [];
                          return (
                            <td key={colKey} className="p-1 min-w-[240px] max-w-[320px] bg-teal-50/20 text-right border-l border-slate-200">
                              <div className="flex flex-col gap-1">
                                <input
                                  type="text"
                                  value={val}
                                  onChange={(e) => handleCellChange(s.studentId, "appreciation" as any, e.target.value)}
                                  onBlur={handleCellBlur}
                                  placeholder="ملاحظة للولي..."
                                  className="w-full h-8 px-2 text-xs font-bold text-slate-800 bg-white border border-teal-200 rounded-lg outline-none focus:ring-2 focus:ring-teal-500/30"
                                  style={{ fontFamily: "'Cairo', sans-serif" }}
                                />
                                <div className="flex items-center gap-1 overflow-x-auto py-0.5">
                                  {chips.map((chip) => (
                                    <button
                                      key={chip.label}
                                      type="button"
                                      onClick={() => handleCellChange(s.studentId, "appreciation" as any, chip.val)}
                                      className="px-1.5 py-0.5 rounded bg-teal-100/80 hover:bg-teal-200 text-teal-950 text-[9px] font-black whitespace-nowrap transition cursor-pointer active:scale-95 shadow-2xs"
                                      title={chip.val}
                                    >
                                      {chip.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </td>
                          );
                        }

                        // 1. أعمدة التقويم المستمر المفصلة القابلة للإدخال
                        if (meta.category === "eval") {
                          const val = (s as any)[colKey] ?? "";
                          const hide = isColHidden(colKey);
                          const isAbsent = !hide && val === "غ";
                          const isPending = !hide && (val === "—" || val === "-");

                          return (
                            <td key={colKey} className="p-0.5 bg-emerald-50/20 relative">
                              <MaskDots show={hide && val !== ""} className="text-xs" />
                              <input
                                ref={(el) => {
                                  inputRefs.current[cellKey] = el;
                                }}
                                type="text"
                                inputMode="decimal"
                                value={val}
                                onChange={(e) => handleCellChange(s.studentId, colKey as EvalColKey, e.target.value)}
                                onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                                onBlur={handleCellBlur}
                                style={hide ? MASKED_INPUT_STYLE : undefined}
                                className={`w-full h-8 text-center text-xs font-mono font-bold rounded-lg transition outline-none border focus:ring-2 focus:ring-emerald-500/30 ${
                                  isAbsent
                                    ? "bg-red-50 text-red-700 border-red-300 font-sans font-black"
                                    : isPending
                                    ? "bg-slate-100 text-slate-400 border-slate-200"
                                    : val !== "" && val !== undefined
                                    ? "bg-white text-slate-900 border-slate-200 font-black"
                                    : "bg-white/60 text-slate-400 border-transparent hover:border-slate-200 focus:bg-white"
                                }`}
                              />
                            </td>
                          );
                        }

                        // 2. علامة الفرض (20)
                        if (colKey === "test1Score") {
                          const val = s.test1Score ?? "";
                          const hide = isColHidden("test1Score");
                          const isAbsent = !hide && (val === "غ" || val === "غياب");
                          return (
                            <td key={colKey} className={`p-0.5 relative ${isAbsent ? "bg-red-50/80" : "bg-blue-50/20"}`}>
                              <input
                                ref={(el) => {
                                  inputRefs.current[cellKey] = el;
                                }}
                                type="text"
                                inputMode="decimal"
                                value={val}
                                onChange={(e) => handleCellChange(s.studentId, "test1Score", e.target.value)}
                                onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                                onBlur={handleCellBlur}
                                placeholder="الفرض"
                                style={hide ? MASKED_INPUT_STYLE : undefined}
                                className={`w-full h-8 text-center text-xs font-mono rounded-lg outline-none transition ${
                                  isAbsent
                                    ? "bg-red-100/90 text-red-700 border-2 border-red-400 font-sans font-black shadow-xs ring-1 ring-red-400"
                                    : val !== "" && val !== undefined
                                    ? "text-blue-950 bg-white border border-blue-200 font-black focus:ring-2 focus:ring-blue-500/30"
                                    : "text-blue-900/40 bg-white/70 border border-blue-100 hover:border-blue-300 focus:bg-white focus:ring-2 focus:ring-blue-500/30 font-medium"
                                }`}
                              />
                              <MaskDots show={hide && val !== ""} className="text-xs" />
                            </td>
                          );
                        }

                        // 3. علامة الاختبار (20)
                        if (colKey === "examScore") {
                          const val = s.examScore ?? "";
                          const hide = isColHidden("examScore");
                          const isAbsent = !hide && (val === "غ" || val === "غياب");
                          return (
                            <td key={colKey} className={`p-0.5 relative ${isAbsent ? "bg-red-50/80" : "bg-indigo-50/20"}`}>
                              <input
                                ref={(el) => {
                                  inputRefs.current[cellKey] = el;
                                }}
                                type="text"
                                inputMode="decimal"
                                value={val}
                                onChange={(e) => handleCellChange(s.studentId, "examScore", e.target.value)}
                                onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                                onBlur={handleCellBlur}
                                placeholder="اختبار"
                                style={hide ? MASKED_INPUT_STYLE : undefined}
                                className={`w-full h-8 text-center text-xs font-mono rounded-lg outline-none transition ${
                                  isAbsent
                                    ? "bg-red-100/90 text-red-700 border-2 border-red-400 font-sans font-black shadow-xs ring-1 ring-red-400"
                                    : val !== "" && val !== undefined
                                    ? "text-indigo-950 bg-white border border-indigo-200 font-black focus:ring-2 focus:ring-indigo-500/30"
                                    : "text-indigo-900/40 bg-white/70 border border-indigo-100 hover:border-indigo-300 focus:bg-white focus:ring-2 focus:ring-indigo-500/30 font-medium"
                                }`}
                              />
                              <MaskDots show={hide && val !== ""} className="text-xs" />
                            </td>
                          );
                        }

                        // 4. مجموع التقويم المحسوب آلياً (20)
                        if (colKey === "continuousScore") {
                          return (
                            <td key={colKey} className="py-1.5 px-2 border-l border-emerald-300 bg-emerald-100/70 text-emerald-950 font-black text-xs font-mono">
                              {hidden.continuous ? HIDDEN_TEXT : s.continuousScore !== "" ? s.continuousScore : <span className="text-slate-300">-</span>}
                              {(() => {
                                if (hidden.raise) return null;
                                const sg = suggestContinuous(s as any);
                                if (sg.suggested === null || (s.continuousAdjusted !== undefined && s.continuousAdjusted !== "")) return null;
                                return (
                                  <button
                                    type="button"
                                    onClick={() => approveContinuous(s, sg.suggested as number, sg.belowTen)}
                                    title={`${sg.reasonText} — اضغط للاعتماد أو التعديل`}
                                    className={`block mx-auto mt-0.5 px-1.5 py-0.5 rounded-md border text-[10px] font-black leading-none ${sg.belowTen ? "bg-red-50 border-red-300 text-red-700" : "bg-amber-50 border-amber-300 text-amber-800"}`}
                                  >
                                    ↑ {sg.suggested}
                                  </button>
                                );
                              })()}
                              {s.continuousAdjusted !== undefined && s.continuousAdjusted !== "" && <span className="mr-1 text-[9px] text-emerald-700" title={`تقويم معتمد بقرار الأستاذ${s.continuousRaiseMode ? " — " + raiseModeLabel(s.continuousRaiseMode) : ""}`}>✎</span>}
                              {!hidden.continuous && s.continuousAdjusted !== undefined && s.continuousAdjusted !== "" && (
                                <span className="block text-[9px] font-bold text-slate-500" title="التقويم الحقيقي (مجموع الخانات)">
                                  حقيقي {realContinuous(s as any) ?? "—"}
                                </span>
                              )}
                            </td>
                          );
                        }

                        // 5. المراقبة المستمرة = (الفرض + التقويم) / 2
                        if (colKey === "continuousMonitoring") {
                          const isAbsent = !hidden.continuousMonitoring && (s.continuousMonitoring === "غ" || s.continuousMonitoring === "غياب");
                          if (hidden.continuousMonitoring) {
                            return <td key={colKey} className="py-1.5 px-2 font-black text-xs bg-slate-100 text-slate-500">{HIDDEN_TEXT}</td>;
                          }
                          return (
                            <td key={colKey} className={`py-1.5 px-2 font-black text-xs font-mono ${isAbsent ? "bg-red-50 text-red-700" : "bg-blue-100/70 text-blue-950"}`}>
                              {isAbsent ? (
                                <span className="inline-block px-2 py-0.5 rounded-md bg-red-100 border border-red-300 text-red-700 font-sans font-black">غ</span>
                              ) : s.continuousMonitoring !== "" ? (
                                s.continuousMonitoring
                              ) : (
                                <span className="text-slate-300">-</span>
                              )}
                            </td>
                          );
                        }

                        // 6. المعدل الفصلي المحسوب تلقائياً
                        if (colKey === "termAverage") {
                          const isAbsent = !hidden.termAverage && (s.termAverage === "غ" || s.termAverage === "غياب");
                          if (hidden.termAverage) {
                            return <td key={colKey} className="py-1.5 px-2 font-black text-sm bg-slate-100 text-slate-500">{HIDDEN_TEXT}</td>;
                          }
                          return (
                            <td key={colKey} className={`py-1.5 px-2 font-black text-sm font-mono ${isAbsent ? "bg-red-50 text-red-700" : "bg-gradient-to-b from-amber-50 to-amber-100 text-amber-950"}`}>
                              {isAbsent ? (
                                <span className="inline-block px-2 py-0.5 rounded-md bg-red-100 border border-red-300 text-red-700 font-sans font-black text-xs">غ</span>
                              ) : s.termAverage !== "" ? (
                                s.termAverage
                              ) : (
                                <span className="text-slate-300 text-xs">-</span>
                              )}
                            </td>
                          );
                        }

                        return null;
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      </div>

      {/* ─── نافذة تخصيص وترتيب الأعمدة ─── */}
      {showColModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">تخصيص وترتيب أعمدة دفتر التنقيط</h3>
                  <p className="text-[11px] text-slate-500 font-bold">رتب الأعمدة حسب رغبتك باستخدام أزرار التقديم والتأخير</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowColModal(false)}
                className="w-7 h-7 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center text-xs font-black cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="overflow-y-auto py-3 space-y-1.5 flex-1 pr-1">
              {columnOrder.map((colKey, idx) => {
                const meta = COLUMN_DEFINITIONS[colKey];
                if (!meta) return null;
                const isCalc = meta.category === "calc";

                return (
                  <div
                    key={colKey}
                    className="flex items-center justify-between p-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 transition"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-slate-200 text-slate-700 font-mono text-xs font-black flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black text-slate-900">{meta.title}</span>
                          <span className="text-[10px] text-slate-500 font-normal">{meta.subTitle}</span>
                          {isCalc ? (
                            <span className="text-[9px] bg-amber-100 text-amber-900 font-bold px-1.5 py-0.2 rounded">محسوب آلياً</span>
                          ) : (
                            <span className="text-[9px] bg-emerald-100 text-emerald-900 font-bold px-1.5 py-0.2 rounded">إدخال يدوي</span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 font-bold line-clamp-1">{meta.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveColumn(colKey, "prev")}
                        disabled={idx === 0}
                        className="px-2 py-1 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 disabled:opacity-20 text-xs font-black cursor-pointer transition active:scale-95"
                        title="تقديم للأعلى"
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        onClick={() => moveColumn(colKey, "next")}
                        disabled={idx === columnOrder.length - 1}
                        className="px-2 py-1 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 disabled:opacity-20 text-xs font-black cursor-pointer transition active:scale-95"
                        title="تأخير للأسفل"
                      >
                        ▼
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={resetColumnOrder}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>استعادة الترتيب الافتراضي</span>
              </button>
              <button
                type="button"
                onClick={() => setShowColModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-black transition cursor-pointer active:scale-95"
              >
                تم واعتماد الترتيب ✓
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── نافذة كشف النقاط الرسمي للوزارة (A4 Landscape PDF) ─── */}
      {showMinistryModal && (
        <OfficialMinistryPdfModal
          isOpen={showMinistryModal}
          onClose={() => setShowMinistryModal(false)}
          classNameTitle={selectedClass}
          trimester={trimester}
          students={students}
          classes={CLASSES}
          loadClass={async (cls) => {
            const res = await fetch(`/api/grades?className=${encodeURIComponent(cls)}&trimester=${trimester}`);
            if (!res.ok) throw new Error("load");
            const data = await res.json();
            return mapGradeRows(data.students || [], cls);
          }}
        />
      )}
    </div>
  );
}