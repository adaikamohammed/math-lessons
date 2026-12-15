"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { classColorKey, type ClassColorKey } from "@/lib/diary";
import type { DiarySettings, MonthlyPlan, ProgressionPlan, WeeklyDiaryEntry } from "@/lib/types";
import type { InternshipNotebook } from "@/lib/internship";
import type { ReadinessChecks } from "@/lib/readiness";
import type { Timetable } from "@/lib/timetable";
import type { OrgCalendar } from "@/lib/calendar";

// أصناف Tailwind كاملة (لا تُركّب ديناميكياً حتى لا يحذفها المترجم)
export const CLASS_COLORS: Record<ClassColorKey, { card: string; badge: string }> = {
  emerald: { card: "bg-emerald-50 border-emerald-300 text-emerald-950", badge: "bg-emerald-700 text-white" },
  sky: { card: "bg-sky-50 border-sky-300 text-sky-950", badge: "bg-sky-700 text-white" },
  amber: { card: "bg-amber-50 border-amber-300 text-amber-950", badge: "bg-amber-700 text-white" },
  purple: { card: "bg-purple-50 border-purple-300 text-purple-950", badge: "bg-purple-700 text-white" },
  rose: { card: "bg-rose-50 border-rose-300 text-rose-950", badge: "bg-rose-700 text-white" },
  indigo: { card: "bg-indigo-50 border-indigo-300 text-indigo-950", badge: "bg-indigo-700 text-white" },
  teal: { card: "bg-teal-50 border-teal-300 text-teal-950", badge: "bg-teal-700 text-white" },
};

export function classColors(className: string) {
  return CLASS_COLORS[classColorKey(className)];
}

export function ClassBadge({ className, small }: { className: string; small?: boolean }) {
  return (
    <span className={`${small ? "text-[10px] px-1.5" : "text-xs px-2"} py-0.5 rounded font-black ${classColors(className).badge}`}>
      {className}
    </span>
  );
}

export type PlatformLesson = { id: string; title: string; section?: string; field?: string; level?: number; type?: string; number?: number };

type DiaryPayload = { entries: WeeklyDiaryEntry[]; settings: DiarySettings; lessons: PlatformLesson[]; progression?: ProgressionPlan[];
  monthlyPlans?: MonthlyPlan[];
  internship?: InternshipNotebook | null;
  readiness?: ReadinessChecks;
  timetable?: Timetable | null;
  calendar?: OrgCalendar | null;
};

/** تحميل الدفتر وحفظه (تحديث متفائل ثم اعتماد ما يرده الخادم) */
export function useDiary() {
  const [entries, setEntries] = useState<WeeklyDiaryEntry[]>([]);
  const [settings, setSettings] = useState<DiarySettings>({});
  const [lessons, setLessons] = useState<PlatformLesson[]>([]);
  const [progression, setProgression] = useState<ProgressionPlan[]>([]);
  const [monthlyPlans, setMonthlyPlans] = useState<MonthlyPlan[]>([]);
  const [internship, setInternship] = useState<InternshipNotebook | null>(null);
  const [readiness, setReadiness] = useState<ReadinessChecks>({});
  const [timetable, setTimetable] = useState<Timetable | null>(null);
  const [calendar, setCalendar] = useState<OrgCalendar | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unauthorized" | "error">("loading");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  const apply = useCallback((p: DiaryPayload) => {
    setEntries(p.entries || []);
    setSettings(p.settings || {});
    setLessons(p.lessons || []);
    setProgression(p.progression || []);
    setMonthlyPlans(p.monthlyPlans || []);
    setInternship(p.internship || null);
    setReadiness(p.readiness || {});
    setTimetable(p.timetable || null);
    setCalendar(p.calendar || null);
  }, []);

  const notify = useCallback((ok: boolean, text: string) => {
    setToast({ ok, text });
    setTimeout(() => setToast((t) => (t?.text === text ? null : t)), 3500);
  }, []);

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/diary", { cache: "no-store" })
      .then(async (r) => {
        if (!alive) return;
        if (r.status === 401) return setStatus("unauthorized");
        if (!r.ok) return setStatus("error");
        apply(await r.json());
        setStatus("ready");
      })
      .catch(() => alive && setStatus("error"));
    return () => {
      alive = false;
    };
  }, [apply]);

  const send = useCallback(
    async (method: "PUT" | "POST", body: unknown, okText: string) => {
      setSaving(true);
      try {
        const r = await fetch("/api/admin/diary", {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "فشل الحفظ");
        apply(j);
        notify(true, okText);
        return j as DiaryPayload & { imported?: { added: number; updated: number; skipped: number } };
      } catch (e) {
        notify(false, e instanceof Error ? e.message : "فشل الحفظ");
        return null;
      } finally {
        setSaving(false);
      }
    },
    [apply, notify]
  );

  const save = useCallback(
    (upsert: WeeklyDiaryEntry[], remove: string[] = [], okText = "تم الحفظ ✅") => {
      // تحديث فوري على الشاشة
      setEntries((prev) => {
        const ids = new Set(upsert.map((e) => e.id));
        return [...prev.filter((e) => !ids.has(e.id) && !remove.includes(e.id)), ...upsert];
      });
      return send("PUT", { upsert, remove }, okText);
    },
    [send]
  );

  const saveSettings = useCallback((s: DiarySettings) => send("PUT", { settings: s }, "تم حفظ الترويسة ✅"), [send]);
  const importJusoor = useCallback((jusoor: unknown) => send("POST", { jusoor }, "تم الاستيراد ✅"), [send]);
  const saveProgression = useCallback((plan: ProgressionPlan) => send("PUT", { progression: plan }, "تم حفظ التدرج ✅"), [send]);

  const saveMonthly = useCallback((plan: MonthlyPlan) => send("PUT", { monthly: plan }, "تم حفظ المخطط الشهري ✅"), [send]);
  const saveInternship = useCallback((nb: InternshipNotebook) => send("PUT", { internship: nb }, "تم حفظ دفتر التربص ✅"), [send]);
  const saveCalendar = useCallback((c: OrgCalendar, ok = "تم حفظ الرزنامة ✅") => send("PUT", { calendar: c }, ok), [send]);
  const saveTimetable = useCallback((t: Timetable) => send("PUT", { timetable: t }, "تم حفظ جدول التوقيت ✅"), [send]);
  const saveReadiness = useCallback((c: ReadinessChecks) => send("PUT", { readiness: c }, "تم الحفظ ✅"), [send]);

  return {
    entries,
    settings,
    lessons,
    progression,
    monthlyPlans,
    internship,
    readiness,
    timetable,
    calendar,
    status,
    saving,
    toast,
    notify,
    save,
    saveSettings,
    importJusoor,
    saveProgression,
    saveMonthly,
    saveInternship,
    saveReadiness,
    saveTimetable,
    saveCalendar,
  };
}

export function DiaryGate({ status }: { status: string }) {
  if (status === "loading") {
    return <div className="py-24 text-center text-sm font-bold text-slate-500">جاري التحميل…</div>;
  }
  if (status === "unauthorized") {
    return (
      <div className="py-24 text-center space-y-3">
        <p className="text-sm font-bold text-slate-700">هذه الصفحة خاصة بالأستاذ.</p>
        <Link href="/admin" className="inline-block rounded-xl bg-emerald-700 px-4 py-2 text-xs font-black text-white">
          تسجيل الدخول من لوحة التحكم
        </Link>
      </div>
    );
  }
  return <div className="py-24 text-center text-sm font-bold text-rose-600">تعذر تحميل الدفتر، أعد تحميل الصفحة.</div>;
}

export function Toast({ toast }: { toast: { ok: boolean; text: string } | null }) {
  if (!toast) return null;
  return (
    <div
      className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-[9000] rounded-xl px-4 py-2.5 text-xs font-black shadow-lg print:hidden ${
        toast.ok ? "bg-emerald-700 text-white" : "bg-rose-600 text-white"
      }`}
    >
      {toast.text}
    </div>
  );
}
