import { NextRequest, NextResponse } from "next/server";
import { getLessonsData } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { buildDaysReport } from "@/lib/dayStats";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// إحصائيات الأيام (للأستاذ فقط): ?days=30&date=YYYY-MM-DD
export async function GET(req: NextRequest) {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const url = new URL(req.url);
  const n = Math.min(365, Math.max(1, parseInt(url.searchParams.get("days") || "30", 10) || 30));
  const data = await getLessonsData();
  const report = buildDaysReport(data.siteAnalytics, new Date(), n, url.searchParams.get("date") || undefined);

  // أسماء مقروءة للمسارات (عناوين الدروس بدل المعرّفات)
  const titles = new Map(data.lessons.map((l) => [l.id, l.title]));
  const labels: Record<string, string> = {};
  const addLabel = (p: string) => {
    if (labels[p]) return;
    if (p.startsWith("/lesson/")) {
      let id = p.slice(8);
      try { id = decodeURIComponent(id); } catch { /* keep raw */ }
      labels[p] = titles.get(id) ? `درس: ${titles.get(id)}` : "درس";
    } else if (p === "/") labels[p] = "الرئيسية";
    else if (p === "/year/1") labels[p] = "السنة الأولى";
    else if (p === "/year/2") labels[p] = "السنة الثانية";
    else labels[p] = p;
  };
  for (const p of report.selected.pages) addLabel(p.path);
  for (const f of report.selected.flows) { addLabel(f.from); addLabel(f.to); }

  return NextResponse.json({ ...report, labels }, { headers: { "Cache-Control": "no-store" } });
}
