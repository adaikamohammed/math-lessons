// إرسال إشعارات إلى تطبيق الهاتف عبر Firebase Cloud Messaging (HTTP v1) بحساب خدمة.
// الاستهداف بالمواضيع (topics) فقط: لا نخزّن أي توكن جهاز على الخادم.
import { createSign } from "crypto";
import { PUSH_LIMITS } from "./pushLimits";

export const PUSH_AUDIENCES = ["all", "level-1", "level-2"] as const;
export type PushAudience = (typeof PUSH_AUDIENCES)[number];

/** مسارات التطبيق المسموح فتحها عند الضغط على الإشعار */
export const PUSH_ROUTES = ["/announcements", "/", "/year/1", "/year/2", "/honor", "/parents", "/grades"] as const;

export { PUSH_LIMITS };

export type PushInput = { title: string; body: string; audience: PushAudience; route: string };
export type PushLogEntry = { id: string; title: string; audience: PushAudience; sentAt: string };

export type ServiceAccount = { projectId: string; clientEmail: string; privateKey: string };

/** يقرأ حساب الخدمة من متغير البيئة (نص JSON كما نزّله Firebase) */
export function parseServiceAccount(raw: string | undefined): ServiceAccount | null {
  if (!raw) return null;
  try {
    const j = JSON.parse(raw);
    if (typeof j.project_id !== "string" || typeof j.client_email !== "string" || typeof j.private_key !== "string") return null;
    return { projectId: j.project_id, clientEmail: j.client_email, privateKey: j.private_key.replace(/\\n/g, "\n") };
  } catch {
    return null;
  }
}

/** يتحقق من مدخلات الإشعار ويعيدها منظّفة أو رسالة خطأ عربية */
export function validatePush(input: unknown): { ok: true; value: PushInput } | { ok: false; error: string } {
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const title = typeof o.title === "string" ? o.title.trim() : "";
  const body = typeof o.body === "string" ? o.body.trim() : "";
  if (!title || !body) return { ok: false, error: "العنوان والنص مطلوبان" };
  if (title.length > PUSH_LIMITS.maxTitle) return { ok: false, error: `العنوان أطول من ${PUSH_LIMITS.maxTitle} حرفاً` };
  if (body.length > PUSH_LIMITS.maxBody) return { ok: false, error: `النص أطول من ${PUSH_LIMITS.maxBody} حرفاً` };
  const audience = o.audience;
  if (!PUSH_AUDIENCES.includes(audience as PushAudience)) return { ok: false, error: "الفئة المستهدفة غير صالحة" };
  const route = typeof o.route === "string" && (PUSH_ROUTES as readonly string[]).includes(o.route) ? o.route : "/announcements";
  return { ok: true, value: { title, body, audience: audience as PushAudience, route } };
}

/** عدد الإشعارات المرسلة في اليوم (بتوقيت UTC) لتطبيق السقف اليومي */
export function countSentToday(log: PushLogEntry[] | undefined, now = new Date()): number {
  const day = now.toISOString().slice(0, 10);
  return (log || []).filter((e) => typeof e.sentAt === "string" && e.sentAt.startsWith(day)).length;
}

/** جسم طلب FCM v1 لموضوع واحد */
export function buildMessage(p: PushInput) {
  return {
    message: {
      topic: p.audience,
      notification: { title: p.title, body: p.body },
      data: { route: p.route },
      android: { priority: "HIGH", notification: { channel_id: "announcements" } },
    },
  };
}

const b64url = (b: Buffer | string) => Buffer.from(b).toString("base64url");

/** JWT موقَّع RS256 لطلب رمز الوصول من Google */
export function buildJwt(sa: ServiceAccount, nowSec: number): string {
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({
      iss: sa.clientEmail,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claims}`);
  return `${header}.${claims}.${signer.sign(sa.privateKey, "base64url")}`;
}

let cachedToken: { token: string; expiresAt: number } | null = null;

async function getAccessToken(sa: ServiceAccount, fetchImpl: typeof fetch): Promise<string> {
  const nowMs = Date.now();
  if (cachedToken && cachedToken.expiresAt - 60_000 > nowMs) return cachedToken.token;
  const res = await fetchImpl("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: buildJwt(sa, Math.floor(nowMs / 1000)),
    }),
  });
  if (!res.ok) throw new Error("فشل التوثيق مع Firebase");
  const j = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!j.access_token) throw new Error("فشل التوثيق مع Firebase");
  cachedToken = { token: j.access_token, expiresAt: nowMs + (j.expires_in ?? 3600) * 1000 };
  return j.access_token;
}

/** يرسل الإشعار ويعيد معرّف الرسالة. يرمي خطأً بنص عربي عند الفشل. */
export async function sendPush(sa: ServiceAccount, p: PushInput, fetchImpl: typeof fetch = fetch): Promise<string> {
  const token = await getAccessToken(sa, fetchImpl);
  const res = await fetchImpl(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(sa.projectId)}/messages:send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(buildMessage(p)),
  });
  if (!res.ok) {
    if (res.status === 401) cachedToken = null;
    throw new Error("رفض Firebase الإرسال. تحقق من إعداد المشروع وحساب الخدمة.");
  }
  const j = (await res.json()) as { name?: string };
  return j.name || "";
}
