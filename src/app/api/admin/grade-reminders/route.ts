import { NextResponse } from "next/server";
import { getLessonsData } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { pendingGradeEntries } from "@/lib/gradeReminders";

export const dynamic = "force-dynamic";

/** فروض/اختبارات مضى موعدها ولم تُدخل علاماتها بعد (للأستاذ فقط، بلا أسماء) */
export async function GET() {
  if (!(await verifyAdminSession())) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  const data = await getLessonsData();
  // اليوم بتوقيت الجزائر (UTC+1)
  const today = new Date(Date.now() + 3600000).toISOString().slice(0, 10);
  return NextResponse.json(
    { pending: pendingGradeEntries(data.announcements || [], data.gradebookRecords || [], today) },
    { headers: { "Cache-Control": "no-store" } }
  );
}
