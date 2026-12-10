import { LessonsData, GradesPortalState } from "./types";

export const GRADES_PORTAL_MESSAGE_MAX = 600;

export const DEFAULT_CLOSED_MESSAGE =
  "فضاء الاستعلام عن النقاط مغلق مؤقتاً. سيُعاد فتحه قريباً.";

/** حالة الفضاء: مفتوح افتراضياً ما لم يغلقه الأستاذ */
export function getGradesPortal(data: LessonsData): Required<Pick<GradesPortalState, "open">> & GradesPortalState {
  const p = data.gradesPortal;
  return {
    open: p?.open !== false,
    message: (p?.message || "").trim(),
    updatedAt: p?.updatedAt,
  };
}

/** الرسالة المعروضة للأولياء عند الغلق */
export function closedMessage(data: LessonsData): string {
  return getGradesPortal(data).message || DEFAULT_CLOSED_MESSAGE;
}
