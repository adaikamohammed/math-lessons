// تخزين خاص (غير عام) لنسخ قاعدة البيانات والنسخ الاحتياطية وسجل التعديلات.
// سلة math-assets عامة: أي ملف فيها يُقرأ برابط مباشر دون كلمة سر، لذلك لا نضع فيها بيانات التلاميذ.
import type { SupabaseClient } from "@supabase/supabase-js";

export const PUBLIC_BUCKET = "math-assets";
export const PRIVATE_BUCKET = "math-private";
export const BACKUP_PREFIX = "backups";
export const KEEP_DAYS = 30;

let bucketReady: Promise<boolean> | null = null;

/** ينشئ السلة الخاصة عند أول استعمال، ويتأكد أنها غير عامة */
export function ensurePrivateBucket(supabase: SupabaseClient): Promise<boolean> {
  if (!bucketReady) {
    bucketReady = (async () => {
      const { data, error } = await supabase.storage.getBucket(PRIVATE_BUCKET);
      if (!error && data) {
        if (data.public) {
          const { error: upErr } = await supabase.storage.updateBucket(PRIVATE_BUCKET, { public: false });
          if (upErr) throw upErr;
        }
        return true;
      }
      const { error: createErr } = await supabase.storage.createBucket(PRIVATE_BUCKET, { public: false });
      if (createErr && !/exist/i.test(createErr.message)) throw createErr;
      return true;
    })().catch((e) => {
      console.error("[PrivateStore] private bucket unavailable:", e);
      bucketReady = null; // نعيد المحاولة في الطلب التالي
      return false;
    });
  }
  return bucketReady;
}

export async function uploadPrivate(
  supabase: SupabaseClient,
  path: string,
  text: string,
  upsert = true
): Promise<{ ok: boolean; exists?: boolean; error?: string }> {
  if (!(await ensurePrivateBucket(supabase))) return { ok: false, error: "السلة الخاصة غير متاحة" };
  const { error } = await supabase.storage
    .from(PRIVATE_BUCKET)
    .upload(path, Buffer.from(text, "utf-8"), { contentType: "application/json", upsert });
  if (!error) return { ok: true };
  const exists = /exist|duplicate/i.test(error.message);
  return { ok: false, exists, error: error.message };
}

/** يقرأ ملفاً من السلة الخاصة، ثم من السلة العامة القديمة إن طُلب ذلك (للملفات التي لم تُنقل بعد) */
export async function downloadText(
  supabase: SupabaseClient,
  path: string,
  legacyPublic = false
): Promise<string | null> {
  if (await ensurePrivateBucket(supabase)) {
    const { data } = await supabase.storage.from(PRIVATE_BUCKET).download(path);
    if (data) return data.text();
  }
  if (legacyPublic) {
    const { data } = await supabase.storage.from(PUBLIC_BUCKET).download(path);
    if (data) return data.text();
  }
  return null;
}

const removedLegacy = new Set<string>();

/** يحذف نسخة قديمة كانت في السلة العامة (مرة واحدة لكل مثيل خادم) */
export async function removeLegacyPublic(supabase: SupabaseClient, path: string): Promise<void> {
  if (removedLegacy.has(path)) return;
  const { error } = await supabase.storage.from(PUBLIC_BUCKET).remove([path]);
  if (!error) removedLegacy.add(path);
  else console.warn(`[PrivateStore] could not remove public ${path}:`, error.message);
}

// ----------------- النسخ الاحتياطية -----------------

export const dailyBackupName = (day: string) => `platform_state_${day}.json`;
export const today = () => new Date().toISOString().slice(0, 10);

/** أسماء النسخ القديمة التي تجاوزت مدة الاحتفاظ (النسخ اليومية فقط) */
export function expiredBackups(names: string[], now = Date.now(), keepDays = KEEP_DAYS): string[] {
  const cutoff = now - keepDays * 24 * 60 * 60 * 1000;
  return names.filter((name) => {
    const m = name.match(/^platform_state_(\d{4}-\d{2}-\d{2})\.json$/);
    return m !== null && new Date(m[1]).getTime() < cutoff;
  });
}

export async function listBackups(supabase: SupabaseClient): Promise<{ name: string; legacy: boolean }[]> {
  const out = new Map<string, boolean>();
  if (await ensurePrivateBucket(supabase)) {
    const { data } = await supabase.storage.from(PRIVATE_BUCKET).list(BACKUP_PREFIX, { limit: 1000 });
    for (const f of data || []) out.set(f.name, false);
  }
  const { data: legacy } = await supabase.storage.from(PUBLIC_BUCKET).list(BACKUP_PREFIX, { limit: 1000 });
  for (const f of legacy || []) if (!out.has(f.name)) out.set(f.name, true);
  return [...out].map(([name, isLegacy]) => ({ name, legacy: isLegacy }));
}

export async function pruneOldBackups(supabase: SupabaseClient): Promise<number> {
  if (!(await ensurePrivateBucket(supabase))) return 0;
  const { data } = await supabase.storage.from(PRIVATE_BUCKET).list(BACKUP_PREFIX, { limit: 1000 });
  const old = expiredBackups((data || []).map((f) => f.name)).map((n) => `${BACKUP_PREFIX}/${n}`);
  if (!old.length) return 0;
  await supabase.storage.from(PRIVATE_BUCKET).remove(old);
  return old.length;
}

/** يقرأ الحالة من الجدول مباشرة ويحفظها نسخة اليوم. overwrite=false: لا يلمس نسخة اليوم إن وُجدت */
export async function writeDailyBackup(
  supabase: SupabaseClient,
  overwrite: boolean
): Promise<
  | { ok: true; created: boolean; path: string; lessons: number; students: number; stateUpdatedAt: string }
  | { ok: false; error: string }
> {
  const { data: row, error } = await supabase
    .from("math_platform_store")
    .select("data, updated_at")
    .eq("id", "platform_state")
    .single();
  if (error || !row?.data || !Array.isArray(row.data.lessons)) {
    return { ok: false, error: "تعذرت قراءة حالة المنصة من قاعدة البيانات" };
  }
  const path = `${BACKUP_PREFIX}/${dailyBackupName(today())}`;
  const res = await uploadPrivate(supabase, path, JSON.stringify(row.data), overwrite);
  if (!res.ok && !res.exists) return { ok: false, error: "فشل رفع النسخة الاحتياطية: " + (res.error || "") };
  return {
    ok: true,
    created: res.ok,
    path,
    lessons: row.data.lessons.length,
    students: Array.isArray(row.data.studentRoster) ? row.data.studentRoster.length : 0,
    stateUpdatedAt: row.updated_at,
  };
}

let lastAutoBackupDay = "";

/**
 * نسخة تلقائية مرة في اليوم: تُؤخذ قبل أول حفظ في اليوم (أي حالة الأمس كاملة)،
 * فلا تعتمد على مهمة Vercel المجدولة ولا على تذكّر الأستاذ.
 */
export async function ensureDailyBackup(supabase: SupabaseClient): Promise<void> {
  const day = today();
  if (lastAutoBackupDay === day) return;
  try {
    const res = await writeDailyBackup(supabase, false);
    if (!res.ok) {
      console.warn("[Backup] daily backup failed:", res.error);
      return;
    }
    lastAutoBackupDay = day;
    if (res.created) await pruneOldBackups(supabase);
  } catch (e) {
    console.warn("[Backup] daily backup error:", e);
  }
}
