"use client";

import { dayNameOf, parseYmd } from "@/lib/diary";
import { ARABIC_MONTH_NAMES } from "@/lib/progression";
import { KIND_LABELS, textbookSections, type TextbookRow } from "@/lib/textbook";

const fullDate = (s: string) => {
  const d = parseYmd(s);
  return `${dayNameOf(s)} ${d.getDate()} ${ARABIC_MONTH_NAMES[d.getMonth()]}`;
};
const shortDate = (s: string) => s.split("-").reverse().join("/");

/** صفحة الطباعة: لكل قسم جدوله (التاريخ، التوقيت، الموضوع) */
export default function TextbookPrint({ className, rows, from, to }: { className: string; rows: TextbookRow[]; from?: string; to?: string }) {
  const sections = textbookSections(rows).filter((s) => s.rows.length);
  return (
    <div style={{ fontSize: "9.5pt" }}>
      <div style={{ textAlign: "center", fontWeight: 700, fontSize: "14pt", margin: "2mm 0" }}>دفتر النصوص</div>
      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, marginBottom: "3mm" }}>
        <span>القسم: {className}</span>
        <span>
          الفترة: {from ? shortDate(from) : "—"} إلى {to ? shortDate(to) : "—"}
        </span>
      </div>
      {sections.map((s) => (
        <div key={s.kind} style={{ marginBottom: "4mm" }}>
          <div style={{ fontWeight: 700, background: "#eee", border: "0.6pt solid #000", borderBottom: 0, padding: "1mm 2mm" }}>
            {KIND_LABELS[s.kind]} ({s.rows.length})
          </div>
          <table>
            <thead>
              <tr>
                <th style={{ width: "6%" }}>#</th>
                <th style={{ width: "20%" }}>التاريخ</th>
                <th style={{ width: "14%" }}>التوقيت</th>
                <th>الموضوع</th>
              </tr>
            </thead>
            <tbody>
              {s.rows.map((r, i) => (
                <tr key={r.id} className="dp-avoid">
                  <td style={{ textAlign: "center" }}>{i + 1}</td>
                  <td>{fullDate(r.date)}</td>
                  <td style={{ textAlign: "center" }}>{r.periodTime}</td>
                  <td>{r.title}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, marginTop: "6mm" }}>
        <span>إمضاء الأستاذ(ة):</span>
        <span>إمضاء المدير(ة):</span>
        <span>إمضاء المفتش:</span>
      </div>
    </div>
  );
}
