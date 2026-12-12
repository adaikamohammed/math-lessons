"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  DEFAULT_PRIVACY,
  hiddenView,
  parsePrivacy,
  PRIVACY_OPTIONS,
  PRIVACY_STORAGE_KEY,
  type HiddenView,
  type PrivacyKey,
  type PrivacyState,
} from "@/lib/screenPrivacy";

/** حالة الإخفاء محفوظة على هذا الجهاز فقط */
export function useScreenPrivacy() {
  const [state, setState] = useState<PrivacyState>(DEFAULT_PRIVACY);
  const loaded = useRef(false);

  useEffect(() => {
    setState(parsePrivacy(localStorage.getItem(PRIVACY_STORAGE_KEY)));
    loaded.current = true;
  }, []);

  useEffect(() => {
    if (loaded.current) localStorage.setItem(PRIVACY_STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const hidden = useMemo(() => hiddenView(state), [state]);
  return { state, setState, hidden };
}

/** نقاط تغطي قيمة مخفية داخل خانة إدخال (الخانة يجب أن تكون داخل عنصر relative) */
export function MaskDots({ show, className = "" }: { show: boolean; className?: string }) {
  if (!show) return null;
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute inset-0 flex items-center justify-center font-black tracking-widest text-slate-500 ${className}`}
    >
      •••
    </span>
  );
}

/** نص بديل لقيمة محسوبة مخفية */
export const HIDDEN_TEXT = "•••";

/** أسلوب خانة الإدخال المخفية: النص شفاف والمؤشر ظاهر، فيمكن الكتابة دون أن يظهر الرقم */
export const MASKED_INPUT_STYLE: React.CSSProperties = { color: "transparent", caretColor: "#0f172a", textShadow: "none" };
export const MASKED_INPUT_CLASS = "bg-slate-100 border-slate-300 border";

export function ScreenPrivacyButton({
  state,
  setState,
  hidden,
}: {
  state: PrivacyState;
  setState: (s: PrivacyState) => void;
  hidden: HiddenView;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const toggleKey = (k: PrivacyKey) => {
    const keys = state.keys.includes(k) ? state.keys.filter((x) => x !== k) : [...state.keys, k];
    setState({ ...state, keys });
  };

  const active = state.enabled && state.keys.length > 0;
  const extra = [
    hidden.continuousMonitoring && "المراقبة",
    hidden.termAverage && "المعدل",
    hidden.termAverage && "أثر الرفع على المعدل",
  ].filter(Boolean);

  return (
    <div className="relative" ref={ref}>
      <div className="flex items-center rounded-xl border overflow-hidden shadow-2xs">
        <button
          type="button"
          onClick={() => setState({ ...state, enabled: !state.enabled })}
          className={`px-3 py-2 text-xs font-black flex items-center gap-1.5 transition cursor-pointer ${
            active ? "bg-violet-700 text-white border-violet-700" : "bg-white text-slate-700 hover:bg-slate-50"
          }`}
          title="إخفاء نقاط مختارة عن أعين التلاميذ (على هذا الجهاز فقط)"
        >
          {active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          <span>{active ? "وضع التلاميذ: مفعّل" : "أمام التلاميذ"}</span>
        </button>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className={`px-2 py-2 text-xs font-black border-r ${active ? "bg-violet-800 text-white" : "bg-white text-slate-500 hover:bg-slate-50"}`}
          title="اختيار ما يُخفى"
        >
          ▾
        </button>
      </div>

      {open && (
        <div className="absolute z-40 mt-1 left-0 w-72 bg-white rounded-2xl border border-slate-200 shadow-xl p-3 space-y-2 text-right">
          <div className="text-xs font-black text-slate-900">ماذا أُخفي على الشاشة؟</div>
          {PRIVACY_OPTIONS.map((o) => (
            <label key={o.key} className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={state.keys.includes(o.key)}
                onChange={() => toggleKey(o.key)}
                className="w-4 h-4 accent-violet-700"
              />
              {o.label}
            </label>
          ))}
          {extra.length > 0 && (
            <p className="text-[10px] font-bold text-violet-800 bg-violet-50 rounded-lg p-2 leading-relaxed">
              يُخفى معها تلقائياً: {extra.join("، ")}، لأنها تكشف الأرقام المخفية.
            </p>
          )}
          <p className="text-[10px] font-bold text-slate-500 leading-relaxed">
            يمكنك الكتابة في الخانات المخفية كالعادة، لكن الأرقام لا تظهر. الإعداد محفوظ على هذا الجهاز فقط.
          </p>
          <button
            type="button"
            onClick={() => {
              setState({ ...state, enabled: true });
              setOpen(false);
            }}
            className="w-full py-1.5 rounded-lg bg-violet-700 text-white text-xs font-black"
          >
            تفعيل الإخفاء
          </button>
        </div>
      )}
    </div>
  );
}
