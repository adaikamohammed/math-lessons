import { NextRequest, NextResponse, after } from "next/server";
import { getLessonsData, saveLessonsData } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { cleanDeviceId, deviceHash, recordView } from "@/lib/gradesViews";
import { getClientIp, isLimited, recordHit } from "@/lib/rateLimit";
import { getGradesPortal, closedMessage } from "@/lib/gradesPortal";
import { parentComparison } from "@/lib/gradeComparison";
import { parentSafeGrade } from "@/lib/gradeCalc";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// تنظيف وتوحيد تاريخ الميلاد للمقارنة الآمنة (يدعم YYYY-MM-DD و DD/MM/YYYY و DD-MM-YYYY)
function normalizeBirthDate(raw?: string): string {
  if (!raw) return "";
  const cleaned = raw.trim().replace(/\s+/g, "");
  
  // صيغة YYYY-MM-DD
  const isoMatch = cleaned.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (isoMatch) {
    const [_, y, m, d] = isoMatch;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  // صيغة DD/MM/YYYY
  const dmMatch = cleaned.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmMatch) {
    const [_, d, m, y] = dmMatch;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  // صيغة 8 أرقام متصلة DDMMYYYY (مثال: 30092012)
  const raw8Match = cleaned.match(/^(\d{2})(\d{2})(\d{4})$/);
  if (raw8Match) {
    const [_, d, m, y] = raw8Match;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  // صيغة 8 أرقام متصلة YYYYMMDD (مثال: 20120930)
  const rawIso8Match = cleaned.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (rawIso8Match) {
    const [_, y, m, d] = rawIso8Match;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  return cleaned;
}

// تنظيف وتوحيد الأسماء العربية للمقارنة
function normalizeArabic(text?: string): string {
  if (!text) return "";
  return text
    .trim()
    .replace(/[\u064B-\u0652\u0640]/g, "") // التشكيل والتطويل
    .replace(/[إأآا]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function normalizeClass(cls?: string): string {
  if (!cls) return "";
  return cls.replace(/\s+/g, "").trim();
}

export async function POST(req: NextRequest) {
  // حد معدل لمنع تخمين تواريخ الميلاد
  const rlKey = `lookup:${getClientIp(req)}`;
  const rl = isLimited(rlKey, 15, 10 * 60 * 1000);
  if (rl.limited) {
    return NextResponse.json(
      { error: "محاولات بحث كثيرة. يرجى المحاولة بعد قليل." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }
  recordHit(rlKey, 10 * 60 * 1000);

  try {
    const body = await req.json();
    const { className, studentName, studentId, birthDate, trimester = 1, deviceId } = body;

    if (!birthDate) {
      return NextResponse.json(
        { error: "يرجى كتابة تاريخ الميلاد الخاص بالتلميذ" },
        { status: 400 }
      );
    }

    if (!className) {
      return NextResponse.json(
        { error: "يرجى اختيار القسم أو الفوج (مثلاً: 1م1، 1م2، 1م3، 2م3)" },
        { status: 400 }
      );
    }

    const data = await getLessonsData();
    // الفضاء مغلق من طرف الأستاذ: نرد بملاحظته على الجميع (حتى الأستاذ المسجّل)
    if (!getGradesPortal(data).open) {
      return NextResponse.json(
        { error: closedMessage(data), closed: true },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
    const roster = data.studentRoster || [];
    const gradeRecords = data.gradebookRecords || [];

    const normBirth = normalizeBirthDate(birthDate);
    const normCls = normalizeClass(className);
    const normName = normalizeArabic(studentName);

    // البحث عن التلميذ في القائمة
    const student = roster.find((s) => {
      const matchCls = normalizeClass(s.className) === normCls;
      if (!matchCls) return false;

      if (studentId && s.id === studentId) return true;
      if (normName && normalizeArabic(s.studentName) === normName) return true;
      return false;
    });

    if (!student) {
      return NextResponse.json(
        { error: "لم يتم العثور على اسم التلميذ في هذا القسم. يرجى التأكد من اختيار الاسم الصحيح." },
        { status: 404 }
      );
    }

    // التحقق السري من تاريخ الميلاد
    const expectedBirth = normalizeBirthDate(student.birthDate);
    if (!expectedBirth) {
      return NextResponse.json(
        { error: "لم يتم تسجيل تاريخ الميلاد لهذا التلميذ في النظام بعد. يرجى التواصل مع الأستاذ لتسجيله." },
        { status: 403 }
      );
    }

    if (normBirth !== expectedBirth) {
      return NextResponse.json(
        { error: "تاريخ الميلاد المدخل غير مطابق لبيانات التلميذ. يرجى التأكد من اليوم والشهر والسنة بدقة (مثال: 15/03/2013)." },
        { status: 401 }
      );
    }

    // استخراج نقاط التلميذ من سجل التنقيط
    const studentGrades = gradeRecords.filter(
      (g) => g.studentId === student.id || normalizeArabic(g.studentName) === normName
    );

    // البحث عن نقطة الفصل المطلوب
    const currentGrade = studentGrades.find((g) => g.trimester === Number(trimester)) || null;

    // حساب إحصائيات الفوج للمقارنة البناءة (أعلى معدل، معدل الفوج، أدنى معدل)
    const classGrades = gradeRecords.filter(
      (g) => normalizeClass(g.className) === normCls && g.trimester === Number(trimester)
    );

    let highestAvg: number | null = null;
    let lowestAvg: number | null = null;
    let classAvg: number | null = null;

    const validAverages = classGrades
      .map((g) => {
        const val = g.termAverage;
        if (val === "" || val === undefined || val === null || val === "غ" || val === "غياب" || val === "-" || val === "—") return null;
        const n = typeof val === "number" ? val : parseFloat(String(val).replace(/[,،]/g, "."));
        return isNaN(n) ? null : n;
      })
      .filter((avg): avg is number => avg !== null);

    if (validAverages.length > 0) {
      highestAvg = Math.max(...validAverages);
      lowestAvg = Math.min(...validAverages);
      classAvg = Number((validAverages.reduce((a, b) => a + b, 0) / validAverages.length).toFixed(2));
    }

    // عدّاد الاطلاع (بلا أسماء): بعد إرسال الرد حتى لا يتأخر الولي. لا نعدّ الأستاذ المسجّل.
    const source = req.nextUrl.pathname.includes("/api/v1/") ? "app" : "web";
    const rawDevice =
      cleanDeviceId(deviceId) ?? `${getClientIp(req)}|${req.headers.get("user-agent") || ""}`;
    const isTeacher = await verifyAdminSession().catch(() => false);
    after(async () => {
      try {
        if (isTeacher) return;
        const fresh = await getLessonsData();
        const added = recordView(fresh, {
          trimester: Number(trimester),
          className: student.className,
          studentId: student.id,
          device: deviceHash(rawDevice, process.env.ADMIN_PASSWORD || ""),
          source,
        });
        if (added) await saveLessonsData(fresh);
      } catch (e) {
        console.warn("[GradesViews] could not record view:", e);
      }
    });

    // مقارنة الفرض ↔ الاختبار: تُرسل فقط إذا أظهرها الأستاذ (لا تصل للهاتف أو المتصفح قبل ذلك)
    const comparison = getGradesPortal(data).showComparison
      ? parentComparison(currentGrade, classGrades)
      : null;

    return NextResponse.json({
      success: true,
      comparison,
      student: {
        id: student.id,
        studentName: student.studentName,
        className: student.className,
        groupName: student.groupName,
        gender: student.gender,
      },
      trimester: Number(trimester),
      // التقويم المرفوع: يرى الولي المعتمد فقط، دون الخانات أو القيمة الحقيقية
      grade: parentSafeGrade(currentGrade),
      allTrimesters: studentGrades.map((g) => parentSafeGrade(g)),
      stats: {
        totalStudents: classGrades.length,
        highestAvg,
        lowestAvg,
        classAvg,
      },
      schoolInfo: {
        schoolName: "متوسطة المجاهد باهي علي",
        teacherName: "الأستاذ محمد عدايكة",
        subjectName: "مادة الرياضيات",
      },
    });
  } catch (err: any) {
    console.error("Grades lookup error:", err);
    return NextResponse.json(
      { error: "حدث خطأ أثناء معالجة طلب الاستعلام. يرجى المحاولة لاحقاً." },
      { status: 500 }
    );
  }
}

// جلب قائمة أسماء تلاميذ الفوج للبحث والاقتراح في واجهة الاستعلام (بدون بيانات حساسة)
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const className = searchParams.get("className") || "";
    const normCls = normalizeClass(className);

    // لا نكشف قائمة التلاميذ كاملة للعموم: اقتراحات فقط بعد كتابة 3 أحرف على الأقل، وبحد أقصى 6 أسماء
    const rl = isLimited(`suggest:${getClientIp(req)}`, 90, 10 * 60 * 1000);
    if (rl.limited) {
      return NextResponse.json(
        { error: "طلبات كثيرة. حاول بعد قليل." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }
    recordHit(`suggest:${getClientIp(req)}`, 10 * 60 * 1000);

    const q = normalizeArabic(searchParams.get("q") || "");
    if (q.length < 3) {
      return NextResponse.json(
        { success: true, students: [], count: 0 },
        { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
      );
    }

    const data = await getLessonsData();
    // الفضاء مغلق من طرف الأستاذ: نرد بملاحظته على الجميع (حتى الأستاذ المسجّل)
    if (!getGradesPortal(data).open) {
      return NextResponse.json(
        { error: closedMessage(data), closed: true },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
    const roster = data.studentRoster || [];

    const students = normCls
      ? roster.filter((s) => normalizeClass(s.className) === normCls)
      : roster;

    const names = students
      .map((s) => s.studentName)
      // كل كلمة مكتوبة يجب أن تظهر في الاسم، بأي ترتيب (اللقب قبل الاسم أو العكس)
      .filter((name) => {
        if (!name) return false;
        const n = normalizeArabic(name);
        return q.split(" ").filter(Boolean).every((w) => n.includes(w));
      })
      .sort((a, b) => a.localeCompare(b, "ar"))
      .slice(0, 6);

    return NextResponse.json(
      {
        success: true,
        students: names,
        count: names.length,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (err: any) {
    console.error("Fetch lookup students error:", err);
    return NextResponse.json(
      { error: "تعذر جلب قائمة الأسماء" },
      { status: 500 }
    );
  }
}
