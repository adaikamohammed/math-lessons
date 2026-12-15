import { NextRequest, NextResponse } from "next/server";
import { getLessonsData, saveLessonsData } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { fromJusoor, mergeImported, sanitizeEntry } from "@/lib/diary";
import { sanitizeMonthly, sanitizeProgression } from "@/lib/progression";
import { sanitizeNotebook } from "@/lib/internship";
import { sanitizeChecks } from "@/lib/readiness";
import { sanitizeTimetable } from "@/lib/timetable";
import { sanitizeCalendar } from "@/lib/calendar";
import type { DiarySettings, LessonsData } from "@/lib/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_STORE = { "Cache-Control": "no-store, no-cache, must-revalidate", Pragma: "no-cache" };

function payload(data: LessonsData) {
  return {
    entries: data.weeklyDiary || [],
    settings: data.diarySettings || {},
    progression: data.progression || [],
    monthlyPlans: data.monthlyPlans || [],
    internship: data.internship || null,
    readiness: data.diaryReadiness || {},
    timetable: data.diaryTimetable || null,
    calendar: data.diaryCalendar || null,
    // قائمة دروس المنصة لاقتراح العناوين (حقول الدرس فقط)
    lessons: (data.lessons || []).map((l) => ({
      id: l.id,
      title: l.title,
      section: l.section,
      field: l.field,
      level: l.level,
      type: l.type,
      number: l.number,
    })),
  };
}

// الدفتر الأسبوعي كاملاً (للأستاذ فقط)
export async function GET() {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ error: "غير مصرح لك" }, { status: 401 });
  }
  const data = await getLessonsData();
  return NextResponse.json(payload(data), { headers: NO_STORE });
}

function cleanSettings(raw: unknown): DiarySettings {
  const s = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const v = (k: string) => (typeof s[k] === "string" ? (s[k] as string).trim().slice(0, 120) : undefined) || undefined;
  return {
    teacherName: v("teacherName"),
    schoolName: v("schoolName"),
    subject: v("subject"),
    inspectorName: v("inspectorName"),
    principalName: v("principalName"),
  };
}

// تعديل: { upsert?: حصص، remove?: معرّفات، settings? }
export async function PUT(req: NextRequest) {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ error: "غير مصرح لك" }, { status: 401 });
  }
  let body: { upsert?: unknown[]; remove?: unknown[]; settings?: unknown; progression?: unknown; monthly?: unknown; internship?: unknown; readiness?: unknown; timetable?: unknown; calendar?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }
  const upsert = (Array.isArray(body.upsert) ? body.upsert : []).slice(0, 300).map((e) => sanitizeEntry(e));
  if (upsert.some((e) => e === null)) {
    return NextResponse.json({ error: "حصة ناقصة: التاريخ والفوج والعنوان مطلوبة" }, { status: 400 });
  }
  const progression = body.progression === undefined ? undefined : sanitizeProgression(body.progression);
  if (progression === null) {
    return NextResponse.json({ error: "تدرج غير صالح" }, { status: 400 });
  }
  const monthly = body.monthly === undefined ? undefined : sanitizeMonthly(body.monthly);
  const internship = body.internship === undefined ? undefined : sanitizeNotebook(body.internship);
  const readiness = body.readiness === undefined ? undefined : sanitizeChecks(body.readiness);
  const timetable = body.timetable === undefined ? undefined : sanitizeTimetable(body.timetable);
  const calendar = body.calendar === undefined ? undefined : sanitizeCalendar(body.calendar);
  if (monthly === null || internship === null || readiness === null || timetable === null || calendar === null) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }
  const remove = new Set((Array.isArray(body.remove) ? body.remove : []).filter((x): x is string => typeof x === "string"));

  const data = await getLessonsData();
  const list = (data.weeklyDiary || []).filter((e) => !remove.has(e.id));
  for (const e of upsert) {
    if (!e) continue;
    const i = list.findIndex((x) => x.id === e.id);
    if (i >= 0) list[i] = { ...e, createdAt: list[i].createdAt || e.createdAt };
    else list.push(e);
  }
  data.weeklyDiary = list;
  if (body.settings !== undefined) data.diarySettings = cleanSettings(body.settings);
  if (monthly) {
    data.monthlyPlans = [...(data.monthlyPlans || []).filter((p) => p.id !== monthly.id), monthly];
  }
  if (internship) data.internship = internship;
  if (readiness) data.diaryReadiness = readiness;
  if (timetable) data.diaryTimetable = timetable;
  if (calendar) data.diaryCalendar = calendar;
  if (progression) {
    data.progression = [...(data.progression || []).filter((p) => p.level !== progression.level), progression].sort((a, b) => a.level - b.level);
  }
  try {
    await saveLessonsData(data);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "فشل الحفظ" }, { status: 500 });
  }
  return NextResponse.json(payload(data), { headers: NO_STORE });
}

// استيراد أسابيع جسور: { jusoor: diaryEntries[] أو { diaryEntries } }
export async function POST(req: NextRequest) {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ error: "غير مصرح لك" }, { status: 401 });
  }
  let body: { jusoor?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "ملف غير صالح" }, { status: 400 });
  }
  const incoming = fromJusoor(body.jusoor);
  if (incoming.length === 0) {
    return NextResponse.json({ error: "لم نجد حصصاً في الملف (نتوقع diaryEntries من جسور)" }, { status: 400 });
  }
  const data = await getLessonsData();
  const merged = mergeImported(data.weeklyDiary || [], incoming);
  data.weeklyDiary = merged.entries;
  try {
    await saveLessonsData(data);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "فشل الحفظ" }, { status: 500 });
  }
  return NextResponse.json(
    { ...payload(data), imported: { added: merged.added, updated: merged.updated, skipped: merged.skipped } },
    { headers: NO_STORE }
  );
}
