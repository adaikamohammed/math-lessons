// متابعة الولي لرد الأستاذ على رسالته: رمز تتبع قوي، وحالة الرد لعدة رموز دفعة واحدة.

// بلا أحرف ملتبسة (0/O، 1/I/L)
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** رمز جديد مثل M-7KQ2-9XHD (حوالي 850 مليار احتمال: لا يمكن تخمينه) */
export function newTrackingCode(existing: Set<string>, rand: (n: number) => number = secureRandomInt): string {
  for (;;) {
    const pick = () => Array.from({ length: 4 }, () => ALPHABET[rand(ALPHABET.length)]).join("");
    const code = `M-${pick()}-${pick()}`;
    if (!existing.has(code)) return code;
  }
}

function secureRandomInt(n: number): number {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return buf[0] % n;
}

export function normalizeCode(raw: string): string {
  const s = (raw || "").trim().toUpperCase().replace(/\s+/g, "").replace(/[–—_]/g, "-");
  // M7KQ29XHD أو 7KQ2-9XHD → M-7KQ2-9XHD
  const m = s.match(/^M?-?([A-Z0-9]{4})-?([A-Z0-9]{4})$/);
  if (m) return `M-${m[1]}-${m[2]}`;
  return s;
}

/** الرموز القديمة (M-4821) قصيرة يمكن تخمينها: نُخفي معها اسم التلميذ وقسمه */
export const isStrongCode = (code: string) => /^M-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code);

export type ReplyStatus = { code: string; found: boolean; hasReply: boolean; repliedAt?: string };

export function replyStatuses(
  messages: { trackingCode?: string; reply?: { content?: string; repliedAt?: string } }[],
  codes: string[]
): ReplyStatus[] {
  const byCode = new Map(messages.filter((m) => m.trackingCode).map((m) => [m.trackingCode!.toUpperCase(), m]));
  return [...new Set(codes.map(normalizeCode))].slice(0, 20).map((code) => {
    const m = byCode.get(code);
    return m
      ? { code, found: true, hasReply: Boolean(m.reply?.content), ...(m.reply?.content && m.reply.repliedAt ? { repliedAt: m.reply.repliedAt } : {}) }
      : { code, found: false, hasReply: false };
  });
}

// ── على جهاز الولي ──
export const STORED_CODES_KEY = "math_my_message_codes";
export const SEEN_REPLIES_KEY = "math_message_replies_seen";

export type SeenReplies = Record<string, string>; // code → repliedAt الذي اطّلع عليه

/** ردود جديدة لم يطّلع عليها الولي بعد */
export function unseenReplies(statuses: ReplyStatus[], seen: SeenReplies): ReplyStatus[] {
  return statuses.filter((s) => s.hasReply && seen[s.code] !== (s.repliedAt || "seen"));
}

export function markSeen(seen: SeenReplies, s: Pick<ReplyStatus, "code" | "repliedAt">): SeenReplies {
  return { ...seen, [s.code]: s.repliedAt || "seen" };
}

export function readJson<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function storedCodes(): string[] {
  const list = readJson<{ code?: string }[]>(STORED_CODES_KEY, []);
  return Array.isArray(list) ? list.map((x) => x?.code).filter((c): c is string => typeof c === "string") : [];
}

// ===== الحماية من الإغراق وانتهاء الرموز القديمة =====
export const WEAK_CODE_TTL_DAYS = 30;
export const FLOOD_WINDOW_MS = 10 * 60 * 1000;
export const FLOOD_MAX_SITEWIDE = 20;

/** رمز قديم قصير (قابل للتخمين) ردّ عليه الأستاذ منذ أكثر من شهر: لا يُعرض محتواه */
export function isExpiredWeak(m: { trackingCode?: string; reply?: { repliedAt?: string } }, now = Date.now()): boolean {
  if (!m.trackingCode || isStrongCode(normalizeCode(m.trackingCode))) return false;
  const t = m.reply?.repliedAt ? Date.parse(m.reply.repliedAt) : NaN;
  return Number.isFinite(t) && now - t > WEAK_CODE_TTL_DAYS * 86400000;
}

/** حاجز عام يعمل عبر كل خوادم Vercel لأنه يُحسب من الرسائل المخزنة نفسها */
export function floodCheck(
  list: { content: string; createdAt: string }[],
  content: string,
  now = Date.now()
): "flood" | "duplicate" | null {
  const recent = list.filter((m) => now - Date.parse(m.createdAt) < FLOOD_WINDOW_MS).length;
  if (recent >= FLOOD_MAX_SITEWIDE) return "flood";
  const norm = (s: string) => s.replace(/\s+/g, " ").trim();
  const c = norm(content);
  if (list.some((m) => now - Date.parse(m.createdAt) < 86400000 && norm(m.content) === c)) return "duplicate";
  return null;
}
