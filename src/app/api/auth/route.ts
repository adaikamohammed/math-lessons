import { NextRequest, NextResponse } from "next/server";
import { isAdminConfigured, passwordMatches, setAdminSession, clearAdminSession, verifyAdminSession } from "@/lib/auth";
import { clearHits, getClientIp, isLimited, recordHit } from "@/lib/rateLimit";

const LOGIN_MAX_FAILURES = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export async function GET() {
  const isAuth = await verifyAdminSession();
  return NextResponse.json({ authenticated: isAuth });
}

export async function POST(req: NextRequest) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { error: "لم تُضبط كلمة مرور الأستاذ على الخادم بعد (ADMIN_PASSWORD)" },
      { status: 503 }
    );
  }

  const key = `login:${getClientIp(req)}`;
  const limit = isLimited(key, LOGIN_MAX_FAILURES, LOGIN_WINDOW_MS);
  if (limit.limited) {
    return NextResponse.json(
      { error: "محاولات كثيرة خاطئة. حاول لاحقاً." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  try {
    const { password } = await req.json();
    if (typeof password !== "string" || !password || !passwordMatches(password)) {
      recordHit(key, LOGIN_WINDOW_MS);
      return NextResponse.json({ error: "كلمة المرور غير صحيحة" }, { status: 401 });
    }
    clearHits(key);
    await setAdminSession();
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }
}

export async function DELETE() {
  await clearAdminSession();
  return NextResponse.json({ success: true });
}
