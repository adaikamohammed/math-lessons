"use client";

import { useEffect, useRef, useState } from "react";
import { FileText, Loader2 } from "lucide-react";

// معاينة الصفحة الأولى من ملف PDF قبل أي ضغط (تُحمَّل عند اقتراب البطاقة من الشاشة فقط)
export function PdfThumb({ url, title }: { url: string; title?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [pages, setPages] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let cancelled = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        setState("loading");
        (async () => {
          try {
            const pdfjs = await import("pdfjs-dist");
            pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
            const doc = await pdfjs.getDocument({ url }).promise;
            const page = await doc.getPage(1);
            const width = Math.min(el.clientWidth || 360, 640);
            const base = page.getViewport({ scale: 1 });
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const vp = page.getViewport({ scale: (width / base.width) * dpr });
            const c = canvas.current;
            if (!c || cancelled) return;
            c.width = vp.width;
            c.height = vp.height;
            c.style.width = "100%";
            c.style.aspectRatio = `${vp.width} / ${vp.height}`;
            await page.render({ canvas: c, canvasContext: c.getContext("2d")!, viewport: vp }).promise;
            if (!cancelled) { setPages(doc.numPages); setState("ok"); }
          } catch {
            if (!cancelled) setState("error");
          }
        })();
      },
      { rootMargin: "300px" }
    );
    io.observe(el);
    return () => { cancelled = true; io.disconnect(); };
  }, [url]);

  return (
    <div ref={box} className="relative rounded-xl border border-slate-200 bg-slate-50 overflow-hidden min-h-[140px]" aria-label={title ? `معاينة ${title}` : "معاينة الملف"}>
      <canvas ref={canvas} className={state === "ok" ? "block bg-white" : "hidden"} />
      {state === "ok" && pages > 1 && (
        <span className="absolute bottom-2 left-2 text-[10px] font-black bg-black/60 text-white rounded-md px-2 py-0.5">الصفحة 1 من {pages}</span>
      )}
      {(state === "idle" || state === "loading") && (
        <div className="absolute inset-0 flex items-center justify-center text-slate-400"><Loader2 className="w-6 h-6 animate-spin" /></div>
      )}
      {state === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-slate-400 text-[11px] font-bold"><FileText className="w-8 h-8" /> تعذّرت المعاينة، يمكنك تحميل الملف</div>
      )}
    </div>
  );
}
