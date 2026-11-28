import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const BUCKET_NAME = "math-assets";
const BACKUP_PREFIX = "backups";
const KEEP_DAYS = 30;

// نسخة احتياطية يومية لحالة المنصة (الدروس، التلاميذ، النقاط...) داخل سلة Supabase.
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

  // نقرأ الجدول مباشرة (وليس النسخة الاحتياطية المضمّنة) حتى لا نحفظ بيانات قديمة بالخطأ
  const { data: row, error: readError } = await supabase
    .from("math_platform_store")
    .select("data, updated_at")
    .eq("id", "platform_state")
    .single();

  if (readError || !row?.data || !Array.isArray(row.data.lessons)) {
    return NextResponse.json({ error: "تعذرت قراءة حالة المنصة من قاعدة البيانات" }, { status: 502 });
  }

  const day = new Date().toISOString().slice(0, 10);
  const path = `${BACKUP_PREFIX}/platform_state_${day}.json`;
  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(path, Buffer.from(JSON.stringify(row.data), "utf-8"), {
      contentType: "application/json",
      upsert: true,
    });

  if (uploadError) {
    return NextResponse.json({ error: "فشل رفع النسخة الاحتياطية: " + uploadError.message }, { status: 502 });
  }

  // حذف النسخ الأقدم من 30 يوماً
  let removed = 0;
  const { data: files } = await supabase.storage.from(BUCKET_NAME).list(BACKUP_PREFIX, { limit: 1000 });
  if (files?.length) {
    const cutoff = Date.now() - KEEP_DAYS * 24 * 60 * 60 * 1000;
    const old = files
      .map((f) => ({ name: f.name, m: f.name.match(/platform_state_(\d{4}-\d{2}-\d{2})\.json$/) }))
      .filter((f) => f.m && new Date(f.m[1]).getTime() < cutoff)
      .map((f) => `${BACKUP_PREFIX}/${f.name}`);
    if (old.length) {
      await supabase.storage.from(BUCKET_NAME).remove(old);
      removed = old.length;
    }
  }

  return NextResponse.json({
    success: true,
    path,
    lessons: row.data.lessons.length,
    students: Array.isArray(row.data.studentRoster) ? row.data.studentRoster.length : 0,
    stateUpdatedAt: row.updated_at,
    removedOld: removed,
  });
}
