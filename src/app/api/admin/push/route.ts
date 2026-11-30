import { NextRequest, NextResponse } from "next/server";
import { getLessonsData, saveLessonsData } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { countSentToday, parseServiceAccount, PUSH_LIMITS, sendPush, validatePush } from "@/lib/fcm";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// إشعارات تطبيق الهاتف (للأستاذ فقط)
export async function GET() {
  if (!(await verifyAdminSession())) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  const data = await getLessonsData();
  const log = data.pushLog || [];
  return NextResponse.json({
    configured: parseServiceAccount(process.env.FCM_SERVICE_ACCOUNT_JSON) !== null,
    sentToday: countSentToday(log),
    maxPerDay: PUSH_LIMITS.maxPerDay,
    log: log.slice(0, 10),
  });
}

export async function POST(req: NextRequest) {
  if (!(await verifyAdminSession())) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });

  const sa = parseServiceAccount(process.env.FCM_SERVICE_ACCOUNT_JSON);
  if (!sa) {
    return NextResponse.json({ error: "الإشعارات غير مُعدّة بعد على الخادم (FCM_SERVICE_ACCOUNT_JSON)" }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }
  const v = validatePush(body);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });

  const data = await getLessonsData();
  const log = data.pushLog || [];
  if (countSentToday(log) >= PUSH_LIMITS.maxPerDay) {
    return NextResponse.json({ error: `بلغتَ الحد اليومي (${PUSH_LIMITS.maxPerDay} إشعارات). حتى لا يملّ التلاميذ.` }, { status: 429 });
  }

  try {
    await sendPush(sa, v.value);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "تعذر الإرسال" }, { status: 502 });
  }

  const entry = { id: `push_${Date.now()}`, title: v.value.title, audience: v.value.audience, sentAt: new Date().toISOString() };
  data.pushLog = [entry, ...log].slice(0, 50);
  await saveLessonsData(data);
  return NextResponse.json({ success: true, sentToday: countSentToday(data.pushLog), maxPerDay: PUSH_LIMITS.maxPerDay });
}
