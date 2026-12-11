import { NextRequest, NextResponse } from "next/server";
import { getLessonsData, saveLessonsData } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { getGradesPortal, GRADES_PORTAL_MESSAGE_MAX } from "@/lib/gradesPortal";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_STORE = { "Cache-Control": "no-store, no-cache, must-revalidate" };

// حالة فضاء استعلام الأولياء (عام): مفتوح أم مغلق، مع ملاحظة الأستاذ
export async function GET() {
  try {
    const [data, isAdmin] = await Promise.all([getLessonsData(), verifyAdminSession()]);
    const p = getGradesPortal(data);
    return NextResponse.json(
      { open: p.open, message: p.message || "", showComparison: p.showComparison, updatedAt: p.updatedAt || null, isAdmin },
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
    // إن لم يُرسل الزر قيمة المقارنة نُبقي القيمة المحفوظة
    const showComparison =
      typeof body.showComparison === "boolean" ? body.showComparison : getGradesPortal(data).showComparison;
    data.gradesPortal = { open: body.open, message, showComparison, updatedAt: new Date().toISOString() };
    await saveLessonsData(data);

    return NextResponse.json({ success: true, ...data.gradesPortal }, { headers: NO_STORE });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "تعذر الحفظ" }, { status: 500 });
  }
}
