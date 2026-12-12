// وضع «أمام التلاميذ»: إخفاء نقاط مختارة على شاشة الأستاذ.
// الإخفاء الذكي: كل قيمة يمكن أن يُستنتج منها رقم مخفي تُخفى معه.

export type PrivacyKey = "examScore" | "test1Score" | "continuous" | "components";

/** ما يُخفى فعلياً على الشاشة */
export type HiddenView = {
  examScore: boolean;
  test1Score: boolean;
  continuous: boolean; // مجموع التقويم (الحقيقي والمعتمد)
  components: boolean; // خانات التقويم (المشاركة، الاستجوابات...)
  continuousMonitoring: boolean;
  termAverage: boolean;
  raise: boolean; // اقتراحات رفع التقويم: تبقى ظاهرة دائماً بطلب الأستاذ (يُخفى فقط أثرها على المعدل)
};

export const PRIVACY_OPTIONS: { key: PrivacyKey; label: string }[] = [
  { key: "examScore", label: "الاختبار" },
  { key: "test1Score", label: "الفرض" },
  { key: "continuous", label: "مجموع التقويم" },
  { key: "components", label: "خانات التقويم (المشاركة، الاستجوابات…)" },
];

export const PRIVACY_STORAGE_KEY = "grades_screen_privacy_v1";

export type PrivacyState = { enabled: boolean; keys: PrivacyKey[] };

export const DEFAULT_PRIVACY: PrivacyState = { enabled: false, keys: ["examScore"] };

const NONE: HiddenView = {
  examScore: false,
  test1Score: false,
  continuous: false,
  components: false,
  continuousMonitoring: false,
  termAverage: false,
  raise: false,
};

/** يوسّع اختيار الأستاذ إلى كل ما يكشف القيم المخفية */
export function hiddenView(state: PrivacyState): HiddenView {
  if (!state.enabled || state.keys.length === 0) return NONE;
  const k = new Set(state.keys);
  const exam = k.has("examScore");
  const test = k.has("test1Score");
  const cont = k.has("continuous");
  return {
    examScore: exam,
    test1Score: test,
    continuous: cont,
    components: k.has("components"),
    // المراقبة = (الفرض + التقويم)/2: تكشف أياً منهما
    continuousMonitoring: test || cont,
    // المعدل = (المراقبة + 2×الاختبار)/3: يكشف الثلاثة
    termAverage: exam || test || cont,
    raise: false,
  };
}

export function parsePrivacy(raw: string | null): PrivacyState {
  if (!raw) return DEFAULT_PRIVACY;
  try {
    const j = JSON.parse(raw);
    const valid = new Set(PRIVACY_OPTIONS.map((o) => o.key));
    const keys = Array.isArray(j.keys) ? j.keys.filter((x: unknown): x is PrivacyKey => valid.has(x as PrivacyKey)) : [];
    return { enabled: j.enabled === true, keys };
  } catch {
    return DEFAULT_PRIVACY;
  }
}
