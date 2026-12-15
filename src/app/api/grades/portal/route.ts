import { NextRequest, NextResponse } from "next/server";
import { getLessonsData, saveLessonsData } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { getGradesPortal, GRADES_PORTAL_MESSAGE_MAX } from "@/lib/gradesPortal";
import { getPublicStatsSettings } from "@/lib/publicStats";
import { countSentToday, parseServiceAccount, PUSH_LIMITS, sendPush, validatePush } from "@/lib/fcm";

type PushResult = { status: "sent" | "not_configured" | "limit" | "error"; message: string };

/** إشعار لتطبيق الهاتف عند فتح الفضاء. لا يُفشل الفتح أبداً: يعيد حالة الإرسال فقط */
async function notifyParents(notify: unknown): Promise<PushResult> {
  const sa = parseServiceAccount(process.env.FCM_SERVICE_ACCOUNT_JSON);
  if (!sa) return { status: "not_configured", message: "الإشعارات غير مُعدّة على الخادم، فلم يُرسل إشعار" };
  const n = (notify && typeof notify === "object" ? notify : {}) as Record<string, unknown>;
  const v = validatePush({ title: n.title, body: n.body, audience: "all", route: "/grades" });
  if (!v.ok) return { status: "error", message: v.error };

  const data = await getLessonsData();
  const log = data.pushLog || [];
  if (countSentToday(log) >= PUSH_LIMITS.maxPerDay) {
    return { status: "limit", message: `لم يُرسل الإشعار: بلغت الحد اليومي (${PUSH_LIMITS.maxPerDay})` };
  }
  try {
    await sendPush(sa, v.value);
  } catch (e) {
    return { status: "error", message: e instanceof Error ? e.message : "تعذر إرسال الإشعار" };
  }
  data.pushLog = [{ id: `push_${Date.now()}`, title: v.value.title, audience: v.value.audience, sentAt: new Date().toISOString() }, ...log].slice(0, 50);
  await saveLessonsData(data);
  return { status: "sent", message: "📲 أُرسل إشعار لتطبيق الهاتف" };
}

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_STORE = { "Cache-Control": "no-store, no-cache, must-revalidate" };

// حالة فضاء استعلام الأولياء (عام): مفتوح أم مغلق، مع ملاحظة الأستاذ
export async function GET() {
  try {
    const [data, isAdmin] = await Promise.all([getLessonsData(), verifyAdminSession()]);
    const p = getGradesPortal(data);
    return NextResponse.json(
      {
        open: p.open,
        message: p.message || "",
        showComparison: p.showComparison,
        updatedAt: p.updatedAt || null,
        // صفحة مستوى الأفواج العامة منشورة؟ (لإظهار رابطها للأولياء)
        statsOpen: getPublicStatsSettings(data).open,
        isAdmin,
        // للأستاذ فقط: هل يمكن إرسال إشعار عند الفتح
        ...(isAdmin ? { pushConfigured: parseServiceAccount(process.env.FCM_SERVICE_ACCOUNT_JSON) !== null } : {}),
      },
      { headers: NO_STORE }
    );
  } catch {
    // عند تعذر القراءة لا نغلق الفضاء خطأً
    return NextResponse.json(
      { open: true, message: "", showComparison: false, updatedAt: null, isAdmin: false },
      { headers: NO_STORE }
    );
  }
}

// فتح/غلق الفضاء وكتابة الملاحظة (للأستاذ فقط)
export async function POST(req: NextRequest) {
  const isAuth = await verifyAdminSession();
  if (!isAuth) {
    return NextResponse.json({ error: "غير مصرح لك - يرجى تسجيل الدخول كأستاذ" }, { status: 401 });
  }

  try {
    const body = await req.json();
    if (typeof body?.open !== "boolean") {
      return NextResponse.json({ error: "قيمة الحالة غير صالحة" }, { status: 400 });
    }
    if (body.showComparison !== undefined && typeof body.showComparison !== "boolean") {
      return NextResponse.json({ error: "قيمة إظهار المقارنة غير صالحة" }, { status: 400 });
    }
    const message = String(body.message ?? "").trim().slice(0, GRADES_PORTAL_MESSAGE_MAX);

    const data = await getLessonsData();
    const wasOpen = getGradesPortal(data).open;
    // إن لم يُرسل الزر قيمة المقارنة نُبقي القيمة المحفوظة
    const showComparison =
      typeof body.showComparison === "boolean" ? body.showComparison : getGradesPortal(data).showComparison;
    data.gradesPortal = { open: body.open, message, showComparison, updatedAt: new Date().toISOString() };
    await saveLessonsData(data);
    const portal = { ...data.gradesPortal };

    // إشعار الأولياء: فقط عند الانتقال من مغلق إلى مفتوح وإذا طلبه الأستاذ
    const push = body.open && !wasOpen && body.notify ? await notifyParents(body.notify) : null;

    return NextResponse.json({ success: true, ...portal, push }, { headers: NO_STORE });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "تعذر الحفظ" }, { status: 500 });
  }
}
