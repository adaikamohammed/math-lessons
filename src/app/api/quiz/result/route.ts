import { NextRequest, NextResponse } from "next/server";
import { getLessonsData, saveLessonsData } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { applyQuizResults } from "@/lib/quiz";
import { getClientIp, isLimited, recordHit } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const WINDOW_MS = 10 * 60 * 1000;

// استقبال نتيجة محاولة اختبار قصير (مجهولة تماماً): عدّادات لكل سؤال فقط
export async function POST(req: NextRequest) {
  const key = `quizres:${getClientIp(req)}`;
  const limit = isLimited(key, 40, WINDOW_MS);
  if (limit.limited) {
    return NextResponse.json({ error: "طلبات كثيرة" }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } });
  }
  recordHit(key, WINDOW_MS);

  try {
    const body = await req.json();
    const lessonId = typeof body?.lessonId === "string" ? body.lessonId : "";
    if (!lessonId) return NextResponse.json({ error: "معرّف الدرس مطلوب" }, { status: 400 });

    const data = await getLessonsData();
    const lesson = data.lessons.find((l) => l.id === lessonId);
    if (!lesson?.quiz?.length) return NextResponse.json({ error: "لا يوجد اختبار لهذا الدرس" }, { status: 404 });

    data.siteAnalytics = data.siteAnalytics || { totalVisits: 0 };
    const all = data.siteAnalytics.quizStats || {};
    all[lessonId] = applyQuizResults(all[lessonId], lesson.quiz, body.results);
    data.siteAnalytics.quizStats = all;

    await saveLessonsData(data);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }
}

// إحصاءات الاختبار لدرس (للأستاذ فقط)
export async function GET(req: NextRequest) {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const lessonId = new URL(req.url).searchParams.get("lessonId") || "";
  const data = await getLessonsData();
  return NextResponse.json({ stats: data.siteAnalytics?.quizStats?.[lessonId] || {} });
}
