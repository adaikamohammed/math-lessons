import { NextRequest, NextResponse } from "next/server";
import { getLessonsData, saveLessonsData } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { buildPublicStats, getPublicStatsSettings } from "@/lib/publicStats";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_STORE = { "Cache-Control": "no-store, no-cache, must-revalidate" };

/**
 * مستوى الأفواج (عام): أرقام مجمّعة فقط، ولا شيء عن أي تلميذ.
 * مغلقة افتراضياً؛ الأستاذ يراها دائماً للمعاينة.
 */
export async function GET(req: NextRequest) {
  try {
    const [data, isAdmin] = await Promise.all([getLessonsData(), verifyAdminSession()]);
    const s = getPublicStatsSettings(data);
    if (!s.open && !isAdmin) {
      return NextResponse.json({ open: false, isAdmin: false }, { headers: NO_STORE });
    }
    // الأستاذ يستطيع معاينة فصل آخر؛ العامة ترى الفصل الذي اختاره فقط
    const asked = Number(new URL(req.url).searchParams.get("trimester"));
    const trimester = isAdmin && (asked === 1 || asked === 2 || asked === 3) ? asked : s.trimester;
    return NextResponse.json(
      { open: s.open, isAdmin, publishedTrimester: s.trimester, updatedAt: s.updatedAt || null, stats: buildPublicStats(data, trimester) },
      { headers: NO_STORE }
    );
  } catch {
    return NextResponse.json({ open: false, isAdmin: false }, { headers: NO_STORE });
  }
}

// فتح/غلق الصفحة واختيار الفصل المنشور (للأستاذ فقط)
export async function POST(req: NextRequest) {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ error: "غير مصرح لك - يرجى تسجيل الدخول كأستاذ" }, { status: 401 });
  }
  let body: { open?: unknown; trimester?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }
  if (typeof body.open !== "boolean") {
    return NextResponse.json({ error: "قيمة الحالة غير صالحة" }, { status: 400 });
  }
  const t = body.trimester;
  if (t !== undefined && t !== 1 && t !== 2 && t !== 3) {
    return NextResponse.json({ error: "الفصل غير صالح" }, { status: 400 });
  }
  try {
    const data = await getLessonsData();
    const current = getPublicStatsSettings(data);
    data.publicStats = {
      open: body.open,
      trimester: (t as 1 | 2 | 3 | undefined) ?? current.trimester,
      updatedAt: new Date().toISOString(),
    };
    await saveLessonsData(data);
    return NextResponse.json({ success: true, ...data.publicStats }, { headers: NO_STORE });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "تعذر الحفظ" }, { status: 500 });
  }
}
