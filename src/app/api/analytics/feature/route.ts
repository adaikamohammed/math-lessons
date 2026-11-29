import { NextRequest, NextResponse } from "next/server";
import { getLessonsData } from "@/lib/storage";
import { LEGACY_FEATURE_BASELINE, realFeatureMetric } from "@/lib/types";

export const dynamic = "force-dynamic";

// عدّاد عام خفيف لخدمة واحدة (عدد المشاهدات والأجهزة فقط)
export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get("key") || "";
  if (!(key in LEGACY_FEATURE_BASELINE)) {
    return NextResponse.json({ error: "خدمة غير معروفة" }, { status: 400 });
  }
  try {
    const data = await getLessonsData();
    return NextResponse.json(realFeatureMetric(data.siteAnalytics, key), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ views: 0, uniqueDevicesCount: 0 }, { status: 500 });
  }
}
