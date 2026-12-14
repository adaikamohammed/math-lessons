"use client";

import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { entriesForSlot, type SchoolWeek, type Slot } from "@/lib/diary";
import type { WeeklyDiaryEntry } from "@/lib/types";
import { classColors } from "./shared";

export type Orientation = "days-as-rows" | "days-as-cols";

type Handlers = {
  onAdd: (date: string, slot: Slot) => void;
  onEdit: (e: WeeklyDiaryEntry) => void;
  onDuplicate: (e: WeeklyDiaryEntry) => void;
  onDelete: (e: WeeklyDiaryEntry) => void;
};

function Card({ e, h }: { e: WeeklyDiaryEntry; h: Handlers }) {
  const c = classColors(e.className);
  return (
    <div
      onClick={() => h.onEdit(e)}
      title="انقر للتعديل"
      className={`group/slot relative cursor-pointer rounded-xl border p-2 text-right shadow-2xs transition hover:shadow-md hover:ring-2 hover:ring-emerald-500/40 ${c.card}`}
    >
      <div className="mb-1 flex items-center justify-between gap-1">
        <span className={`rounded px-1.5 py-0.5 text-[10px] font-black ${c.badge}`}>{e.className}</span>
        <div className="flex items-center gap-1">
          {e.daily && <span title="الدفتر اليومي محرّر" className="text-[10px]">📝</span>}
          {[
            { icon: Copy, fn: h.onDuplicate, t: "نفس الحصة لأفواج أخرى", cls: "text-sky-700 hover:bg-sky-50" },
            { icon: Pencil, fn: h.onEdit, t: "تعديل", cls: "text-emerald-700 hover:bg-emerald-50" },
            { icon: Trash2, fn: h.onDelete, t: "حذف", cls: "text-rose-600 hover:bg-rose-50" },
          ].map(({ icon: Icon, fn, t, cls }) => (
            <button
              key={t}
              type="button"
              title={t}
              aria-label={t}
              onClick={(ev) => {
                ev.stopPropagation();
                fn(e);
              }}
              className={`rounded border border-gray-200 bg-white p-0.5 opacity-0 shadow-2xs transition group-hover/slot:opacity-100 focus:opacity-100 ${cls}`}
            >
              <Icon className="h-3 w-3" />
            </button>
          ))}
        </div>
      </div>
      <h4 className="text-[12px] font-black leading-tight text-gray-900">{e.lessonTitle}</h4>
      {e.section && <p className="mt-0.5 line-clamp-1 text-[10px] font-medium text-gray-600">{e.section}</p>}
    </div>
  );
}

function Empty({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className="group flex h-full min-h-[64px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/50 p-2 text-gray-400 transition hover:border-emerald-400 hover:bg-emerald-50/60 hover:text-emerald-800"
    >
      <span className="text-[10px] font-medium group-hover:hidden">— فارغة —</span>
      <span className="hidden items-center gap-1 text-[11px] font-black text-emerald-700 group-hover:flex">
        <Plus className="h-3.5 w-3.5" />
        إضافة
      </span>
    </button>
  );
}

function Cell({ list, date, slot, dayName, h }: { list: WeeklyDiaryEntry[]; date: string; slot: Slot; dayName: string; h: Handlers }) {
  const found = entriesForSlot(list, slot);
  if (found.length === 0) return <Empty onClick={() => h.onAdd(date, slot)} label={`إضافة حصة ${dayName} (${slot.label})`} />;
  return (
    <div className="space-y-1">
      {found.map((e) => (
        <Card key={e.id} e={e} h={h} />
      ))}
    </div>
  );
}

const periodLabel = (s: Slot) => (s.period === "morning" ? "الفترة الصباحية" : "الفترة المسائية");

export default function WeeklyGrid({
  week,
  slots,
  byDate,
  orientation,
  today,
  ...h
}: Handlers & {
  week: SchoolWeek;
  slots: Slot[];
  byDate: Record<string, WeeklyDiaryEntry[]>;
  orientation: Orientation;
  today: string;
}) {
  const th = "border-l border-gray-300 last:border-l-0 px-3 py-2 text-center text-xs font-black";
  const td = "border-l border-gray-300 last:border-l-0 p-1.5 align-top";

  if (orientation === "days-as-cols") {
    return (
      <table className="w-full min-w-[900px] border-collapse text-right">
        <thead>
          <tr className="border-b border-gray-300 bg-gray-100 text-gray-800">
            <th className={`${th} w-32 bg-gray-200/90`}>التوقيت / اليوم</th>
            {week.days.map((d) => (
              <th key={d.dateStr} className={`${th} ${d.dateStr === today ? "bg-emerald-50 text-emerald-950" : "text-gray-900"}`}>
                <div className="flex items-center justify-center gap-1">
                  <span>{d.dayName}</span>
                  {d.dateStr === today && <span className="rounded bg-emerald-700 px-1.5 text-[9px] font-black text-white">اليوم</span>}
                </div>
                <div className="mt-0.5 text-[10px] font-bold text-gray-500">
                  {d.dayNum} {d.monthName}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {slots.map((s) => (
            <tr key={s.id} className="border-b border-gray-200">
              <td className="border-l border-gray-300 bg-gray-50 px-2 py-2 text-center font-mono text-xs font-black text-gray-900">
                <div>{s.label}</div>
                <span className={`font-sans text-[10px] font-bold ${s.period === "morning" ? "text-sky-700" : "text-amber-700"}`}>
                  {periodLabel(s)}
                </span>
              </td>
              {week.days.map((d) => (
                <td key={d.dateStr} className={`${td} min-w-[140px] max-w-[200px]`}>
                  <Cell list={byDate[d.dateStr] || []} date={d.dateStr} slot={s} dayName={d.dayName} h={h} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  return (
    <table className="w-full min-w-[900px] border-collapse text-right">
      <thead>
        <tr className="border-b border-gray-300 bg-gray-100 text-gray-800">
          <th className={`${th} w-28 bg-gray-200/90`}>اليوم / التوقيت</th>
          {slots.map((s) => (
            <th key={s.id} className={th}>
              <div className="font-mono">{s.label}</div>
              <div className={`text-[10px] font-bold ${s.period === "morning" ? "text-sky-700" : "text-amber-700"}`}>{periodLabel(s)}</div>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {week.days.map((d) => (
          <tr key={d.dateStr} className={`border-b border-gray-200 ${d.dateStr === today ? "bg-emerald-50/40" : ""}`}>
            <td className="border-l border-gray-300 bg-gray-50 px-2 py-2 text-center">
              <div className="flex items-center justify-center gap-1 text-xs font-black text-gray-900">
                {d.dayName}
                {d.dateStr === today && <span className="rounded bg-emerald-700 px-1.5 text-[9px] font-black text-white">اليوم</span>}
              </div>
              <div className="text-[10px] font-bold text-gray-500">
                {d.dayNum} {d.monthName}
              </div>
            </td>
            {slots.map((s) => (
              <td key={s.id} className={`${td} min-w-[140px]`}>
                <Cell list={byDate[d.dateStr] || []} date={d.dateStr} slot={s} dayName={d.dayName} h={h} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** نسخة الطباعة: جدول أسود بسيط بلا أزرار */
export function WeeklyPrintTable({
  week,
  slots,
  byDate,
  orientation,
}: {
  week: SchoolWeek;
  slots: Slot[];
  byDate: Record<string, WeeklyDiaryEntry[]>;
  orientation: Orientation;
}) {
  const cell = (date: string, s: Slot) =>
    entriesForSlot(byDate[date] || [], s).map((e) => (
      <div key={e.id} style={{ marginBottom: "1mm" }}>
        <div style={{ fontWeight: 700 }}>
          <span style={{ border: "0.6pt solid #000", padding: "0 3px", marginLeft: "3px" }}>{e.className}</span>
          {e.lessonTitle}
        </div>
        {e.section && <div style={{ fontSize: "7.5pt" }}>{e.section}</div>}
      </div>
    ));
  const head = { background: "#e5e7eb", fontWeight: 700, textAlign: "center" as const };
  const dayHead = (d: SchoolWeek["days"][number]) => (
    <>
      <div>{d.dayName}</div>
      <div style={{ fontSize: "7.5pt" }}>
        {d.dayNum} {d.monthName}
      </div>
    </>
  );

  return (
    <table style={{ fontSize: "8.5pt", tableLayout: "fixed" }}>
      {orientation === "days-as-cols" ? (
        <>
          <thead>
            <tr>
              <th style={{ ...head, width: "16mm" }}>التوقيت</th>
              {week.days.map((d) => (
                <th key={d.dateStr} style={head}>
                  {dayHead(d)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slots.map((s) => (
              <tr key={s.id} style={{ height: "24mm" }}>
                <td style={{ ...head, fontFamily: "Arial" }}>{s.label}</td>
                {week.days.map((d) => (
                  <td key={d.dateStr}>{cell(d.dateStr, s)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </>
      ) : (
        <>
          <thead>
            <tr>
              <th style={{ ...head, width: "20mm" }}>اليوم</th>
              {slots.map((s) => (
                <th key={s.id} style={{ ...head, fontFamily: "Arial" }}>
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {week.days.map((d) => (
              <tr key={d.dateStr} style={{ height: "26mm" }}>
                <td style={head}>{dayHead(d)}</td>
                {slots.map((s) => (
                  <td key={s.id}>{cell(d.dateStr, s)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </>
      )}
    </table>
  );
}
