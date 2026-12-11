import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/storage";
import { pruneOldBackups, writeDailyBackup } from "@/lib/privateStore";
import { verifyAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// نسخة احتياطية يومية لحالة المنصة (الدروس، التلاميذ، النقاط...) داخل السلة الخاصة في Supabase.
// (تُؤخذ أيضاً نسخة تلقائية قبل أول حفظ في اليوم، انظر ensureDailyBackup)
// تُستدعى من Vercel Cron (برأس Authorization: Bearer CRON_SECRET) أو من الأستاذ بعد تسجيل الدخول.
async function isAuthorized(req: NextRequest): Promise<boolean> {
  const secret = process.env.CRON_SECRET;
  const header = req.headers.get("authorization");
  if (secret && header === `Bearer ${secret}`) return true;
  return verifyAdminSession();
}

export async function GET(req: NextRequest) {
  if (!(await isAuthorized(req))) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase غير مهيأ" }, { status: 503 });
  }

  // نقرأ الجدول مباشرة (وليس النسخة المضمّنة) حتى لا نحفظ بيانات قديمة بالخطأ
  const res = await writeDailyBackup(supabase, true);
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: 502 });
  const removed = await pruneOldBackups(supabase);

  return NextResponse.json({
    success: true,
    path: res.path,
    lessons: res.lessons,
    students: res.students,
    stateUpdatedAt: res.stateUpdatedAt,
    removedOld: removed,
  });
}
