import { cookies } from "next/headers";
import { createHash, createHmac, timingSafeEqual } from "crypto";

const COOKIE_NAME = "math_admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 أيام

/** كلمة مرور الأستاذ من متغير البيئة فقط؛ لا توجد قيمة افتراضية في الكود. */
export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "";
}

export function isAdminConfigured(): boolean {
  return getAdminPassword().length >= 8;
}

// سر التوقيع: متغير منفصل إن وُجد، وإلا يُشتق من كلمة المرور (تغييرها يُبطل كل الجلسات)
function getSigningSecret(): string {
  return process.env.SESSION_SECRET || getAdminPassword();
}

function sign(payload: string): string {
  return createHmac("sha256", getSigningSecret()).update(payload).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** مقارنة كلمة المرور بزمن ثابت */
export function passwordMatches(input: string): boolean {
  if (!isAdminConfigured()) return false;
  return safeEqual(input, getAdminPassword());
}

function createSessionToken(): string {
  const expiresAt = String(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);
  return `${expiresAt}.${sign(expiresAt)}`;
}

function isValidSessionToken(token: string): boolean {
  if (!isAdminConfigured()) return false;
  const dot = token.indexOf(".");
  if (dot < 1) return false;
  const expiresAt = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  if (!/^\d+$/.test(expiresAt) || Number(expiresAt) < Date.now()) return false;
  return safeEqual(signature, sign(expiresAt));
}

export async function verifyAdminSession(): Promise<boolean> {
  const cookieStore = await cookies();
  const session = cookieStore.get(COOKIE_NAME)?.value;
  if (!session) return false;
  return isValidSessionToken(session);
}

export async function setAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
