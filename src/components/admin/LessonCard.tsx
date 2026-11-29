"use client";

import {
  useEffect,
  useState,
} from "react";
import {
  createPortal,
} from "react-dom";
import imageCompression from "browser-image-compression";
import {
  ListChecks,
  Trash2,
  Upload,
  ChevronDown,
  Loader2,
  Pencil,
  X,
  ExternalLink,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  AlertCircle,
  Eye,
  StickyNote,
  FileText,
  Download,
} from "lucide-react";
import {
  isPdfFile,
  type Lesson,
  type NotebookType,
} from "@/lib/types";
import {
  QuizEditor,
} from "@/components/admin/QuizEditor";

/* ---------------- 3. بطاقة درس / حصة ---------------- */
export function LessonCard({
  lesson,
  open,
  onToggle,
  onLessonUpdated,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
  showToast,
}: {
  lesson: Lesson;
  open: boolean;
  onToggle: () => void;
  onLessonUpdated: (updated: Lesson) => void;
  onEdit: () => void;
  onDelete: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  showToast: (type: "success" | "error", text: string) => void;
}) {
  const [uploading, setUploading] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [deletingImageId, setDeletingImageId] = useState<string | null>(null);
  const [isDeletingImg, setIsDeletingImg] = useState(false);
  const [deletingHwImageId, setDeletingHwImageId] = useState<string | null>(null);
  const [isDeletingHwImg, setIsDeletingHwImg] = useState(false);
  const [cardTab, setCardTab] = useState<"board">("board");
  const [showQuiz, setShowQuiz] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (deletingImageId || deletingHwImageId || previewImg) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [deletingImageId, deletingHwImageId, previewImg]);

  const isDirectedWork = lesson.type === "directed_work";
  const isWorksheet = lesson.type === "worksheets";
  const isSummary = lesson.type === "summaries";
  const isLesson = !lesson.type || lesson.type === "lessons";

  const uploadFiles = async (files: FileList | null, isHomework: boolean = false) => {
    if (!files?.length || isUploading) return;
    const list = Array.from(files);

    setIsUploading(true);
    setUploadProgress(5);
    if (!open) onToggle();
    setCardTab("board");

    try {
      const preparedFiles: { file: File | Blob; name: string }[] = [];

      for (let k = 0; k < list.length; k++) {
        const file = list[k];
        const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

        setUploadProgress(Math.min(22, Math.round(5 + ((k + 1) / list.length) * 15)));
        setUploading(
          isPdf
            ? `جاري فحص وتجهيز مستند PDF "${file.name}"...`
            : `جاري ضغط وتحسين الصورة ${k + 1} من ${list.length}...`
        );

        let fileToUpload: File | Blob = file;

        // ضغط الصور فقط، أما ملفات PDF فترفع كما هي بجودتها الكاملة
        if (!isPdf && (file.type.startsWith("image/") || /\.(jpe?g|png|webp)$/i.test(file.name))) {
          try {
            fileToUpload = await imageCompression(file, {
              maxSizeMB: 0.8,
              maxWidthOrHeight: 2000,
              useWebWorker: true,
              fileType: "image/jpeg",
            });
          } catch (compressErr) {
            console.warn("Image compression skipped:", compressErr);
            fileToUpload = file;
          }
        }

        preparedFiles.push({ file: fileToUpload, name: file.name });
      }

      setUploadProgress(25);
      setUploading(`قيد إرسال ${preparedFiles.length} ملفات إلى الخادم...`);

      const formData = new FormData();
      formData.append("lessonId", lesson.id);
      if (isHomework) formData.append("isHomework", "true");

      for (const item of preparedFiles) {
        formData.append("files", item.file, item.name);
      }

      // رفع الملف مع تتبع نسبة التقدم عبر XMLHttpRequest
      const uploadResult = await new Promise<any>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/upload");

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percent = Math.min(94, Math.round(25 + (event.loaded / event.total) * 68));
            setUploadProgress(percent);
            setUploading(`قيد إرسال الملف إلى السحابة... (${percent}%)`);
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              resolve(JSON.parse(xhr.responseText));
            } catch {
              resolve({});
            }
          } else {
            try {
              const err = JSON.parse(xhr.responseText);
              reject(new Error(err.error || `خطأ في الخادم (${xhr.status})`));
            } catch {
              reject(new Error(`خطأ في الخادم (${xhr.status})`));
            }
          }
        };

        xhr.onerror = () => reject(new Error("تعذر الاتصال بالخادم، يرجى التحقق من الإنترنت"));
        xhr.ontimeout = () => reject(new Error("انتهت مهلة انتظار الخادم"));

        xhr.send(formData);
      });

      setUploadProgress(97);
      setUploading("تم إرسال الملف! جاري الحفظ والتثبيت الفوري في الموقع...");

      // تحديث الحالة محلياً وفورياً بمجرد استلام الرد من الخادم دون أي تأخير
      if (uploadResult && uploadResult.lesson) {
        onLessonUpdated(uploadResult.lesson);
      }

      setUploadProgress(100);
      setUploading("✓ اكتمل الرفع بنجاح!");

      showToast(
        "success",
        isHomework
          ? `✓ تم رفع وحفظ ${preparedFiles.length} ملفات بنجاح إلى حل الواجب 📝`
          : `✓ تم رفع وحفظ ${preparedFiles.length} ملفات بنجاح إلى "${lesson.title}" 📁`
      );

      // تأكيد إضافي بجلب الدرس في الخلفية للتأكد من مزامنة كل شيء
      fetch(`/api/lessons/${lesson.id}?_t=${Date.now()}`, { cache: "no-store" })
        .then((res) => res.json())
        .then((fresh) => {
          if (fresh.lesson) onLessonUpdated(fresh.lesson);
        })
        .catch(() => {});

      // إبقاء نسبة 100% لفترة قصيرة ليطمئن الأستاذ
      await new Promise((resolve) => setTimeout(resolve, 800));
    } catch (e: any) {
      showToast("error", "فشل رفع الملفات: " + (e.message || "خطأ غير معروف"));
    } finally {
      setIsUploading(false);
      setUploading("");
      setUploadProgress(0);
    }
  };

  const confirmDeleteImage = async () => {
    if (!deletingImageId) return;
    setIsDeletingImg(true);
    try {
      const res = await fetch(`/api/images?lessonId=${lesson.id}&imageId=${deletingImageId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        showToast("success", "✓ تم حذف الصورة بنجاح");
        // تحديث محلي مباشر
        const updated = {
          ...lesson,
          images: lesson.images.filter((img) => img.id !== deletingImageId),
        };
        onLessonUpdated(updated);
        setDeletingImageId(null);
      } else {
        const data = await res.json();
        showToast("error", data.error || "تعذر حذف الصورة");
      }
    } catch {
      showToast("error", "تعذر الاتصال بالخادم لحذف الصورة");
    } finally {
      setIsDeletingImg(false);
    }
  };

  const moveImage = async (index: number, direction: "prev" | "next") => {
    const images = [...lesson.images];
    const targetIndex = direction === "prev" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= images.length) return;

    const temp = images[index];
    images[index] = images[targetIndex];
    images[targetIndex] = temp;

    // تحديث محلي فوري
    onLessonUpdated({ ...lesson, images });

    try {
      const res = await fetch("/api/images", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: lesson.id,
          imageIds: images.map((img) => img.id),
        }),
      });
      if (!res.ok) {
        showToast("error", "فشل حفظ ترتيب الصور في الخادم");
      }
    } catch {
      showToast("error", "فشل تغيير ترتيب الصور");
    }
  };

  const confirmDeleteHwImage = async () => {
    if (!deletingHwImageId) return;
    setIsDeletingHwImg(true);
    try {
      const res = await fetch(
        `/api/images?lessonId=${lesson.id}&imageId=${deletingHwImageId}&isHomework=true`,
        {
          method: "DELETE",
        }
      );
      if (res.ok) {
        showToast("success", "✓ تم حذف صورة حل الواجب بنجاح");
        const updated = {
          ...lesson,
          homeworkImages: (lesson.homeworkImages || []).filter(
            (img) => img.id !== deletingHwImageId
          ),
        };
        onLessonUpdated(updated);
        setDeletingHwImageId(null);
      } else {
        const data = await res.json();
        showToast("error", data.error || "تعذر حذف صورة حل الواجب");
      }
    } catch {
      showToast("error", "تعذر الاتصال بالخادم لحذف صورة الواجب");
    } finally {
      setIsDeletingHwImg(false);
    }
  };

  const moveHwImage = async (index: number, direction: "prev" | "next") => {
    const images = [...(lesson.homeworkImages || [])];
    const targetIndex = direction === "prev" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= images.length) return;

    const temp = images[index];
    images[index] = images[targetIndex];
    images[targetIndex] = temp;

    onLessonUpdated({ ...lesson, homeworkImages: images });

    try {
      const res = await fetch("/api/images", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: lesson.id,
          imageIds: images.map((img) => img.id),
          isHomework: true,
        }),
      });
      if (!res.ok) {
        showToast("error", "فشل حفظ ترتيب صور الواجب في الخادم");
      }
    } catch {
      showToast("error", "فشل تغيير ترتيب صور الواجب");
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-2xs overflow-hidden transition">
      <div className="p-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
        <button
          type="button"
          onClick={onToggle}
          className="w-full sm:flex-1 flex items-start gap-2.5 text-right min-w-0 group cursor-pointer"
        >
          <span
            className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center font-black text-xs mt-0.5 ${
              isDirectedWork
                ? "bg-sky-50 text-sky-700"
                : isWorksheet
                ? "bg-indigo-50 text-indigo-700"
                : isSummary
                ? "bg-amber-50 text-amber-700"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {lesson.number}
          </span>
          <div className="flex-1 min-w-0">
            <div className="font-bold text-xs sm:text-sm text-slate-900 leading-snug break-words">
              {lesson.title}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[10px] text-slate-400">
              <span className="font-semibold text-slate-600">
                {isDirectedWork
                  ? "حصة أعمال موجهة"
                  : isWorksheet
                  ? "سلسلة تمارين"
                  : isSummary
                  ? "ملخص"
                  : "مورد معرفي"}{" "}
                {lesson.number}
              </span>
              <span>•</span>
              <span className="text-emerald-800 font-extrabold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 text-[10px] inline-flex items-center gap-1" title="إجمالي المشاهدات">
                <Eye className="w-3 h-3 text-emerald-600" />
                <span>{lesson.views || 0} مشاهدة</span>
              </span>
              <span>•</span>
              <span className="font-bold text-slate-500">
                {lesson.images?.length || 0} صور
              </span>
              {lesson.notes && (
                <>
                  <span>•</span>
                  <span className="text-amber-700 font-bold bg-amber-50 px-1.5 py-0.2 rounded">📌 ملاحظة</span>
                </>
              )}
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 group-hover:text-slate-600 transition-transform shrink-0 mt-1 ${open ? "rotate-180" : ""}`}
          />
        </button>

        <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0 w-full sm:w-auto">
          {/* زر مباشر لاختيار ورفع صورة حل الواجب أو صور المحتوى */}
          {(isLesson || isWorksheet) ? (
            <label
              onClick={(e) => {
                if (isUploading) { e.preventDefault(); return; }
                e.stopPropagation();
                if (!open) onToggle();
                setCardTab("board");
              }}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 shrink-0 shadow-2xs ${
                isUploading
                  ? "bg-slate-300 text-slate-500 cursor-not-allowed pointer-events-none"
                  : "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer active:scale-95"
              }`}
              title="اضغط هنا فوراً لرفع صورة أو ملف PDF لحل الواجب لهذا الدرس من الهاتف أو الحاسوب"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>قيد الرفع {uploadProgress}%</span>
                </>
              ) : (
                <>
                  <FileText className="w-3.5 h-3.5 text-white" />
                  <span>{isWorksheet ? "📷 رفع الملفات (صور/PDF)" : "📷 رفع صور الدرس (صور/PDF)"}</span>
                </>
              )}
              <input
                type="file"
                accept="image/*,application/pdf,.pdf"
                multiple
                hidden
                disabled={isUploading}
                onChange={(e) => {
                  uploadFiles(e.target.files, false);
                  e.target.value = "";
                }}
              />
            </label>
          ) : isSummary ? (
            <label
              onClick={(e) => {
                if (isUploading) { e.preventDefault(); return; }
                e.stopPropagation();
                if (!open) onToggle();
                setCardTab("board");
              }}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 shrink-0 shadow-2xs ${
                isUploading
                  ? "bg-slate-300 text-slate-500 cursor-not-allowed pointer-events-none"
                  : "bg-amber-600 hover:bg-amber-700 text-white cursor-pointer active:scale-95"
              }`}
              title="اضغط هنا لرفع صور أو ملفات PDF للملخص"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>قيد الرفع {uploadProgress}%</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5 text-white" />
                  <span>📌 رفع الملخص (صور/PDF)</span>
                </>
              )}
              <input
                type="file"
                accept="image/*,application/pdf,.pdf"
                multiple
                hidden
                disabled={isUploading}
                onChange={(e) => {
                  uploadFiles(e.target.files, false);
                  e.target.value = "";
                }}
              />
            </label>
          ) : (
            <label
              onClick={(e) => {
                if (isUploading) { e.preventDefault(); return; }
                e.stopPropagation();
                if (!open) onToggle();
                setCardTab("board");
              }}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 shrink-0 shadow-2xs ${
                isUploading
                  ? "bg-slate-300 text-slate-500 cursor-not-allowed pointer-events-none"
                  : "bg-sky-600 hover:bg-sky-700 text-white cursor-pointer active:scale-95"
              }`}
              title="اضغط هنا لرفع صور الحصة أو ملفات PDF"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>قيد الرفع {uploadProgress}%</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5 text-white" />
                  <span>📁 رفع صور أو PDF</span>
                </>
              )}
              <input
                type="file"
                accept="image/*,application/pdf,.pdf"
                multiple
                hidden
                disabled={isUploading}
                onChange={(e) => {
                  uploadFiles(e.target.files, false);
                  e.target.value = "";
                }}
              />
            </label>
          )}

          <div className="flex items-center gap-1 shrink-0">
            {onMoveUp && (
              <button
                type="button"
                disabled={!canMoveUp}
                onClick={(e) => {
                  e.stopPropagation();
                  onMoveUp();
                }}
                className={`p-1.5 rounded-lg border transition ${
                  !canMoveUp
                    ? "opacity-25 cursor-not-allowed text-slate-300 border-slate-100"
                    : "text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 border-slate-200/80 active:scale-95"
                }`}
                title="تصعيد الدرس للأعلى ⬆️"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            )}
            {onMoveDown && (
              <button
                type="button"
                disabled={!canMoveDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onMoveDown();
                }}
                className={`p-1.5 rounded-lg border transition ${
                  !canMoveDown
                    ? "opacity-25 cursor-not-allowed text-slate-300 border-slate-100"
                    : "text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 border-slate-200/80 active:scale-95"
                }`}
                title="تنزيل الدرس للأسفل ⬇️"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onEdit}
              className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition border border-slate-200/80 sm:border-0"
              title="تعديل البيانات"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition border border-slate-200/80 sm:border-0"
              title="حذف العنصر كاملاً"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div className="border-t border-slate-100 p-3.5 space-y-3.5 bg-slate-50/50">
          {/* شريط ومؤشر الرفع الحي فائق الوضوح */}
          {isUploading && (
            <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border-2 border-emerald-500 rounded-2xl p-4 shadow-md space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600 shrink-0" />
                  <span className="text-emerald-950 font-black">{uploading || "قيد التحميل والرفع..."}</span>
                </div>
                <span className="font-mono text-emerald-700 font-black text-sm bg-white px-2.5 py-0.5 rounded-lg border border-emerald-300 shadow-2xs shrink-0">
                  {uploadProgress}%
                </span>
              </div>

              {/* شريط التقدم الفعلي الملون */}
              <div className="w-full bg-slate-200 rounded-full h-3.5 overflow-hidden p-0.5 border border-slate-300">
                <div
                  className="bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 h-full rounded-full transition-all duration-150 ease-out shadow-xs"
                  style={{ width: `${Math.max(5, uploadProgress)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] font-bold pt-0.5">
                <span className="flex items-center gap-1 text-emerald-800">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  يرجى الانتظار ثوانٍ قليلة · تم إرسال الملف ولا داعي لتكرار الرفع
                </span>
                <span className="text-slate-500 font-medium">
                  {uploadProgress >= 96 ? "جاري الحفظ النهائي..." : "جاري النقل للسحابة..."}
                </span>
              </div>
            </div>
          )}
          {lesson.notes && (
            <div className="bg-amber-50/80 p-2.5 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-1">
              <span className="font-black text-[11px] flex items-center gap-1">
                <StickyNote className="w-3.5 h-3.5 text-amber-600" /> ملاحظة الأستاذ:
              </span>
              <p className="whitespace-pre-line leading-relaxed font-medium">{lesson.notes}</p>
            </div>
          )}

          {isSummary && (
            <div className="bg-amber-100/70 p-2.5 rounded-xl text-center text-xs font-black text-amber-900 flex items-center justify-center gap-2">
              <Upload className="w-4 h-4 text-amber-700" />
              <span>📌 ملفات وصور الملخص ({lesson.images?.length || 0}):</span>
            </div>
          )}

          {/* ================= 2. قسم ملفات وصور السبورة / السلسلة ================= */}
          {(
            <div className="space-y-3 bg-emerald-50/40 p-3 rounded-2xl border border-emerald-200/80">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>
                  {isWorksheet
                    ? `ملفات ومستندات السلسلة (${lesson.images?.length || 0}):`
                    : isSummary
                    ? `ملفات ومستندات الملخص (${lesson.images?.length || 0}):`
                    : `صور وملفات السبورة لهذا الدرس (${lesson.images?.length || 0}):`}
                </span>
                <span className="text-[11px] text-slate-400 font-normal">مرتبة بالتسلسل</span>
              </div>

              {lesson.images && lesson.images.length > 0 ? (
                <div className="space-y-2">
                  {lesson.images.map((img, idx) => {
                    const isPdf = isPdfFile(img);
                    return (
                      <div
                        key={img.id}
                        className="flex items-center gap-2.5 bg-white p-2 rounded-xl border border-slate-100 shadow-2xs"
                      >
                        <span className="w-7 h-7 shrink-0 rounded-lg bg-emerald-600 text-white font-black text-xs flex items-center justify-center">
                          {idx + 1}
                        </span>

                        {isPdf ? (
                          <div
                            onClick={() => window.open(img.url, "_blank")}
                            className="w-14 h-14 rounded-lg bg-red-50 border border-red-200 text-red-600 flex flex-col items-center justify-center shrink-0 cursor-pointer hover:bg-red-100 transition"
                            title="فتح ملف PDF في نافذة جديدة"
                          >
                            <FileText className="w-6 h-6 text-red-600" />
                            <span className="text-[9px] font-black text-red-700 mt-0.5">PDF</span>
                          </div>
                        ) : (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={img.url}
                            alt=""
                            onClick={() => setPreviewImg(img.url)}
                            className="w-14 h-14 object-cover rounded-lg border border-slate-100 shrink-0 cursor-pointer hover:opacity-90 transition"
                          />
                        )}

                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold text-slate-700 truncate" title={img.name}>
                            {img.name || (isPdf ? `ملف PDF ${idx + 1}` : `صورة ${idx + 1}`)}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            {isPdf ? (
                              <a
                                href={img.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] text-red-600 font-bold hover:underline flex items-center gap-1"
                              >
                                <Eye className="w-3 h-3" /> فتح PDF
                              </a>
                            ) : (
                              <button
                                onClick={() => setPreviewImg(img.url)}
                                className="text-[11px] text-emerald-600 hover:underline flex items-center gap-1"
                              >
                                <Eye className="w-3 h-3" /> معاينة كاملة
                              </button>
                            )}
                            <a
                              href={img.downloadUrl || img.url}
                              download={img.name || (isPdf ? `ملف-${idx + 1}.pdf` : `صورة-${idx + 1}.jpg`)}
                              className="text-[11px] text-slate-500 hover:text-slate-800 flex items-center gap-1"
                            >
                              <Download className="w-3 h-3" /> تحميل
                            </a>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            disabled={idx === 0}
                            onClick={() => moveImage(idx, "prev")}
                            className={`w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center transition ${
                              idx === 0
                                ? "opacity-30 cursor-not-allowed text-slate-300"
                                : "text-slate-600 hover:bg-slate-100"
                            }`}
                            title="نقل لأعلى (الترتيب)"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            disabled={idx === lesson.images.length - 1}
                            onClick={() => moveImage(idx, "next")}
                            className={`w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center transition ${
                              idx === lesson.images.length - 1
                                ? "opacity-30 cursor-not-allowed text-slate-300"
                                : "text-slate-600 hover:bg-slate-100"
                            }`}
                            title="نقل لأسفل (الترتيب)"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          onClick={() => setDeletingImageId(img.id)}
                          className="w-7 h-7 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 flex items-center justify-center transition shrink-0"
                          title="حذف هذا الملف"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-6 bg-white rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
                  {isWorksheet
                    ? "لا توجد ملفات مرفوعة لهذه السلسلة بعد. اضغط الزر أدناه لرفع ملف PDF أو صور التمارين."
                    : isSummary
                    ? "لا توجد ملفات مرفوعة لهذا الملخص بعد. اضغط الزر أدناه لرفع ملف PDF أو صور الملخص."
                    : "لا توجد ملفات أو صور مرفوعة لهذا الدرس بعد. اضغط الزر أدناه للرفع."}
                </div>
              )}

              <label
                className={`w-full py-3 px-3 rounded-xl text-white text-xs font-black transition flex items-center justify-center gap-2 shadow-sm ${
                  isUploading
                    ? "bg-slate-400 cursor-not-allowed opacity-80 pointer-events-none"
                    : "btn-primary cursor-pointer active:scale-95"
                }`}
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>⏳ قيد الرفع والمعالجة السحابية ({uploadProgress}%)... يرجى الانتظار</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>
                      {isWorksheet
                        ? "📑 اضغط هنا لرفع السلسلة (ملف PDF أو صور)"
                        : isSummary
                        ? "📌 اضغط هنا لرفع الملخص (ملف PDF أو صور)"
                        : "📁 رفع ملفات PDF أو صور سبورة جديدة"}
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*,application/pdf,.pdf"
                  multiple
                  hidden
                  disabled={isUploading}
                  onChange={(e) => {
                    uploadFiles(e.target.files, false);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          )}

          <div className="flex justify-between items-center text-xs pt-1 border-t border-slate-200/60">
            <a
              href={`/lesson/${lesson.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-emerald-700 hover:text-emerald-800 font-bold"
            >
              <ExternalLink className="w-3.5 h-3.5" /> فتح صفحة الدرس للتلميذ
            </a>
            <button
              type="button"
              onClick={() => setShowQuiz(true)}
              className="flex items-center gap-1 text-indigo-700 hover:text-indigo-800 font-bold"
            >
              <ListChecks className="w-3.5 h-3.5" /> اختبار قصير ({lesson.quiz?.length || 0})
            </button>
            <button
              onClick={onDelete}
              className="flex items-center gap-1 text-red-600 hover:text-red-700 font-bold"
            >
              <Trash2 className="w-3.5 h-3.5" /> حذف العنصر كاملاً
            </button>
          </div>
        </div>
      )}

      {showQuiz && (
        <QuizEditor
          lesson={lesson}
          onClose={() => setShowQuiz(false)}
          onSaved={(updated) => {
            onLessonUpdated(updated);
            showToast("success", "✓ تم حفظ الاختبار القصير");
          }}
        />
      )}

      {mounted && deletingImageId && createPortal(
        <div
          className="fixed inset-0 z-[9999] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeletingImg) setDeletingImageId(null);
          }}
        >
          <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-sm w-full space-y-4 shadow-2xl border border-slate-100 text-center fade-up" dir="rtl">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-800">تأكيد حذف صورة السبورة</h3>
              <p className="text-xs text-slate-500 mt-1">
                هل أنت متأكد من حذف هذه الصورة من "{lesson.title}"؟
              </p>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                disabled={isDeletingImg}
                onClick={confirmDeleteImage}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition flex items-center justify-center gap-1 shadow-sm"
              >
                {isDeletingImg ? <Loader2 className="w-4 h-4 animate-spin" /> : "نعم، حذف الصورة"}
              </button>
              <button
                disabled={isDeletingImg}
                onClick={() => setDeletingImageId(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {mounted && deletingHwImageId && createPortal(
        <div
          className="fixed inset-0 z-[9999] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeletingHwImg) setDeletingHwImageId(null);
          }}
        >
          <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-sm w-full space-y-4 shadow-2xl border border-slate-100 text-center fade-up" dir="rtl">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-800">تأكيد حذف صورة حل الواجب</h3>
              <p className="text-xs text-slate-500 mt-1">
                هل أنت متأكد من حذف صورة الحل النموذجي هذه من "{lesson.title}"؟
              </p>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                disabled={isDeletingHwImg}
                onClick={confirmDeleteHwImage}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition flex items-center justify-center gap-1 shadow-sm"
              >
                {isDeletingHwImg ? <Loader2 className="w-4 h-4 animate-spin" /> : "نعم، حذف الصورة"}
              </button>
              <button
                disabled={isDeletingHwImg}
                onClick={() => setDeletingHwImageId(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {mounted && previewImg && createPortal(
        <div
          className="fixed inset-0 z-[9999] bg-black/95 flex flex-col items-center justify-center p-3 animate-in fade-in duration-150"
          onClick={() => setPreviewImg(null)}
        >
          <div className="absolute top-4 left-4 flex items-center gap-2 z-10" onClick={(e) => e.stopPropagation()}>
            <a
              href={previewImg}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold flex items-center gap-1.5 transition backdrop-blur-xs"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>فتح في نافذة كاملة</span>
            </a>
            <button
              onClick={() => setPreviewImg(null)}
              className="w-9 h-9 rounded-xl bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition backdrop-blur-xs"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          {isPdfFile({ url: previewImg }) ? (
            <div className="w-full max-w-4xl h-[85vh] bg-white rounded-2xl overflow-hidden shadow-2xl flex flex-col" onClick={(e) => e.stopPropagation()}>
              <iframe
                src={`${previewImg}#toolbar=1`}
                title="معاينة PDF"
                className="w-full flex-1 border-0"
              />
            </div>
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={previewImg}
              alt=""
              className="max-w-full max-h-[90vh] object-contain rounded-lg"
            />
          )}
        </div>,
        document.body
      )}
    </div>
  );
}

/* ---------------- 4. نافذة تعديل الدرس ---------------- */
export function EditLessonModal({
  lesson,
  knownSections,
  onClose,
  onSuccess,
}: {
  lesson: Lesson;
  knownSections: string[];
  onClose: () => void;
  onSuccess: (updated: Lesson) => void;
}) {
  const [num, setNum] = useState(String(lesson.number));
  const [title, setTitle] = useState(lesson.title);
  const [field, setField] = useState(lesson.field || "أنشطة عددية");
  const [section, setSection] = useState(lesson.section || "المقطع 1 : الأعداد الطبيعية والأعداد العشرية");
  const [notes, setNotes] = useState(lesson.notes || "");
  const [homeworkNotes, setHomeworkNotes] = useState(lesson.homeworkNotes || "");
  const [type, setType] = useState<NotebookType>(lesson.type || "lessons");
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
    if (!title.trim()) {
      setErr("العنوان مطلوب");
      return;
    }

    setBusy(true);
    setErr("");

    try {
      const res = await fetch("/api/lessons", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: lesson.id,
          type,
          title: title.trim(),
          number: Number(num) || lesson.number,
          field: type === "lessons" ? field.trim() : undefined,
          section: (type === "lessons" || type === "worksheets" || type === "summaries") ? section.trim() : undefined,
          notes: notes.trim(),
          homeworkNotes: type === "lessons" ? homeworkNotes.trim() : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل التعديل");

      onSuccess(data.lesson);
    } catch (e: any) {
      setErr(e.message || "حدث خطأ أثناء التعديل");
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
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Pencil className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-800">تعديل بيانات العنصر</h3>
              <p className="text-[10px] text-slate-400">تحديث تفاصيل الدرس أو المورد</p>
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

        {/* Scrollable Form Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3.5">
          {err && (
            <div className="p-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{err}</span>
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">القسم التابع له:</label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setType("lessons")}
                className={`py-2 text-[11px] font-bold rounded-xl border transition ${
                  type === "lessons"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-400 ring-1 ring-emerald-400"
                    : "bg-slate-50 text-slate-600 border-slate-200"
                }`}
              >
                📘 كراس الدروس
              </button>
              <button
                type="button"
                onClick={() => setType("directed_work")}
                className={`py-2 text-[11px] font-bold rounded-xl border transition ${
                  type === "directed_work"
                    ? "bg-sky-50 text-sky-800 border-sky-400 ring-1 ring-sky-400"
                    : "bg-slate-50 text-slate-600 border-slate-200"
                }`}
              >
                📗 الأعمال الموجهة
              </button>
              <button
                type="button"
                onClick={() => setType("worksheets")}
                className={`py-2 text-[11px] font-bold rounded-xl border transition ${
                  type === "worksheets"
                    ? "bg-indigo-50 text-indigo-800 border-indigo-400 ring-1 ring-indigo-400"
                    : "bg-slate-50 text-slate-600 border-slate-200"
                }`}
              >
                📑 سلاسل التمارين
              </button>
              <button
                type="button"
                onClick={() => setType("summaries")}
                className={`py-2 text-[11px] font-bold rounded-xl border transition ${
                  type === "summaries"
                    ? "bg-amber-50 text-amber-800 border-amber-400 ring-1 ring-amber-400"
                    : "bg-slate-50 text-slate-600 border-slate-200"
                }`}
              >
                📌 الملخصات
              </button>
            </div>
          </div>

          {type === "lessons" && (
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">الميدان:</label>
              <input
                className="input text-xs font-semibold"
                value={field}
                onChange={(e) => setField(e.target.value)}
                required
              />
            </div>
          )}

          {(type === "lessons" || type === "worksheets" || type === "summaries") && (
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">المقطع المعرفي:</label>
              <input
                className="input text-xs font-semibold"
                value={section}
                onChange={(e) => setSection(e.target.value)}
              />
            </div>
          )}

          <div className="grid grid-cols-4 gap-2">
            <div className="col-span-1">
              <label className="text-xs font-bold text-slate-600 block mb-1">الرقم:</label>
              <input
                className="input text-center text-sm font-extrabold text-emerald-700 bg-emerald-50/40"
                inputMode="numeric"
                value={num}
                onChange={(e) => setNum(e.target.value)}
                required
              />
            </div>
            <div className="col-span-3">
              <label className="text-xs font-bold text-slate-600 block mb-1">العنوان:</label>
              <input
                className="input text-xs font-semibold"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">
              ملاحظات وتوجيهات الأستاذ للدرس:
            </label>
            <textarea
              className="input text-xs min-h-[50px]"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="اكتب ملاحظة للدرس إن أردت..."
            />
          </div>

          <div>
            <label className="text-xs font-bold text-blue-800 block mb-1 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-blue-600" />
              <span>تفاصيل وتمارين الواجب المنزلي (اختياري):</span>
            </label>
            <textarea
              className="input text-xs min-h-[50px] border-blue-200 bg-blue-50/20"
              value={homeworkNotes}
              onChange={(e) => setHomeworkNotes(e.target.value)}
              placeholder="مثال: حل التمارين 14 و 15 ص 30 في كراس المحاولات 96ص..."
            />
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="p-3 sm:p-4 border-t border-slate-100 bg-slate-50 shrink-0 flex gap-2">
          <button
            type="submit"
            disabled={busy}
            className="btn-primary flex-1 py-2.5 text-xs flex items-center justify-center gap-1.5"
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

/* ---------------- 5. نافذة تأكيد حذف الدرس ---------------- */
export function DeleteLessonModal({
  lesson,
  onClose,
  onSuccess,
}: {
  lesson: Lesson;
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
      const res = await fetch(`/api/lessons?id=${encodeURIComponent(lesson.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل الحذف");
      onSuccess(lesson.id);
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
        <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
          <Trash2 className="w-6 h-6" />
        </div>

        <div>
          <h3 className="font-extrabold text-sm text-slate-900">تأكيد الحذف نهائياً</h3>
          <p className="text-xs font-bold text-slate-700 mt-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 leading-snug break-words">
            {lesson.title}
          </p>
          <p className="text-[11px] text-red-600 mt-2">
            ⚠️ تنبيه: سيتم حذف هذا العنصر وجميع صور السبورة التابعة له ({lesson.images?.length || 0} صورة) بشكل دائم.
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
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "نعم، حذف الآن"}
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
