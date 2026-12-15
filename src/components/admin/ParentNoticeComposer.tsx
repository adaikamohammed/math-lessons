"use client";

import { useEffect, useMemo, useState } from "react";
import { DEFAULT_CLASSES, parseYmd, periodStart } from "@/lib/diary";
import { countdown, longDate, noticePush, remedialTemplate, testTemplate } from "@/lib/announcements";
import type { Timetable } from "@/lib/timetable";

type Kind = "فرض" | "اختبار" | "معالجة";

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** إعلان سريع للأولياء: موعد فرض/اختبار أو حصة معالجة، بنص جاهز يُعدَّل قبل النشر */
export default function ParentNoticeComposer({ onPublished }: { onPublished?: () => void }) {
  const [kind, setKind] = useState<Kind>("فرض");
  const [classes, setClasses] = useState<string[]>([]);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [topics, setTopics] = useState("");
  const [weekly, setWeekly] = useState(false);
  const [pinned, setPinned] = useState(true);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [timetable, setTimetable] = useState<Timetable | null>(null);
  const [push, setPush] = useState<{ configured: boolean; left: number } | null>(null);
  const [withPush, setWithPush] = useState(false);

  // جدول التوقيت لاقتراح الساعة
  useEffect(() => {
    fetch("/api/admin/push", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setPush({ configured: !!d.configured, left: Math.max(0, d.maxPerDay - d.sentToday) }))
      .catch(() => {});
    fetch("/api/admin/diary", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((p) => p?.timetable && setTimetable(p.timetable))
      .catch(() => {});
  }, []);

  const suggestedTime = useMemo(() => {
    if (!timetable || !date) return "";
    const dow = parseYmd(date).getDay();
    const slots = timetable.slots
      .filter((x) => x.day === dow && (kind === "معالجة" ? x.kind === "remedial" : classes.includes(x.className) && x.kind !== "remedial"))
      .sort((a, b) => (periodStart(a.periodTime) ?? 0) - (periodStart(b.periodTime) ?? 0));
    return slots[0]?.periodTime.slice(0, 5) || "";
  }, [timetable, date, classes, kind]);

  const generated = useMemo(() => {
    if (!date) return null;
    return kind === "معالجة"
      ? remedialTemplate({ classes, date, time: time || suggestedTime, topic: topics, weekly })
      : testTemplate({ kind, classes, date, time: time || suggestedTime, topics });
  }, [kind, classes, date, time, suggestedTime, topics, weekly]);

  useEffect(() => {
    if (generated && !touched) {
      setTitle(generated.title);
      setContent(generated.content);
    }
  }, [generated, touched]);

  const toggleClass = (c: string) => setClasses((l) => (l.includes(c) ? l.filter((x) => x !== c) : [...l, c]));

  const reset = () => {
    setClasses([]);
    setDate("");
    setTime("");
    setTopics("");
    setWeekly(false);
    setTitle("");
    setContent("");
    setTouched(false);
  };

  const publish = async () => {
    if (!date || !title.trim() || !content.trim()) return setMsg({ ok: false, text: "اختر التاريخ وراجع النص" });
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          category: kind === "معالجة" ? "remedial" : "test",
          date: longDate(date),
          pinned,
          classes,
          eventTime: time || suggestedTime || null,
          // حصة أسبوعية متكررة لا تنتهي بتاريخ
          eventDate: kind === "معالجة" && weekly ? null : date,
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "تعذر النشر");
      let pushText = "";
      if (withPush && push?.configured && push.left > 0) {
        const n = noticePush({ kind, classes, date, time: time || suggestedTime || undefined, weekly: kind === "معالجة" && weekly });
        const pr = await fetch("/api/admin/push", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...n, route: "/announcements" }),
        });
        const pj = await pr.json().catch(() => ({}));
        pushText = pr.ok ? " • وأُرسل إشعار للهواتف 📲" : ` • لم يُرسل الإشعار: ${pj.error || "خطأ"}`;
        if (pr.ok) setPush((x) => (x ? { ...x, left: x.left - 1 } : x));
      }
      setMsg({ ok: true, text: `نُشر الإعلان ✅ يظهر في الصفحة الرئيسية وصفحة الإعلانات وتطبيق الهاتف${pushText}` });
      reset();
      onPublished?.();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "تعذر النشر" });
    } finally {
      setBusy(false);
    }
  };

  const chip = (on: boolean) => `rounded-lg border px-2.5 py-1 text-xs font-black transition ${on ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`;

  return (
    <div className="space-y-3 rounded-2xl border-2 border-indigo-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 pb-2">
        <span className="text-xs font-black text-indigo-950">⚡ إعلان سريع للأولياء</span>
        <span className="text-[10px] font-bold text-slate-500">يختفي تلقائياً بعد يوم الموعد</span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(["فرض", "اختبار", "معالجة"] as Kind[]).map((k) => (
          <button key={k} type="button" onClick={() => setKind(k)} className={chip(kind === k)}>
            {k === "فرض" ? "📝 موعد فرض" : k === "اختبار" ? "🗓️ موعد اختبار" : "🩹 حصة معالجة"}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="font-black text-slate-600">الأفواج:</span>
        {DEFAULT_CLASSES.map((c) => (
          <button key={c} type="button" onClick={() => toggleClass(c)} className={chip(classes.includes(c))}>
            {c}
          </button>
        ))}
        <span className="text-[10px] font-bold text-slate-400">{classes.length ? "" : "(لا شيء = كل الأفواج)"}</span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <label className="space-y-1 text-[11px] font-black text-slate-600">
          التاريخ
          <input type="date" value={date} min={todayStr()} onChange={(e) => setDate(e.target.value)} className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs" />
          {date && <span className="block text-[10px] text-indigo-700">{longDate(date)} — {countdown(date, todayStr())}</span>}
        </label>
        <label className="space-y-1 text-[11px] font-black text-slate-600">
          الساعة
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} placeholder={suggestedTime} className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs" />
          {!time && suggestedTime && <span className="block text-[10px] text-slate-500">من جدول التوقيت: {suggestedTime}</span>}
        </label>
        <label className="space-y-1 text-[11px] font-black text-slate-600">
          {kind === "معالجة" ? "الموضوع (اختياري)" : "الدروس المعنية (اختياري)"}
          <input
            value={topics}
            onChange={(e) => setTopics(e.target.value)}
            placeholder={kind === "معالجة" ? "مثلاً: العمليات على الأعداد العشرية" : "مثلاً: الموارد 10 إلى 14"}
            className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-3 text-xs font-bold text-slate-700">
        {kind === "معالجة" && (
          <label className="flex items-center gap-1.5">
            <input type="checkbox" checked={weekly} onChange={(e) => setWeekly(e.target.checked)} className="h-4 w-4 accent-indigo-600" />
            حصة أسبوعية متكررة (لا تنتهي)
          </label>
        )}
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} className="h-4 w-4 accent-indigo-600" />
          تثبيت في الأعلى
        </label>
      </div>

      {generated && (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center justify-between text-[11px] font-black text-slate-600">
            <span>النص (يمكنك تعديله)</span>
            {touched && (
              <button type="button" onClick={() => setTouched(false)} className="text-indigo-700 underline">
                إعادة التوليد
              </button>
            )}
          </div>
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setTouched(true);
            }}
            className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-black"
          />
          <textarea
            value={content}
            rows={4}
            onChange={(e) => {
              setContent(e.target.value);
              setTouched(true);
            }}
            className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs leading-relaxed"
          />
        </div>
      )}

      <label className={`flex items-start gap-2 rounded-xl border p-2 text-xs font-bold ${push?.configured && push.left > 0 ? "border-sky-200 bg-sky-50 text-sky-900" : "border-slate-200 bg-slate-50 text-slate-400"}`}>
        <input
          type="checkbox"
          checked={withPush && !!push?.configured && push.left > 0}
          disabled={!push?.configured || push.left <= 0}
          onChange={(e) => setWithPush(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-sky-700"
        />
        <span>
          📲 أرسل أيضاً إشعاراً لهواتف {classes.length ? "الفوج المعني (حسب المستوى)" : "الجميع"}
          <span className="block text-[10px] font-medium">
            {!push
              ? "…"
              : !push.configured
                ? "الإشعارات غير مفعّلة على الخادم بعد (تحتاج إعداد Firebase)."
                : push.left > 0
                  ? `متبقٍ اليوم: ${push.left} من الحد اليومي. نص قصير بلا أسماء، يفتح صفحة الإعلانات.`
                  : "بلغت الحد اليومي للإشعارات."}
          </span>
        </span>
      </label>

      {msg && <p className={`text-xs font-black ${msg.ok ? "text-emerald-700" : "text-rose-700"}`}>{msg.text}</p>}

      <button
        type="button"
        disabled={busy || !date}
        onClick={publish}
        className="w-full rounded-xl bg-indigo-700 py-2.5 text-xs font-black text-white hover:bg-indigo-800 disabled:opacity-50"
      >
        {busy ? "جاري النشر..." : "📢 نشر الإعلان للأولياء"}
      </button>
    </div>
  );
}
