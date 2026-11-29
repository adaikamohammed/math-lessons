import { NextRequest, NextResponse } from "next/server";
import { getLessonsData } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { buildMonthlyReport, MONTH_RE } from "@/lib/report";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// التقرير الشهري (للأستاذ فقط): ?month=YYYY-MM، الافتراضي الشهر الحالي
export async function GET(req: NextRequest) {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const now = new Date();
  const fallback = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const month = new URL(req.url).searchParams.get("month") || fallback;
  if (!MONTH_RE.test(month)) {
    return NextResponse.json({ error: "صيغة الشهر غير صالحة (YYYY-MM)" }, { status: 400 });
  }
  const data = await getLessonsData();
  return NextResponse.json({ report: buildMonthlyReport(data, month) });
}
