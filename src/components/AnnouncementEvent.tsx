"use client";

import { useEffect, useState } from "react";
import { classesText, eventLine } from "@/lib/announcements";
import type { Announcement } from "@/lib/types";

/** سطر «📅 الموعد — بعد N أيام • الأفواج» تحت الإعلان */
export default function AnnouncementEvent({ a, compact }: { a: Pick<Announcement, "eventDate" | "eventTime" | "classes">; compact?: boolean }) {
  const [today, setToday] = useState("");
  useEffect(() => {
    const d = new Date();
    setToday(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
  }, []);
  if (!a.eventDate && !a.classes?.length) return null;
  const line = today ? eventLine(a, today) : null;
  return (
    <span className={`flex flex-wrap items-center gap-1.5 font-black ${compact ? "mt-0.5 text-[10px]" : "text-[11px]"}`}>
      {line && <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-indigo-800">📅 {line}</span>}
      {a.classes?.length ? <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-slate-700">👥 {classesText(a.classes)}</span> : null}
    </span>
  );
}
