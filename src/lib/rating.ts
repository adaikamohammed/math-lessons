// تقييم الدروس بالنجوم: لكل جهاز تقييم واحد (1–5) قابل للتعديل، ويُحفظ كخريطة [جهاز → نجوم]
export const MAX_RATERS_PER_LESSON = 3000;

export type RatingMap = Record<string, number>;
export type RatingSummary = { average: number; count: number; counts: [number, number, number, number, number] };

export function parseStars(v: unknown): number | null {
  const n = typeof v === "string" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > 5) return null;
  return n;
}

export function isValidDeviceId(v: unknown): v is string {
  return typeof v === "string" && /^(?!__)[\w.-]{6,64}$/.test(v);
}

export function applyRating(map: RatingMap | undefined, deviceId: string, stars: number): RatingMap {
  const next: RatingMap = { ...(map || {}) };
  if (!(deviceId in next) && Object.keys(next).length >= MAX_RATERS_PER_LESSON) return next; // سقف حماية
  next[deviceId] = stars;
  return next;
}

export function summarizeRatings(map: RatingMap | undefined): RatingSummary {
  const counts: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  let sum = 0;
  let count = 0;
  for (const v of Object.values(map || {})) {
    const s = parseStars(v);
    if (!s) continue;
    counts[s - 1]++;
    sum += s;
    count++;
  }
  return { average: count ? Math.round((sum / count) * 10) / 10 : 0, count, counts };
}
