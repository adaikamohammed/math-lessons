import { NextRequest, NextResponse } from "next/server";
import { getLessonsData } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { summarizeViews } from "@/lib/gradesViews";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// عدّاد اطلاع الأولياء على كشف النقاط (للأستاذ فقط، أرقام مجمّعة بلا أسماء)
export async function GET(req: NextRequest) {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const t = Number(new URL(req.url).searchParams.get("trimester") || 1);
  const trimester = t === 2 || t === 3 ? t : 1;
  const data = await getLessonsData();
  const sizes: Record<string, number> = {};
  for (const s of data.studentRoster || []) {
    const c = (s.className || "").replace(/\s+/g, "");
    if (c) sizes[c] = (sizes[c] || 0) + 1;
  }
  return NextResponse.json(summarizeViews(data.gradesViews, trimester, sizes), {
    headers: { "Cache-Control": "no-store" },
  });
}
