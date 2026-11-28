// حدّ معدل بسيط في الذاكرة لحماية نقاط الدخول والبحث من التخمين.
// ملاحظة: الذاكرة خاصة بكل مثيل خادم على Vercel، لذلك هذا حاجز أول لا حماية مطلقة.
import type { NextRequest } from "next/server";

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

function currentBucket(key: string, windowMs: number): Bucket {
  const now = Date.now();
  const existing = buckets.get(key);
  if (existing && existing.resetAt > now) return existing;
  const fresh: Bucket = { count: 0, resetAt: now + windowMs };
  buckets.set(key, fresh);
  // تنظيف دوري لمنع تضخم الذاكرة
  if (buckets.size > 5000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }
  return fresh;
}

/** هل ما زالت هناك محاولات متاحة؟ (لا يزيد العداد) */
export function isLimited(key: string, max: number, windowMs: number): { limited: boolean; retryAfterSec: number } {
  const b = currentBucket(key, windowMs);
  return { limited: b.count >= max, retryAfterSec: Math.max(1, Math.ceil((b.resetAt - Date.now()) / 1000)) };
}

/** يسجّل محاولة واحدة */
export function recordHit(key: string, windowMs: number): void {
  currentBucket(key, windowMs).count += 1;
}

export function clearHits(key: string): void {
  buckets.delete(key);
}
