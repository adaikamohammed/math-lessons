"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Send, Smartphone, X } from "lucide-react";
import { PUSH_LIMITS } from "@/lib/pushLimits";

type Status = {
  configured: boolean;
  sentToday: number;
  maxPerDay: number;
  log: { id: string; title: string; audience: string; sentAt: string }[];
};

const AUDIENCES = [
  { value: "all", label: "كل التلاميذ والأولياء" },
  { value: "level-1", label: "السنة الأولى متوسط فقط" },
  { value: "level-2", label: "السنة الثانية متوسط فقط" },
];

const ROUTES = [
  { value: "/announcements", label: "الإعلانات" },
  { value: "/", label: "الصفحة الرئيسية" },
  { value: "/year/1", label: "دروس 1 متوسط" },
  { value: "/year/2", label: "دروس 2 متوسط" },
  { value: "/honor", label: "لوحة الشرف" },
  { value: "/parents", label: "أولياء أود استقبالهم" },
  { value: "/grades", label: "كشف النقاط" },
];

// إرسال إشعار إلى تطبيق الهاتف. لا يحوي اسم أي تلميذ، وللسقف اليومي حدّ يفرضه الخادم
export function PushPanel({ onClose }: { onClose: () => void }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState("all");
  const [route, setRoute] = useState("/announcements");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [mounted, setMounted] = useState(false);

  const load = () =>
    fetch("/api/admin/push", { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "تعذر التحميل");
        setStatus(d);
      })
      .catch((e: unknown) => setMsg({ ok: false, text: e instanceof Error ? e.message : "تعذر التحميل" }));

  useEffect(() => {
    setMounted(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    load();
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const send = async () => {
    if (!confirm(`إرسال الإشعار إلى «${AUDIENCES.find((a) => a.value === audience)?.label}»؟ لا يمكن التراجع بعد الإرسال.`)) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, audience, route }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "تعذر الإرسال");
      setMsg({ ok: true, text: "✓ أُرسل الإشعار" });
      setTitle("");
      setBody("");
      load();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "تعذر الإرسال" });
    } finally {
      setBusy(false);
    }
  };

  if (!mounted) return null;
  const limitReached = !!status && status.sentToday >= status.maxPerDay;

  return createPortal(
    <div className="fixed inset-0 z-[9999] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4" onClick={onClose}>
      <div className="bg-white rounded-3xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl border border-slate-100" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2 p-4 border-b border-slate-100 shrink-0">
          <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-emerald-600" /> إشعار لتطبيق الهاتف
          </h2>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3 overflow-y-auto">
          {status && !status.configured && (
            <p className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
              الإشعارات غير مُعدّة بعد على الخادم: أضف المتغير FCM_SERVICE_ACCOUNT_JSON في Vercel (الخطوات في docs/FIREBASE_SETUP.md).
            </p>
          )}

          <label className="block text-xs font-black text-slate-700">
            العنوان ({title.length}/{PUSH_LIMITS.maxTitle})
            <input
              value={title}
              maxLength={PUSH_LIMITS.maxTitle}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold"
              placeholder="مثال: موعد تصحيح الكراريس"
            />
          </label>
          <label className="block text-xs font-black text-slate-700">
            النص ({body.length}/{PUSH_LIMITS.maxBody})
            <textarea
              value={body}
              maxLength={PUSH_LIMITS.maxBody}
              onChange={(e) => setBody(e.target.value)}
              rows={3}
              className="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold"
              placeholder="لا تكتب أسماء تلاميذ في الإشعار"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs font-black text-slate-700">
              إلى من؟
              <select value={audience} onChange={(e) => setAudience(e.target.value)} className="mt-1 w-full border border-slate-200 rounded-xl px-2 py-2 text-xs font-bold bg-white">
                {AUDIENCES.map((a) => (
                  <option key={a.value} value={a.value}>{a.label}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-black text-slate-700">
              يفتح عند الضغط
              <select value={route} onChange={(e) => setRoute(e.target.value)} className="mt-1 w-full border border-slate-200 rounded-xl px-2 py-2 text-xs font-bold bg-white">
                {ROUTES.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </label>
          </div>

          {msg && (
            <p className={`text-xs font-bold rounded-xl px-3 py-2 ${msg.ok ? "text-emerald-800 bg-emerald-50" : "text-red-700 bg-red-50"}`}>{msg.text}</p>
          )}

          <button
            type="button"
            onClick={send}
            disabled={busy || !title.trim() || !body.trim() || limitReached || (status ? !status.configured : true)}
            className="w-full flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-black rounded-xl py-2.5"
          >
            <Send className="w-4 h-4" /> {busy ? "جارٍ الإرسال..." : "إرسال الإشعار"}
          </button>
          {status && (
            <p className="text-[12px] font-bold text-slate-500 text-center">
              أُرسل اليوم {status.sentToday} من {status.maxPerDay}
            </p>
          )}

          {status && status.log.length > 0 && (
            <div className="border-t border-slate-100 pt-3 space-y-1">
              <h3 className="text-xs font-black text-slate-800">آخر الإشعارات</h3>
              {status.log.map((l) => (
                <div key={l.id} className="flex justify-between gap-2 text-xs font-bold text-slate-600">
                  <span className="truncate">{l.title}</span>
                  <span className="shrink-0 text-slate-400">{new Date(l.sentAt).toLocaleString("ar-DZ", { dateStyle: "short", timeStyle: "short" })}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
