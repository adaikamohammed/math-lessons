"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";
import type { DiarySettings } from "@/lib/types";

/**
 * غلاف الطباعة المشترك للدفترين (نفس أسلوب ورقة حجز النقاط): بوابة فوق الصفحة،
 * و@media print يُخفي كل ما عداها. تحرير الترويسة من الشريط العلوي.
 */
export default function DiaryPrintShell({
  title,
  landscape,
  settings,
  onSaveSettings,
  onClose,
  children,
  pages,
  noHeader,
}: {
  title: string;
  landscape?: boolean;
  settings: DiarySettings;
  onSaveSettings: (s: DiarySettings) => void;
  onClose: () => void;
  children?: ReactNode;
  /** صفحات مستقلة (مذكرة في كل صفحة A4): لكل صفحة ترويستها */
  pages?: ReactNode[];
  /** وثيقة رسمية لها ترويستها الخاصة */
  noHeader?: boolean;
}) {
  const [draft, setDraft] = useState<DiarySettings>(settings);
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings);

  useEffect(() => {
    const prev = document.title;
    document.title = title;
    return () => {
      document.title = prev;
    };
  }, [title]);

  const field = (k: keyof DiarySettings, placeholder: string) => (
    <input
      className="w-32 rounded-lg border border-slate-300 px-2 py-1 text-[11px]"
      placeholder={placeholder}
      value={draft[k] || ""}
      onChange={(e) => setDraft((d) => ({ ...d, [k]: e.target.value }))}
    />
  );

  return createPortal(
    <div id="diary-print" className="fixed inset-0 z-[10000] overflow-y-auto bg-slate-700/90" dir="rtl">
      <style>{`
        @media print {
          @page { size: A4 ${landscape ? "landscape" : "portrait"}; margin: 8mm; }
          html, body { background: #fff !important; }
          body > *:not(#diary-print) { display: none !important; }
          #diary-print { position: static !important; overflow: visible !important; background: #fff !important; }
          #diary-print .dp-bar { display: none !important; }
          #diary-print .dp-page { margin: 0 !important; box-shadow: none !important; width: auto !important; min-height: 0 !important; padding: 0 !important; }
          #diary-print .dp-page + .dp-page { break-before: page; }
          #diary-print .dp-avoid { break-inside: avoid; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
        #diary-print .dp-page { font-family: Arial, "Traditional Arabic", sans-serif; color: #000; }
        #diary-print table { border-collapse: collapse; width: 100%; }
        #diary-print td, #diary-print th { border: 0.6pt solid #000; padding: 2px 4px; vertical-align: top; }
      `}</style>

      <div className="dp-bar sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-3 shadow">
        <div className="text-sm font-black text-slate-900">{title}</div>
        <div className="flex flex-wrap items-center gap-1.5">
          {field("teacherName", "اسم الأستاذ")}
          {field("schoolName", "المؤسسة")}
          {field("principalName", "المدير")}
          {field("inspectorName", "المفتش")}
          {dirty && (
            <button
              type="button"
              onClick={() => onSaveSettings(draft)}
              className="rounded-lg bg-sky-700 px-2.5 py-1 text-[11px] font-black text-white"
            >
              حفظ الترويسة
            </button>
          )}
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

      {(pages && pages.length ? pages : [children]).map((page, i) => (
        <div
          key={i}
          className="dp-page mx-auto my-6 bg-white shadow-lg"
          style={landscape ? { width: "297mm", minHeight: "210mm", padding: "8mm" } : { width: "210mm", minHeight: "297mm", padding: "10mm" }}
        >
          {!noHeader && <PrintHeader settings={draft} />}
          {page}
        </div>
      ))}
    </div>,
    document.body
  );
}

function PrintHeader({ settings }: { settings: DiarySettings }) {
  return (
    <div style={{ fontSize: "9.5pt", lineHeight: 1.5, marginBottom: "3mm" }}>
      <div style={{ textAlign: "center", fontWeight: 700 }}>الجمهورية الجزائرية الديمقراطية الشعبية</div>
      <div style={{ textAlign: "center", fontWeight: 700 }}>وزارة التربية الوطنية</div>
      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, marginTop: "1mm" }}>
        <span>المؤسسة: {settings.schoolName || "........................"}</span>
        <span>المادة: {settings.subject || "الرياضيات"}</span>
        <span>الأستاذ(ة): {settings.teacherName || "........................"}</span>
      </div>
    </div>
  );
}

export function SignatureRow({ settings }: { settings: DiarySettings }) {
  return (
    <div className="dp-avoid" style={{ display: "flex", justifyContent: "space-between", marginTop: "5mm", fontSize: "9.5pt", fontWeight: 700 }}>
      <span>الأستاذ(ة): {settings.teacherName || ""}</span>
      <span>المدير: {settings.principalName || ""}</span>
      <span>المفتش: {settings.inspectorName || ""}</span>
    </div>
  );
}
