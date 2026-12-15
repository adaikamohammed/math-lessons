import { NextRequest, NextResponse } from "next/server";
import { getLessonsData, saveLessonsData } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { normClass, sanitizeRemedial } from "@/lib/remedial";

export const dynamic = "force-dynamic";

// حصص المعالجة وحضورها (للأستاذ فقط)
export async function GET() {
  if (!(await verifyAdminSession())) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  const data = await getLessonsData();
  const roster = (data.studentRoster || []).map((s) => ({ id: s.id, studentName: s.studentName, className: normClass(s.className) }));
  return NextResponse.json({ sessions: data.remedialSessions || [], roster }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(req: NextRequest) {
  if (!(await verifyAdminSession())) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  let body: { sessions?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }
  const sessions = sanitizeRemedial(body.sessions);
  if (!sessions) return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  const data = await getLessonsData();
  data.remedialSessions = sessions;
  await saveLessonsData(data);
  return NextResponse.json({ sessions });
}
