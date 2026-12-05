import { NextRequest, NextResponse } from "next/server";
import { getLessonsData, saveLessonsData } from "@/lib/storage";
import { applyRating, isValidDeviceId, parseStars, summarizeRatings } from "@/lib/rating";
import { getClientIp, isLimited, recordHit } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const WINDOW_MS = 10 * 60 * 1000;
const noStore = { "Cache-Control": "no-store" };

// ملخص تقييم درس (عام) + تقييم هذا الجهاز إن أُرسل معرّفه
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const device = new URL(req.url).searchParams.get("device") || "";
  const data = await getLessonsData();
  const map = data.siteAnalytics?.ratings?.[id];
  const summary = summarizeRatings(map);
  const mine = isValidDeviceId(device) ? map?.[device] ?? 0 : 0;
  return NextResponse.json({ ...summary, mine }, { headers: noStore });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const key = `rate:${getClientIp(req)}`;
  const limit = isLimited(key, 30, WINDOW_MS);
  if (limit.limited) {
    return NextResponse.json({ error: "طلبات كثيرة" }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } });
  }
  recordHit(key, WINDOW_MS);

  try {
    const { id } = await params;
    const body = await req.json();
    const stars = parseStars(body?.stars);
    if (!stars || !isValidDeviceId(body?.deviceId)) {
      return NextResponse.json({ error: "تقييم غير صالح" }, { status: 400 });
    }
    const data = await getLessonsData();
    if (!data.lessons.some((l) => l.id === id)) {
      return NextResponse.json({ error: "الدرس غير موجود" }, { status: 404 });
    }
    data.siteAnalytics = data.siteAnalytics || { totalVisits: 0 };
    const all = data.siteAnalytics.ratings || {};
    all[id] = applyRating(all[id], body.deviceId, stars);
    data.siteAnalytics.ratings = all;
    await saveLessonsData(data);
    return NextResponse.json({ ...summarizeRatings(all[id]), mine: stars }, { headers: noStore });
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }
}
