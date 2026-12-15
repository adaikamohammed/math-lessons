import { NextRequest, NextResponse } from "next/server";
import { getLessonsData, saveLessonsData } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { privacyOf } from "@/lib/privacy";

export const dynamic = "force-dynamic";

// إعدادات خصوصية الصفحات العامة (للأستاذ فقط)
export async function GET() {
  if (!(await verifyAdminSession())) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  const data = await getLessonsData();
  return NextResponse.json(privacyOf(data.publicPrivacy), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest) {
  if (!(await verifyAdminSession())) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }
  const data = await getLessonsData();
  const cur = privacyOf(data.publicPrivacy);
  data.publicPrivacy = {
    maskSummons: typeof body.maskSummons === "boolean" ? body.maskSummons : cur.maskSummons,
    maskHonors: typeof body.maskHonors === "boolean" ? body.maskHonors : cur.maskHonors,
    updatedAt: new Date().toISOString(),
  };
  await saveLessonsData(data);
  return NextResponse.json(data.publicPrivacy);
}
