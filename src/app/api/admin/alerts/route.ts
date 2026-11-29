import { NextResponse } from "next/server";
import { getLessonsData } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { ALERT_THRESHOLDS, computeAlerts } from "@/lib/alerts";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// تلاميذ قد يحتاجون متابعة (للأستاذ فقط)
export async function GET() {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const data = await getLessonsData();
  return NextResponse.json({ alerts: computeAlerts(data), thresholds: ALERT_THRESHOLDS });
}
