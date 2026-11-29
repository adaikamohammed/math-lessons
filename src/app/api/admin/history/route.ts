import { NextRequest, NextResponse } from "next/server";
import { appendAuditEntry, getSupabaseClient, readAuditLog } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { BACKUP_NAME_RE } from "@/lib/audit";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const BUCKET_NAME = "math-assets";
const BACKUP_PREFIX = "backups";

// سجل التعديلات وقائمة النسخ الاحتياطية (للأستاذ فقط)
export async function GET() {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const supabase = getSupabaseClient();
  if (!supabase) return NextResponse.json({ audit: [], backups: [] });

  const audit = (await readAuditLog()).slice(0, 100);
  const { data: files } = await supabase.storage.from(BUCKET_NAME).list(BACKUP_PREFIX, { limit: 1000 });
  const backups = (files || [])
    .map((f) => f.name)
    .filter((name) => BACKUP_NAME_RE.test(name))
    .sort()
    .reverse();

  return NextResponse.json({ audit, backups });
}

// استعادة نسخة احتياطية. تُحفظ الحالة الحالية أولاً كنسخة pre_restore ليمكن التراجع عن الاستعادة نفسها.
export async function POST(req: NextRequest) {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const supabase = getSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase غير مهيأ" }, { status: 503 });

  let name = "";
  try {
    name = String((await req.json()).name || "");
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }
  if (!BACKUP_NAME_RE.test(name)) {
    return NextResponse.json({ error: "اسم النسخة غير صالح" }, { status: 400 });
  }

  const { data: blob, error: dlError } = await supabase.storage.from(BUCKET_NAME).download(`${BACKUP_PREFIX}/${name}`);
  if (dlError || !blob) {
    return NextResponse.json({ error: "تعذر تحميل النسخة المطلوبة" }, { status: 404 });
  }
  let restored: { lessons?: unknown };
  try {
    restored = JSON.parse(await blob.text());
  } catch {
    return NextResponse.json({ error: "ملف النسخة تالف" }, { status: 422 });
  }
  if (!restored || !Array.isArray(restored.lessons)) {
    return NextResponse.json({ error: "النسخة لا تحتوي على بيانات الدروس" }, { status: 422 });
  }

  // 1) نسخة أمان للحالة الحالية
  const { data: current, error: readError } = await supabase
    .from("math_platform_store")
    .select("data")
    .eq("id", "platform_state")
    .single();
  if (readError || !current?.data) {
    return NextResponse.json({ error: "تعذرت قراءة الحالة الحالية، لم تتم الاستعادة" }, { status: 502 });
  }
  const safetyName = `pre_restore_${Date.now()}.json`;
  const { error: safetyError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(`${BACKUP_PREFIX}/${safetyName}`, Buffer.from(JSON.stringify(current.data), "utf-8"), {
      contentType: "application/json",
      upsert: false,
    });
  if (safetyError) {
    return NextResponse.json({ error: "تعذر حفظ نسخة الأمان، لم تتم الاستعادة" }, { status: 502 });
  }

  // 2) الاستعادة
  const { error: writeError } = await supabase
    .from("math_platform_store")
    .upsert({ id: "platform_state", data: restored, updated_at: new Date().toISOString() });
  if (writeError) {
    return NextResponse.json({ error: "فشلت الاستعادة: " + writeError.message }, { status: 502 });
  }

  await appendAuditEntry({
    at: new Date().toISOString(),
    details: [{ kind: "نسخة احتياطية", action: "changed", label: `استعادة ${name}` }],
    more: 0,
    note: `restore:${name}`,
  });

  return NextResponse.json({ success: true, restored: name, safetyBackup: safetyName });
}
