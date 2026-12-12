import { NextRequest, NextResponse } from "next/server";
import { getLessonsData, saveLessonsData } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { rerank, recomputeRecord } from "@/lib/gradeCalc";
import { continuousFromComponents } from "@/lib/gradeInsights";
import type { StudentGradeRecord } from "@/lib/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Item = { studentId?: string; studentName?: string; className?: string; value: number | null; suggested?: number; reason?: string; mode?: string };

const MODE_RE = /^(performance|manual|lenient:\d{1,2})$/;

const norm = (c?: string) => (c || "").replace(/\s+/g, "").trim();

// اعتماد أو إلغاء «التقويم المعتمد» لتلاميذ (للأستاذ فقط).
// value = رقم 0..20 → اعتماد ، null → تراجع إلى المحسوب.
export async function POST(req: NextRequest) {
  if (!(await verifyAdminSession())) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  let body: { trimester?: number; items?: Item[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }
  const tri = Number(body.trimester) as 1 | 2 | 3;
  const items = Array.isArray(body.items) ? body.items : [];
  if (![1, 2, 3].includes(tri) || items.length === 0 || items.length > 200) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const data = await getLessonsData();
  const records = [...(data.gradebookRecords || [])];
  const now = new Date().toISOString();
  let applied = 0;
  const skipped: string[] = [];

  for (const it of items) {
    const idx = records.findIndex(
      (g) =>
        g.trimester === tri &&
        ((it.studentId && g.studentId === it.studentId) ||
          (it.studentName && g.studentName === it.studentName && norm(g.className) === norm(it.className))),
    );
    if (idx < 0) { skipped.push(it.studentName || it.studentId || "؟"); continue; }
    let rec: StudentGradeRecord = { ...records[idx] };

    if (it.value === null) {
      // تراجع: العودة إلى التقويم قبل الاعتماد (أو إعادة حسابه من الخانات)
      const base = rec.continuousBase;
      delete rec.continuousAdjusted;
      delete rec.continuousSuggested;
      delete rec.continuousAdjustReason;
      delete rec.continuousRaiseMode;
      delete rec.continuousAdjustedAt;
      delete rec.continuousBase;
      if (base !== undefined && base !== "") rec.continuousScore = base;
      else {
        const c = continuousFromComponents(rec);
        if (c !== null) rec.continuousScore = c;
      }
    } else {
      const v = Number(it.value);
      if (!Number.isFinite(v) || v < 0 || v > 20) { skipped.push(it.studentName || "؟"); continue; }
      const value = Math.round(v * 100) / 100;
      if (rec.continuousAdjusted === undefined) rec.continuousBase = rec.continuousScore ?? "";
      rec.continuousAdjusted = value;
      rec.continuousScore = value; // الرسمي الظاهر في الكشوف
      if (typeof it.suggested === "number") rec.continuousSuggested = it.suggested;
      if (typeof it.reason === "string") rec.continuousAdjustReason = it.reason.slice(0, 120);
      if (typeof it.mode === "string" && MODE_RE.test(it.mode)) rec.continuousRaiseMode = it.mode;
      else delete rec.continuousRaiseMode;
      rec.continuousAdjustedAt = now;
    }
    rec = recomputeRecord(rec);
    rec.updatedAt = now;
    records[idx] = rec;
    applied++;
  }

  if (applied > 0) {
    rerank(records, tri);
    data.gradebookRecords = records;
    await saveLessonsData(data);
  }
  return NextResponse.json({ success: true, applied, skipped }, { headers: { "Cache-Control": "no-store" } });
}
