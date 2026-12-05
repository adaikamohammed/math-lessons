"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Link2, MessageCircle, Share2, Star } from "lucide-react";
import { getOrCreateClientIdentity } from "@/lib/analyticsClient";

type Summary = { average: number; count: number; mine: number };

// مشاركة الدرس (واتساب/نسخ الرابط/مشاركة النظام) وتقييمه بالنجوم — متاحة لأي زائر
export function LessonShareRate({ lessonId, title }: { lessonId: string; title: string }) {
  const [sum, setSum] = useState<Summary>({ average: 0, count: 0, mine: 0 });
  const [hover, setHover] = useState(0);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [thanks, setThanks] = useState(false);

  const deviceId = useCallback(() => getOrCreateClientIdentity().visitorId, []);

  useEffect(() => {
    fetch(`/api/lessons/${encodeURIComponent(lessonId)}/rate?device=${encodeURIComponent(deviceId())}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setSum({ average: d.average || 0, count: d.count || 0, mine: d.mine || 0 }))
      .catch(() => {});
  }, [lessonId, deviceId]);

  const rate = async (stars: number) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/lessons/${encodeURIComponent(lessonId)}/rate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stars, deviceId: deviceId() }),
      });
      if (res.ok) {
        const d = await res.json();
        setSum({ average: d.average || 0, count: d.count || 0, mine: d.mine || stars });
        setThanks(true);
        setTimeout(() => setThanks(false), 2500);
      }
    } finally {
      setBusy(false);
    }
  };

  const url = () => (typeof window !== "undefined" ? `${window.location.origin}/lesson/${lessonId}` : "");
  const text = () => `📘 ${title}\n${url()}`;

  const share = async () => {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title, text: title, url: url() });
        return;
      } catch {
        /* أُلغيت المشاركة: نكمل بالنسخ */
      }
    }
    copy();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("انسخ الرابط:", url());
    }
  };

  const shown = hover || sum.mine;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-2xs p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5" dir="ltr" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              disabled={busy}
              onMouseEnter={() => setHover(n)}
              onClick={() => rate(n)}
              aria-label={`${n} من 5 نجوم`}
              className="p-0.5 active:scale-90 transition"
            >
              <Star className={`w-6 h-6 ${n <= shown ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
            </button>
          ))}
        </div>
        <div className="text-[11px] font-bold text-slate-500">
          {sum.count > 0 ? (
            <>
              <span className="text-amber-600 font-black">{sum.average.toLocaleString("ar-DZ")}</span> / 5 · {sum.count} تقييم
            </>
          ) : (
            "كن أول من يقيّم هذا الدرس"
          )}
          {thanks && <span className="text-emerald-600 mr-2">شكراً لتقييمك ✓</span>}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(text())}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 min-w-[110px] py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-black flex items-center justify-center gap-1.5 hover:bg-emerald-100"
        >
          <MessageCircle className="w-4 h-4" /> واتساب
        </a>
        <button
          type="button"
          onClick={copy}
          className="flex-1 min-w-[110px] py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-black flex items-center justify-center gap-1.5 hover:bg-slate-100"
        >
          {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Link2 className="w-4 h-4" />}
          {copied ? "تم النسخ" : "نسخ الرابط"}
        </button>
        <button
          type="button"
          onClick={share}
          className="flex-1 min-w-[110px] py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-black flex items-center justify-center gap-1.5 hover:bg-indigo-100"
        >
          <Share2 className="w-4 h-4" /> مشاركة
        </button>
      </div>
    </div>
  );
}
