"use client";

import { levelOfClass, longArabicDate } from "@/lib/diary";
import { levelName, PHASE_LABEL, toMemo } from "@/lib/memo";
import type { DailyPlan, DiarySettings, WeeklyDiaryEntry } from "@/lib/types";

const th: React.CSSProperties = { background: "#e5e7eb", fontWeight: 700, textAlign: "center" };
const key: React.CSSProperties = { fontWeight: 700, background: "#f3f4f6", width: "32mm" };
const pre: React.CSSProperties = { whiteSpace: "pre-wrap" };

/** مذكرة حصة واحدة في صفحة A4 (الشكل المعتاد للمذكرة في المتوسط) */
export default function MemoPrint({ entry, plan, settings }: { entry: WeeklyDiaryEntry; plan?: DailyPlan; settings: DiarySettings }) {
  const m = toMemo(plan);
  const row = (label: string, value?: string) =>
    value ? (
      <tr>
        <td style={key}>{label}</td>
        <td colSpan={3} style={pre}>
          {value}
        </td>
      </tr>
    ) : null;

  return (
    <div style={{ fontSize: "10pt", lineHeight: 1.45 }}>
      <div style={{ textAlign: "center", fontWeight: 700, fontSize: "14pt", margin: "1mm 0 3mm" }}>
        مذكرة رقم {entry.lessonNoteNumber || "....."}
      </div>
      <table style={{ tableLayout: "fixed", marginBottom: "3mm" }}>
        <tbody>
          <tr>
            <td style={key}>المستوى</td>
            <td>{levelName(levelOfClass(entry.className))}</td>
            <td style={key}>الفوج</td>
            <td>{entry.className}</td>
          </tr>
          <tr>
            <td style={key}>التاريخ</td>
            <td>
              {longArabicDate(entry.date)} ({entry.periodTime})
            </td>
            <td style={key}>المدة</td>
            <td>{m.duration || "1 سا"}</td>
          </tr>
          <tr>
            <td style={key}>الميدان</td>
            <td>{entry.field || ""}</td>
            <td style={key}>المقطع</td>
            <td>{entry.section || ""}</td>
          </tr>
          <tr>
            <td style={key}>المورد</td>
            <td colSpan={3} style={{ fontWeight: 700 }}>
              {entry.lessonTitle}
            </td>
          </tr>
          {row("الكفاءة الختامية", m.finalCompetence)}
          {row("مركبات الكفاءة", m.components)}
          {row("مؤشرات الكفاءة", m.objectives)}
          {row("الوسائل", m.materials)}
          {row("الوضعية الانطلاقية", m.situation)}
        </tbody>
      </table>

      <table style={{ tableLayout: "fixed" }}>
        <colgroup>
          <col style={{ width: "27mm" }} />
          <col style={{ width: "12mm" }} />
          <col />
          <col />
          <col style={{ width: "32mm" }} />
        </colgroup>
        <thead>
          <tr>
            <th style={th}>المرحلة</th>
            <th style={th}>المدة</th>
            <th style={th}>نشاط الأستاذ</th>
            <th style={th}>نشاط التلميذ</th>
            <th style={th}>التقويم</th>
          </tr>
        </thead>
        <tbody>
          {m.stages.map((s) => (
            <tr key={s.id} className="dp-avoid">
              <td style={{ fontWeight: 700 }}>{s.label || PHASE_LABEL[s.phase]}</td>
              <td style={{ textAlign: "center" }}>{s.duration}</td>
              <td style={pre}>{s.teacher}</td>
              <td style={pre}>{s.student}</td>
              <td style={pre}>{s.evaluation}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <table style={{ tableLayout: "fixed", marginTop: "3mm" }} className="dp-avoid">
        <tbody>
          {row("التقويم الختامي", m.assessment)}
          {row("الواجب المنزلي", entry.homework)}
          <tr>
            <td style={key}>ملاحظة بعد الحصة</td>
            <td colSpan={3} style={{ ...pre, height: m.reflection ? undefined : "14mm" }}>
              {m.reflection}
            </td>
          </tr>
        </tbody>
      </table>

      <div className="dp-avoid" style={{ display: "flex", justifyContent: "space-between", marginTop: "5mm", fontWeight: 700 }}>
        <span>إمضاء الأستاذ(ة): {settings.teacherName || ""}</span>
        <span>تأشيرة المفتش: {settings.inspectorName || ""}</span>
      </div>
    </div>
  );
}
