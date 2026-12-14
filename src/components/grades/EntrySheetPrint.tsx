"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";
import type { PrintableSheet } from "@/lib/entrySheet";

// ورقة حجز النقاط كما تطبعها الإدارة: A4 طولي، ورقة لكل فوج، حدود سوداء رفيعة
const PAGE_H_MM = 297 - 2 * 8; // الارتفاع المتاح بعد الهوامش
const HEADER_MM = 40; // الترويسة + سطر العناوين تقريباً

export default function EntrySheetPrint({ sheets, onClose }: { sheets: PrintableSheet[]; onClose: () => void }) {
  useEffect(() => {
    const prev = document.title;
    document.title = `حجز النقاط - ${sheets.map((s) => s.className).join(" ")}`;
    return () => {
      document.title = prev;
    };
  }, [sheets]);

  return createPortal(
    <div id="entry-sheet-print" className="fixed inset-0 z-[10000] overflow-y-auto bg-slate-700/90" dir="rtl">
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 8mm; }
          html, body { background: #fff !important; }
          body > *:not(#entry-sheet-print) { display: none !important; }
          #entry-sheet-print { position: static !important; overflow: visible !important; background: #fff !important; }
          #entry-sheet-print .es-bar { display: none !important; }
          #entry-sheet-print .es-page { margin: 0 !important; box-shadow: none !important; width: auto !important; min-height: 0 !important; padding: 0 !important; }
          #entry-sheet-print .es-page + .es-page { break-before: page; }
        }
        #entry-sheet-print .es-page { font-family: Arial, "Traditional Arabic", sans-serif; color: #000; }
        #entry-sheet-print table { border-collapse: collapse; width: 100%; table-layout: fixed; }
        #entry-sheet-print td, #entry-sheet-print th { border: 0.6pt solid #000; padding: 0 3px; overflow: hidden; white-space: nowrap; }
      `}</style>

      <div className="es-bar sticky top-0 z-10 flex items-center justify-between gap-2 bg-white px-4 py-3 shadow">
        <div className="text-sm font-black text-slate-900">
          ورقة حجز النقاط — {sheets.length} {sheets.length === 1 ? "فوج" : "أفواج"} ({sheets.map((s) => s.className).join("، ")})
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-black text-white hover:bg-emerald-800"
          >
            <Printer className="h-4 w-4" />
            طباعة / حفظ PDF
          </button>
          <button type="button" onClick={onClose} className="rounded-xl bg-slate-200 p-2 text-slate-700" aria-label="إغلاق">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {sheets.map((s) => {
        // ارتفاع الصف حتى يتسع الفوج كاملاً في ورقة واحدة (كما في الورقة الأصلية ~5.5 ملم)
        const rowMm = Math.max(4, Math.min(6.2, (PAGE_H_MM - HEADER_MM) / (s.rows.length + 1)));
        const fontPt = rowMm < 4.8 ? 7.5 : 8.5;
        return (
          <div
            key={s.sheet}
            className="es-page mx-auto my-6 bg-white shadow-lg"
            style={{ width: "210mm", minHeight: "297mm", padding: "8mm" }}
          >
            <div style={{ fontSize: "10pt", lineHeight: 1.5, marginBottom: "2mm" }}>
              {s.title.map((line, i) => {
                const centered = line.length === 1 && (line[0].center || i < 3);
                return (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      justifyContent: centered ? "center" : "space-between",
                      fontWeight: i < 3 ? 700 : 700,
                      gap: "6mm",
                    }}
                  >
                    {line.map((c) => (
                      <span key={c.col}>{c.text}</span>
                    ))}
                  </div>
                );
              })}
            </div>

            <table style={{ fontSize: `${fontPt}pt` }}>
              <colgroup>
                {s.widths.map((w, i) => (
                  <col key={i} style={{ width: `${w}%` }} />
                ))}
              </colgroup>
              <thead>
                <tr style={{ height: `${Math.max(rowMm, 6)}mm` }}>
                  {s.head.map((h, i) => (
                    <th key={i} style={{ fontWeight: 700, fontSize: `${fontPt - 0.5}pt`, textAlign: "center" }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {s.rows.map((r, ri) => (
                  <tr key={ri} style={{ height: `${rowMm}mm` }}>
                    {r.map((v, ci) => (
                      <td
                        key={ci}
                        style={{
                          textAlign: ci <= 2 ? "right" : "center",
                          fontFamily: ci === 0 || ci === 3 || ci >= 4 ? "Arial, sans-serif" : undefined,
                          fontWeight: ci >= 4 && v ? 700 : 400,
                        }}
                      >
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>,
    document.body
  );
}
