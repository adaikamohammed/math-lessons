"use client";

import {
  useEffect,
  useState,
} from "react";
import {
  createPortal,
} from "react-dom";
import {
  Loader2,
  Pencil,
  X,
  AlertCircle,
  Users,
  OctagonAlert,
} from "lucide-react";
import {
  HONOR_CLASSES,
  type ParentSummons,
  type HonorStudent,
  type Penalty,
} from "@/lib/types";

/* ---------------- 6. نافذة تعديل موعد استقبال الولي ---------------- */
export function EditSummonsModal({
  summons,
  onClose,
  onSuccess,
}: {
  summons: ParentSummons;
  onClose: () => void;
  onSuccess: (updated: ParentSummons) => void;
}) {
  const [studentName, setStudentName] = useState(summons.studentName);
  const [className, setClassName] = useState(summons.className);
  const [notes, setNotes] = useState(summons.notes || "");
  const [isExtraSunday, setIsExtraSunday] = useState(Boolean(summons.isUrgent));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !className.trim()) {
      setErr("اسم التلميذ والفوج مطلوبان");
      return;
    }

    setBusy(true);
    setErr("");

    try {
      const res = await fetch("/api/summons", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: summons.id,
          studentName: studentName.trim(),
          className: className.trim(),
          notes: notes.trim() || undefined,
          isUrgent: isExtraSunday,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل التعديل");

      onSuccess(data.summons);
    } catch (e: any) {
      setErr(e.message || "حدث خطأ أثناء تعديل البيانات");
    } finally {
      setBusy(false);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <form
        onSubmit={submit}
        className="bg-white rounded-3xl max-w-sm w-full shadow-2xl border border-slate-100 flex flex-col max-h-[88vh] sm:max-h-[85vh] overflow-hidden text-right"
        dir="rtl"
      >
        {/* Fixed Header */}
        <div className="flex items-center justify-between p-4 sm:px-5 sm:py-3.5 border-b border-slate-100 bg-white shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
              <Pencil className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-800">تعديل موعد استقبال ولي التلميذ 🤝</h3>
              <p className="text-[10px] text-slate-400">تحديث بيانات الاستدعاء والملاحظات</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3.5">
          {err && (
            <div className="p-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{err}</span>
            </div>
          )}

          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">اسم التلميذ:</label>
                <input
                  className="input text-xs font-bold"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  required
                />
              </div>
              <div className="col-span-1">
                <label className="text-xs font-bold text-slate-700 block mb-1">الفوج:</label>
                <input
                  className="input text-xs text-center font-black text-sky-700 bg-sky-50/50 border-sky-200"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">ملاحظة الأستاذ لولي الأمر:</label>
              <textarea
                className="input text-xs min-h-[60px]"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="اكتب ملاحظة ودية لولي الأمر أو سبب اللقاء..."
              />
            </div>

            <label className="flex items-center gap-2 p-2 rounded-xl bg-sky-50/70 border border-sky-200 cursor-pointer">
              <input
                type="checkbox"
                className="w-4 h-4 text-sky-600 rounded border-slate-300"
                checked={isExtraSunday}
                onChange={(e) => setIsExtraSunday(e.target.checked)}
              />
              <span className="text-xs font-bold text-sky-950">
                توقيت إضافي: الأحد صباحاً (08:00 إلى 09:00)
              </span>
            </label>
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="p-3 sm:p-4 border-t border-slate-100 bg-slate-50 shrink-0 flex gap-2">
          <button
            type="submit"
            disabled={busy}
            className="btn-primary flex-1 py-2.5 text-xs bg-sky-600 hover:bg-sky-700 flex items-center justify-center gap-1.5"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "حفظ التعديل"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
          >
            إلغاء
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}

/* ---------------- 7. نافذة تأكيد إزالة اسم من قائمة الاستقبال ---------------- */
export function DeleteSummonsModal({
  summons,
  onClose,
  onSuccess,
}: {
  summons: ParentSummons;
  onClose: () => void;
  onSuccess: (deletedId: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const submitDelete = async () => {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch(`/api/summons?id=${encodeURIComponent(summons.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل الحذف");
      onSuccess(summons.id);
    } catch (e: any) {
      setErr(e.message || "حدث خطأ أثناء محاولة الحذف");
    } finally {
      setBusy(false);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-sm w-full space-y-4 shadow-2xl border border-slate-100 text-center fade-up" dir="rtl">
        <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto">
          <Users className="w-6 h-6" />
        </div>

        <div>
          <h3 className="font-extrabold text-sm text-slate-900">إزالة اسم التلميذ من قائمة الاستقبال</h3>
          <p className="text-xs font-bold text-slate-700 mt-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            التلميذ: {summons.studentName} (فوج {summons.className})
          </p>
          <p className="text-[11px] text-slate-500 mt-2">
            هل تم اللقاء مع ولي الأمر أو التواصل وترغب في إزالة اسمه من قائمة الاستقبال؟
          </p>
        </div>

        {err && (
          <div className="p-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-bold">
            {err}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button
            disabled={busy}
            onClick={submitDelete}
            className="flex-1 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition flex items-center justify-center gap-1 shadow-sm"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "نعم، إزالة من القائمة"}
          </button>
          <button
            disabled={busy}
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
          >
            إلغاء وتراجع
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ---------------- 8. نافذة تعديل تلميذ في لوحة الشرف ---------------- */
export function EditHonorModal({
  honor,
  onClose,
  onSuccess,
}: {
  honor: HonorStudent;
  onClose: () => void;
  onSuccess: (updated: HonorStudent) => void;
}) {
  const [studentName, setStudentName] = useState(honor.studentName);
  const [className, setClassName] = useState(honor.className);
  const [notes, setNotes] = useState(honor.notes || "");
  const [badge, setBadge] = useState(honor.badge || "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !className.trim()) {
      setErr("اسم التلميذ والقسم مطلوبان");
      return;
    }

    setBusy(true);
    setErr("");

    try {
      const res = await fetch("/api/honors", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: honor.id,
          studentName: studentName.trim(),
          className: className.trim(),
          notes: notes.trim() || undefined,
          badge: badge.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل التعديل");

      onSuccess(data.honor);
    } catch (e: any) {
      setErr(e.message || "حدث خطأ أثناء محاولة التعديل");
    } finally {
      setBusy(false);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <form
        onSubmit={submit}
        className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 flex flex-col max-h-[88vh] sm:max-h-[85vh] overflow-hidden text-right"
        dir="rtl"
      >
        {/* Fixed Header */}
        <div className="flex items-center justify-between p-4 sm:px-5 sm:py-3.5 border-b border-slate-100 bg-white shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-sm">
              🏆
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-800">تعديل بيانات التلميذ في لوحة الشرف</h3>
              <p className="text-[10px] text-slate-400">تحديث اللقب والوسام التشجيعي</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3.5">
          {err && (
            <div className="p-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-bold">{err}</div>
          )}

          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">اسم التلميذ:</label>
                <input
                  className="input text-xs"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  required
                />
              </div>

              <div className="col-span-1">
                <label className="text-xs font-bold text-slate-700 block mb-1">القسم:</label>
                <select
                  className="input text-xs font-black text-amber-900 bg-amber-50/40 border-amber-200"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  required
                >
                  {HONOR_CLASSES.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">وسام / لقب تشجيعي:</label>
              <input
                className="input text-xs"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="مثال: ⭐ نجم الرياضيات"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                ملاحظة تشجيعية (اختيارية):
              </label>
              <textarea
                className="input text-xs min-h-[60px]"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="اكتب ملاحظة إن أردت..."
              />
            </div>
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="p-3 sm:p-4 border-t border-slate-100 bg-slate-50 shrink-0 flex gap-2">
          <button
            type="submit"
            disabled={busy}
            className="btn-primary flex-1 py-2.5 text-xs bg-amber-500 hover:bg-amber-600 flex items-center justify-center gap-1.5"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "حفظ التعديل"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
          >
            إلغاء
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}

/* ---------------- 9. نافذة تأكيد حذف تلميذ من لوحة الشرف ---------------- */
export function DeleteHonorModal({
  honor,
  onClose,
  onSuccess,
}: {
  honor: HonorStudent;
  onClose: () => void;
  onSuccess: (deletedId: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const submitDelete = async () => {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch(`/api/honors?id=${encodeURIComponent(honor.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل الحذف");
      onSuccess(honor.id);
    } catch (e: any) {
      setErr(e.message || "حدث خطأ أثناء محاولة الحذف");
    } finally {
      setBusy(false);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-sm w-full space-y-4 shadow-2xl border border-slate-100 text-center fade-up" dir="rtl">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto text-xl">
          ⭐
        </div>

        <div>
          <h3 className="font-extrabold text-sm text-slate-900">إزالة تلميذ من لوحة الشرف</h3>
          <p className="text-xs font-bold text-slate-700 mt-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            التلميذ: {honor.studentName} (قسم {honor.className})
          </p>
          <p className="text-[11px] text-slate-500 mt-2">
            هل أنت متأكد من حذف هذا التلميذ من لوحة الشرف؟
          </p>
        </div>

        {err && (
          <div className="p-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-bold">
            {err}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button
            disabled={busy}
            onClick={submitDelete}
            className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition flex items-center justify-center gap-1 shadow-sm"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "نعم، حذف الآن"}
          </button>
          <button
            disabled={busy}
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
/* ---------------- 10. نافذة تعديل بيانات عقوبة أو خصم ---------------- */
export function EditPenaltyModal({
  penalty,
  onClose,
  onSuccess,
}: {
  penalty: Penalty;
  onClose: () => void;
  onSuccess: (updated: Penalty) => void;
}) {
  const [studentName, setStudentName] = useState(penalty.studentName);
  const [className, setClassName] = useState(penalty.className);
  const [deduction, setDeduction] = useState(penalty.deduction);
  const [reason, setReason] = useState(penalty.reason);
  const [date, setDate] = useState(penalty.date || "");
  const [notes, setNotes] = useState(penalty.notes || "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const submitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/penalties", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: penalty.id,
          studentName,
          className,
          deduction,
          reason,
          date,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل التعديل");
      onSuccess(data.penalty);
    } catch (e: any) {
      setErr(e.message || "حدث خطأ أثناء محاولة التعديل");
    } finally {
      setBusy(false);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <form
        onSubmit={submitEdit}
        className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-red-100 flex flex-col max-h-[88vh] sm:max-h-[85vh] overflow-hidden text-right"
        dir="rtl"
      >
        {/* Fixed Header */}
        <div className="flex items-center justify-between p-4 sm:px-5 sm:py-3.5 border-b border-slate-100 bg-white shrink-0">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-red-50 text-red-700">
              <OctagonAlert className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">تعديل بيانات الخصم / العقوبة</h3>
              <p className="text-[10px] text-slate-400">تحديث خصم التلميذ وسببه</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3.5">
          {err && (
            <div className="p-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-bold border border-red-200">
              {err}
            </div>
          )}

          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">اسم التلميذ:</label>
                <input
                  className="input text-xs font-bold"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  required
                />
              </div>

              <div className="col-span-1">
                <label className="text-xs font-bold text-slate-700 block mb-1">القسم:</label>
                <select
                  className="input text-xs font-black text-red-900 bg-red-50/40 border-red-200"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  required
                >
                  {HONOR_CLASSES.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block mb-1">مقدار الخصم / العقوبة:</label>
              <input
                className="input text-xs font-bold text-red-700 bg-red-50/40 border-red-200"
                value={deduction}
                onChange={(e) => setDeduction(e.target.value)}
                placeholder="مثال: ناقص 3 في التقويم المستمر (-3)"
                required
              />
              <div className="flex flex-wrap gap-1 pt-0.5">
                {[
                  "ناقص 3 في التقويم المستمر (-3)",
                  "ناقص 2 في التقويم المستمر (-2)",
                  "ناقص 1 في التقويم المستمر (-1)",
                  "ناقص 5 في التقويم المستمر (-5)",
                  "خصم نقطة السلوك والمواظبة (-2)",
                ].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDeduction(d)}
                    className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-50 text-red-800 border border-red-200"
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block mb-1">سبب العقوبة:</label>
              <input
                className="input text-xs"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="مثال: هروب من الحصة يوم كذا..."
                required
              />
              <div className="flex flex-wrap gap-1 pt-0.5">
                {[
                  "هروب من الحصة",
                  "تشويش متكرر وإخلال بنظام القسم",
                  "عدم إحضار كراس الدروس 192 صفحة",
                  "عدم حل الواجب المنزلي في البيت",
                  "دروس ناقصة في الكراس وإهمال الكتابة",
                ].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReason(r)}
                    className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-50 text-slate-700 border border-slate-200"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block mb-1">التاريخ والتوقيت:</label>
              <input
                className="input text-xs"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="مثال: الأربعاء 07 أكتوبر 2026 (حصة 10:00 - 11:00)"
              />
              <div className="flex flex-wrap gap-1 pt-0.5">
                {[
                  "حصة 08:00 - 09:00",
                  "حصة 09:00 - 10:00",
                  "حصة 10:00 - 11:00",
                  "حصة 11:00 - 12:00",
                  "حصة 13:00 - 14:00",
                  "حصة 14:00 - 15:00",
                ].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      const baseDate = date ? date.split("(")[0].trim() : "الأربعاء 07 أكتوبر 2026";
                      setDate(`${baseDate} (${t})`);
                    }}
                    className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-50 text-slate-700 border border-slate-200"
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                ملاحظة للأستاذ أو ولي الأمر (اختيارية):
              </label>
              <textarea
                className="input text-xs min-h-[60px]"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="اكتب ملاحظة إن أردت..."
              />
            </div>
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="p-3 sm:p-4 border-t border-slate-100 bg-slate-50 shrink-0 flex gap-2">
          <button
            type="submit"
            disabled={busy}
            className="btn-primary flex-1 py-2.5 text-xs bg-red-600 hover:bg-red-700 flex items-center justify-center gap-1.5"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "حفظ التعديل"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
          >
            إلغاء
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}

/* ---------------- 11. نافذة تأكيد حذف عقوبة أو خصم ---------------- */
export function DeletePenaltyModal({
  penalty,
  onClose,
  onSuccess,
}: {
  penalty: Penalty;
  onClose: () => void;
  onSuccess: (deletedId: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const submitDelete = async () => {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch(`/api/penalties?id=${encodeURIComponent(penalty.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل الحذف");
      onSuccess(penalty.id);
    } catch (e: any) {
      setErr(e.message || "حدث خطأ أثناء محاولة الحذف");
    } finally {
      setBusy(false);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-sm w-full space-y-4 shadow-2xl border border-red-100 text-center fade-up" dir="rtl">
        <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto text-xl">
          🛑
        </div>

        <div>
          <h3 className="font-extrabold text-sm text-slate-900">إلغاء وحذف الخصم / العقوبة</h3>
          <p className="text-xs font-bold text-red-800 mt-2 bg-red-50 p-2.5 rounded-xl border border-red-100">
            التلميذ: {penalty.studentName} ({penalty.className})
            <br />
            <span className="text-[11px] font-black">{penalty.deduction}</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-2">
            هل أنت متأكد من حذف هذه العقوبة وإلغائها نهائياً؟
          </p>
        </div>

        {err && (
          <div className="p-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-bold">
            {err}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button
            disabled={busy}
            onClick={submitDelete}
            className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition flex items-center justify-center gap-1 shadow-sm"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "نعم، حذف العقوبة"}
          </button>
          <button
            disabled={busy}
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
