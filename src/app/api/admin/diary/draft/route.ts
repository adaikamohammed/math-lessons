import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { verifyAdminSession } from "@/lib/auth";
import { getLessonsData } from "@/lib/storage";
import { buildDraftPrompt, DRAFT_SCHEMA, DRAFT_SYSTEM, parseDraft } from "@/lib/diaryAi";
import { sanitizeEntry, templatePlan } from "@/lib/diary";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** هل الذكاء الاصطناعي مفعّل؟ (يكفي وجود المفتاح في متغيرات Vercel) */
function aiEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export async function GET() {
  if (!(await verifyAdminSession())) return NextResponse.json({ error: "غير مصرح لك" }, { status: 401 });
  return NextResponse.json({ ai: aiEnabled() });
}

// مسودة الدفتر اليومي لحصة: { entry } → { plan, ai }
export async function POST(req: NextRequest) {
  if (!(await verifyAdminSession())) return NextResponse.json({ error: "غير مصرح لك" }, { status: 401 });
  let body: { entry?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }
  const entry = sanitizeEntry(body.entry);
  if (!entry) return NextResponse.json({ error: "الحصة ناقصة" }, { status: 400 });

  if (!aiEnabled()) {
    return NextResponse.json({ plan: templatePlan(entry), ai: false });
  }

  // وصف الدرس في المنصة (إن كانت الحصة مربوطة به) يساعد على مسودة أدق
  let lessonNotes: string | undefined;
  try {
    if (entry.lessonId) {
      const data = await getLessonsData();
      lessonNotes = data.lessons.find((l) => l.id === entry.lessonId)?.notes;
    }
  } catch {
    // بلا وصف
  }

  try {
    const client = new Anthropic();
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema", schema: DRAFT_SCHEMA } },
      system: DRAFT_SYSTEM,
      messages: [{ role: "user", content: buildDraftPrompt(entry, lessonNotes) }],
    });
    if (response.stop_reason === "refusal") {
      return NextResponse.json({ plan: templatePlan(entry), ai: false, warning: "تعذرت الصياغة الآلية، هذه مسودة جاهزة" });
    }
    const text = response.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    const plan = parseDraft(text);
    if (!plan) {
      return NextResponse.json({ plan: templatePlan(entry), ai: false, warning: "رد غير مفهوم، هذه مسودة جاهزة" });
    }
    return NextResponse.json({ plan, ai: true });
  } catch (error) {
    let message = "تعذر الاتصال بخدمة الذكاء الاصطناعي";
    if (error instanceof Anthropic.AuthenticationError) message = "مفتاح الذكاء الاصطناعي غير صالح";
    else if (error instanceof Anthropic.RateLimitError) message = "طلبات كثيرة، أعد المحاولة بعد لحظات";
    else if (error instanceof Anthropic.APIError) message = `خطأ من خدمة الذكاء الاصطناعي (${error.status})`;
    console.warn("[diary draft]", error);
    return NextResponse.json({ plan: templatePlan(entry), ai: false, warning: `${message}؛ هذه مسودة جاهزة` });
  }
}
