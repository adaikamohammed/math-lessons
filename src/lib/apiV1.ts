import type { Lesson } from "./types";

/** عقد الإصدار 1 لتطبيق الهاتف: أي تغيير غير متوافق يذهب إلى /api/v2 */
export const API_VERSION = 1;

export type LessonIndexItem = {
  id: string;
  level: 1 | 2;
  type: NonNullable<Lesson["type"]>;
  number: number;
  title: string;
  field?: string;
  section?: string;
  createdAt: string;
  views: number;
  imageCount: number;
  homeworkImageCount: number;
  hasQuiz: boolean;
};

/** عنصر فهرس خفيف (بلا الصور ولا الأسئلة) لتقليل استهلاك بيانات التلاميذ */
export function toLessonIndexItem(l: Lesson): LessonIndexItem {
  return {
    id: l.id,
    level: l.level,
    type: l.type ?? "lessons",
    number: l.number,
    title: l.title,
    ...(l.field ? { field: l.field } : {}),
    ...(l.section ? { section: l.section } : {}),
    createdAt: l.createdAt,
    views: l.views ?? 0,
    imageCount: l.images?.length ?? 0,
    homeworkImageCount: l.homeworkImages?.length ?? 0,
    hasQuiz: (l.quiz?.length ?? 0) > 0,
  };
}

export type AppConfig = {
  apiVersion: number;
  /** أدنى إصدار للتطبيق مسموح به؛ ما دونه يُطلب منه التحديث */
  minVersion: string;
  /** رسالة صيانة؛ إن وُجدت يعرضها التطبيق بدل المحتوى */
  maintenance: string | null;
};

const VERSION_RE = /^\d+\.\d+\.\d+$/;

export function buildAppConfig(env: Record<string, string | undefined> = process.env): AppConfig {
  const min = (env.APP_MIN_VERSION || "").trim();
  const msg = (env.APP_MAINTENANCE_MESSAGE || "").trim();
  return {
    apiVersion: API_VERSION,
    minVersion: VERSION_RE.test(min) ? min : "1.0.0",
    maintenance: msg ? msg.slice(0, 300) : null,
  };
}

/** رؤوس CORS لبيانات عامة للقراءة فقط (تتيح تجربة التطبيق على متصفح أثناء التطوير) */
export const V1_HEADERS = {
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
} as const;

/** يلفّ استجابة مسار قديم برؤوس الإصدار 1 (عقد مُثبَّت لتطبيق الهاتف) */
export async function withV1(res: Response): Promise<Response> {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(V1_HEADERS)) headers.set(k, v);
  return new Response(await res.text(), { status: res.status, headers });
}

export function v1Options(): Response {
  return new Response(null, { status: 204, headers: V1_HEADERS });
}
