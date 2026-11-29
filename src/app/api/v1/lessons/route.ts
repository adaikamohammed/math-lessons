import { NextResponse } from "next/server";
import { getLessonsData } from "@/lib/storage";
import { toLessonIndexItem, V1_HEADERS } from "@/lib/apiV1";

export const dynamic = "force-dynamic";

// فهرس الدروس الخفيف لتطبيق الهاتف (التفاصيل والصور عبر /api/v1/lessons/{id})
export async function GET() {
  try {
    const data = await getLessonsData();
    return NextResponse.json({ lessons: data.lessons.map(toLessonIndexItem) }, { headers: V1_HEADERS });
  } catch {
    return NextResponse.json({ error: "تعذر تحميل الدروس" }, { status: 500, headers: V1_HEADERS });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: V1_HEADERS });
}
