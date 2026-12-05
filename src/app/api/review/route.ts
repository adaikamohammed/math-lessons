import { NextRequest, NextResponse } from "next/server";
import { getLessonsData, saveLessonsData } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { REVIEW_LIMITS, sanitizeReview } from "@/lib/examReview";

export const dynamic = "force-dynamic";
export const revalidate = 0;
const noStore = { "Cache-Control": "no-store, no-cache, must-revalidate" };

// قوائم المراجعة: للعموم النشطة فقط، وللأستاذ الكل (?all=1) — مع بيانات مختصرة عن الدروس المشار إليها
export async function GET(req: NextRequest) {
  const wantAll = new URL(req.url).searchParams.get("all") === "1" && (await verifyAdminSession());
  const data = await getLessonsData();
  const reviews = (data.examReviews || [])
    .filter((r) => wantAll || r.active !== false)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const ids = new Set(reviews.flatMap((r) => r.items.map((i) => i.lessonId)));
  const lessons: Record<string, { title: string; type: string; level: number; hasQuiz: boolean }> = {};
  for (const l of data.lessons) {
    if (ids.has(l.id)) lessons[l.id] = { title: l.title, type: l.type || "lessons", level: l.level, hasQuiz: !!l.quiz?.length };
  }
  return NextResponse.json({ reviews, lessons }, { headers: noStore });
}

// إنشاء أو تعديل (يُعدَّل إن وُجد id) — للأستاذ فقط
export async function PUT(req: NextRequest) {
  if (!(await verifyAdminSession())) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  try {
    const body = await req.json();
    const data = await getLessonsData();
    const list = data.examReviews || [];
    const existing = typeof body?.id === "string" ? list.find((r) => r.id === body.id) : undefined;
    if (!existing && list.length >= REVIEW_LIMITS.reviews) {
      return NextResponse.json({ error: `الحد الأقصى ${REVIEW_LIMITS.reviews} قائمة، احذف قديمة أولاً` }, { status: 400 });
    }
    const review = sanitizeReview(body, existing, new Set(data.lessons.map((l) => l.id)));
    if (!review) return NextResponse.json({ error: "العنوان مطلوب واختر درساً واحداً على الأقل" }, { status: 400 });
    data.examReviews = existing ? list.map((r) => (r.id === existing.id ? review : r)) : [review, ...list];
    await saveLessonsData(data);
    return NextResponse.json({ success: true, review });
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await verifyAdminSession())) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id") || "";
  const data = await getLessonsData();
  const list = data.examReviews || [];
  if (!list.some((r) => r.id === id)) return NextResponse.json({ error: "غير موجودة" }, { status: 404 });
  data.examReviews = list.filter((r) => r.id !== id);
  await saveLessonsData(data);
  return NextResponse.json({ success: true });
}
