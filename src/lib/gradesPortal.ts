import { LessonsData, GradesPortalState } from "./types";

export const GRADES_PORTAL_MESSAGE_MAX = 600;

export const DEFAULT_CLOSED_MESSAGE =
  "فضاء الاستعلام عن النقاط مغلق مؤقتاً. سيُعاد فتحه قريباً.";

/** حالة الفضاء: مفتوح افتراضياً ما لم يغلقه الأستاذ */
export function getGradesPortal(
  data: LessonsData
): Required<Pick<GradesPortalState, "open" | "showComparison">> & GradesPortalState {
  const p = data.gradesPortal;
  return {
    open: p?.open !== false,
    message: (p?.message || "").trim(),
    // مقارنة الفرض ↔ الاختبار مخفية ما لم يفتحها الأستاذ صراحة
    showComparison: p?.showComparison === true,
    updatedAt: p?.updatedAt,
  };
}

/** الرسالة المعروضة للأولياء عند الغلق */
export function closedMessage(data: LessonsData): string {
  return getGradesPortal(data).message || DEFAULT_CLOSED_MESSAGE;
}
