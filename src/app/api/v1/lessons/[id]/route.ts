import { NextRequest, NextResponse } from "next/server";
import { getLessonsData } from "@/lib/storage";
import { toPublicLesson } from "@/lib/lessonPublic";
import { V1_HEADERS } from "@/lib/apiV1";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const data = await getLessonsData();
    const lesson = data.lessons.find((l) => l.id === id);
    if (!lesson) return NextResponse.json({ error: "الدرس غير موجود" }, { status: 404, headers: V1_HEADERS });
    return NextResponse.json({ lesson: toPublicLesson(lesson) }, { headers: V1_HEADERS });
  } catch {
    return NextResponse.json({ error: "تعذر تحميل الدرس" }, { status: 500, headers: V1_HEADERS });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: V1_HEADERS });
}
