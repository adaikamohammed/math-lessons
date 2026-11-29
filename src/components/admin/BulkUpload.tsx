"use client";

import { useRef, useState } from "react";
import { FolderUp, Loader2, X } from "lucide-react";
import { groupBulkFiles } from "@/lib/bulkGroup";
import type { Lesson, NotebookType } from "@/lib/types";

type Item = { path: string; name: string; file: File };
type Row = { key: string; title: string; number: string; files: Item[]; include: boolean };

// رفع جماعي: اختر مجلداً فيه مجلد فرعي لكل درس (مثال: «03 - الأعداد/صورة1.jpg») فيُنشأ كل درس بصوره تلقائياً
export function BulkUpload({
  level,
  type,
  startNumber,
  onCreated,
  onFinished,
}: {
  level: 1 | 2;
  type: NotebookType;
  startNumber: number;
  onCreated: (lesson: Lesson) => void;
  onFinished: () => void;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [log, setLog] = useState<string[]>([]);
  const folderRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef<HTMLInputElement>(null);

  const pick = (list: FileList | null) => {
    if (!list) return;
    const items: Item[] = Array.from(list).map((file) => ({
      file,
      name: file.name,
      path: (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name,
    }));
    const groups = groupBulkFiles(items);
    let next = startNumber;
    setRows(
      groups.map((g) => {
        const num = g.number ?? next;
        next = Math.max(next, num) + 1;
        return { key: g.key || "ملفات مختارة", title: g.title || "درس جديد", number: String(num), files: g.files, include: true };
      })
    );
    setLog([]);
    setStatus("");
  };

  const update = (i: number, patch: Partial<Row>) => setRows((r) => r.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));

  const run = async () => {
    const todo = rows.filter((r) => r.include && r.title.trim());
    if (!todo.length) return;
    setBusy(true);
    setLog([]);
    let ok = 0;
    for (const [n, row] of todo.entries()) {
      try {
        setStatus(`(${n + 1}/${todo.length}) إنشاء «${row.title}»...`);
        const res = await fetch("/api/lessons", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ level, type, number: Number(row.number) || startNumber + n, title: row.title.trim() }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "تعذر إنشاء الدرس");
        let lesson: Lesson = data.lesson;
        // ملف واحد في كل طلب لتفادي حد حجم الطلب
        for (const [k, it] of row.files.entries()) {
          setStatus(`(${n + 1}/${todo.length}) «${row.title}»: رفع ${k + 1} من ${row.files.length}`);
          const form = new FormData();
          form.append("lessonId", lesson.id);
          form.append("files", it.file, it.name);
          const up = await fetch("/api/upload", { method: "POST", body: form });
          const upData = await up.json().catch(() => ({}));
          if (!up.ok) throw new Error(upData.error || `تعذر رفع ${it.name}`);
          if (upData.lesson) lesson = upData.lesson;
        }
        onCreated(lesson);
        ok++;
        setLog((l) => [...l, `✓ ${row.title} (${row.files.length} ملف)`]);
      } catch (e) {
        setLog((l) => [...l, `✗ ${row.title}: ${e instanceof Error ? e.message : "فشل"}`]);
      }
    }
    setBusy(false);
    setStatus(`انتهى: نجح ${ok} من ${todo.length}`);
    if (ok > 0) {
      setRows([]);
      onFinished();
    }
  };

  return (
    <details className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
      <summary className="cursor-pointer text-xs font-black text-slate-800 flex items-center gap-2">
        <FolderUp className="w-4 h-4 text-emerald-600" /> رفع جماعي: عدة دروس دفعة واحدة من مجلد
      </summary>
      <div className="pt-3 space-y-3">
        <p className="text-xs text-slate-600 font-bold leading-relaxed">
          رتّب صورك في مجلدات، مجلد لكل درس، واكتب رقم الدرس وعنوانه في اسم المجلد، مثل «03 - الأعداد الطبيعية». تُرتَّب الصور داخل
          كل درس حسب أسمائها (img2 قبل img10).
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            ref={folderRef}
            type="file"
            multiple
            className="hidden"
            // @ts-expect-error سمة غير قياسية لاختيار مجلد كامل
            webkitdirectory=""
            onChange={(e) => {
              pick(e.target.files);
              e.target.value = "";
            }}
          />
          <input
            ref={filesRef}
            type="file"
            multiple
            accept="image/*,application/pdf"
            className="hidden"
            onChange={(e) => {
              pick(e.target.files);
              e.target.value = "";
            }}
          />
          <button type="button" disabled={busy} onClick={() => folderRef.current?.click()} className="px-3 py-2 rounded-xl bg-emerald-700 text-white text-xs font-black disabled:opacity-50">
            اختيار مجلد
          </button>
          <button type="button" disabled={busy} onClick={() => filesRef.current?.click()} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-black text-slate-700 disabled:opacity-50">
            أو اختيار ملفات (درس واحد)
          </button>
        </div>

        {rows.length > 0 && (
          <div className="space-y-2">
            {rows.map((r, i) => (
              <div key={r.key + i} className="flex flex-wrap items-center gap-2 border border-slate-200 rounded-xl p-2">
                <input type="checkbox" checked={r.include} onChange={(e) => update(i, { include: e.target.checked })} aria-label="تضمين" />
                <input value={r.number} onChange={(e) => update(i, { number: e.target.value })} inputMode="numeric" aria-label="رقم الدرس" className="w-14 text-xs font-black border border-slate-200 rounded-lg px-2 py-1.5" />
                <input value={r.title} onChange={(e) => update(i, { title: e.target.value })} aria-label="عنوان الدرس" className="flex-1 min-w-[10rem] text-xs font-bold border border-slate-200 rounded-lg px-2 py-1.5" />
                <span className="text-[12px] font-bold text-slate-500">{r.files.length} ملف</span>
                <button type="button" onClick={() => setRows((x) => x.filter((_, idx) => idx !== i))} aria-label="إزالة" className="text-slate-400 hover:text-red-600">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button type="button" disabled={busy} onClick={run} className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black disabled:opacity-60 flex items-center justify-center gap-2">
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {busy ? status : `إنشاء ${rows.filter((r) => r.include).length} دروس ورفع صورها`}
            </button>
          </div>
        )}

        {!busy && status && rows.length === 0 && <p className="text-xs font-bold text-slate-700">{status}</p>}
        {log.length > 0 && (
          <ul className="text-xs font-bold space-y-0.5">
            {log.map((l, i) => (
              <li key={i} className={l.startsWith("✗") ? "text-red-700" : "text-emerald-800"}>{l}</li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
