export type NotebookType = "lessons" | "directed_work" | "worksheets" | "summaries";

export type LessonImage = {
  id: string;
  url: string;
  downloadUrl?: string;
  name: string;
  createdAt: string;
  fileType?: "image" | "pdf";
};

export function isPdfFile(item?: { url?: string; name?: string; fileType?: string } | null): boolean {
  if (!item) return false;
  if (item.fileType === "pdf") return true;
  const name = (item.name || "").toLowerCase();
  const url = (item.url || "").toLowerCase();
  return name.endsWith(".pdf") || url.endsWith(".pdf") || url.includes(".pdf?") || url.includes("/pdf");
}


// سؤال اختيار من متعدد ضمن الاختبار القصير للدرس
export type QuizQuestion = {
  id: string;
  question: string;
  choices: string[]; // من 2 إلى 5 خيارات
  correctIndex: number; // فهرس الإجابة الصحيحة داخل choices
  explanation?: string; // شرح يظهر بعد الإجابة
  hint?: string; // تلميح يطلبه التلميذ قبل الإجابة (اختياري)
};

export type Lesson = {
  ratingAvg?: number; // متوسط تقييم النجوم (يُحسب عند الجلب العام فقط)
  ratingCount?: number;
  id: string;
  level: 1 | 2; // 1 = أولى متوسط ، 2 = ثانية متوسط
  type?: NotebookType; // "lessons" (كراس الدروس) | "directed_work" (كراس الأعمال الموجهة) | "worksheets" (سلاسل التمارين) | "summaries" (الملخصات والمطويات)
  field?: string; // الميدان : مثلاً "أنشطة عددية" ، "أنشطة هندسية" ، "تنظيم معطيات"
  section?: string; // المقطع المعرفي : مثلاً "المقطع 1 : الأعداد الطبيعية والأعداد العشرية"
  number: number; // رقم المورد المعرفي أو رقم حصة الأعمال الموجهة أو رقم السلسلة
  title: string; // عنوان المورد / الدرس / الحصة / السلسلة / الملخص
  notes?: string; // ملاحظات وتوجيهات الأستاذ
  createdAt: string;
  images: LessonImage[];
  homeworkImages?: LessonImage[]; // صور الحل النموذجي للواجب المنزلي
  homeworkNotes?: string; // ملاحظات أو رقم تمارين الواجب المنزلي
  views?: number; // عدد مشاهدات الدرس من طرف التلاميذ والأولياء
  uniqueDevicesCount?: number; // عدد الأجهزة والتلاميذ الفريدين الذين فتحوا الدرس
  viewedDevices?: string[]; // مصفوفة معرفات الأجهزة لمنع تكرار الحساب لنفس الجهاز
  quiz?: QuizQuestion[]; // اختبار قصير تدريبي للدرس (اختياري)
};

export type ParentSummons = {
  id: string;
  studentName: string; // اسم التلميذ
  className: string; // الفوج : مثلاً "1م3"
  notes?: string; // ملاحظة وتوجيه الأستاذ لولي الأمر
  isUrgent?: boolean; // توقيت إضافي: الأحد صباحاً
  createdAt: string;
};

export type HonorStudent = {
  id: string;
  studentName: string; // اسم التلميذ
  className: string; // القسم : "1 م 1" ، "1 م 2" ، "1 م 3" ، "2 م 3"
  notes?: string; // ملاحظة غير ضرورية (تميز في الفرض، كراس منظم، مواظبة...)
  badge?: string; // لقب تشجيعي اختياري (مثلاً: نجم الرياضيات ⭐، كراس نموذجي 📖)
  createdAt: string;
};

export const HONOR_CLASSES = ["1 م 1", "1 م 2", "1 م 3", "2 م 3"] as const;
export type HonorClass = (typeof HONOR_CLASSES)[number];

export type Penalty = {
  id: string;
  studentName: string; // اسم التلميذ
  className: string; // القسم : "1 م 1" ، "1 م 2" ، "1 م 3" ، "2 م 3"
  deduction: string; // مقدار الخصم أو العقوبة : مثلاً "ناقص 3 في التقويم المستمر (-3)"
  reason: string; // سبب العقوبة : مثلاً "هروب من الحصة يوم الثلاثاء"
  date?: string; // تاريخ الحادثة أو الخصم
  notes?: string; // ملاحظات أو توجيه إضافي من الأستاذ
  createdAt: string;
};

export type EvaluationRating = "excellent" | "very_good" | "good" | "medium" | "weak";
// التقييم اللفظي والألوان:
// ممتاز (أخضر داكن 🟢) = 18-20
// جيد جداً (أخضر 🟢) = 15-17
// جيد (أزرق/سماوي 🔵) = 12-14
// متوسط (برتقالي 🟡) = 10-11
// ضعيف (أحمر 🔴) = أقل من 10

export type StudentEvaluation = {
  id: string;
  studentName: string; // اسم التلميذ
  className: string; // القسم : "1 م 1" ، "1 م 2" ، "1 م 3" ، "2 م 3"
  groupName: "فوج 1" | "فوج 2" | "القسم كامل"; // الفوج في حصة التفويج (أعمال موجهة)
  // 1. كراس الدروس والأعمال الموجهة (5 نقاط)
  notebookScore: number; // 0 إلى 5
  notebookComplete?: boolean; // كراس كامل دون نقص دروس
  // 2. الواجبات المنزلية (5 نقاط)
  homeworkScore: number; // 0 إلى 5
  homeworkDone?: boolean; // واجب كراس المحاولات منجز
  // 3. السلوك والانضباط وإحضار الأدوات والكتاب (5 نقاط)
  toolsScore: number; // 0 إلى 5
  hasTools?: boolean; // إحضار الأدوات الهندسية والكتاب
  // 4. حل النشاط والمشاركة الفعالة (5 نقاط)
  activityScore: number; // 0 إلى 5
  // المجموع الإجمالي التلقائي من 20
  totalScore: number; // 0 إلى 20
  rating: EvaluationRating; // التقدير اللفظي
  ratingColor: "green" | "emerald" | "amber" | "rose"; // شارة اللون السريعة
  notes?: string; // ملاحظة الأستاذ (مثلاً: استدراك درس سابق، كراس نموذجي...)
  updatedAt: string;
};

export type InspectionRecord = {
  studentName: string;
  lessonsDone: number; // عدد الدروس المكتوبة (مثلاً 8 من 8)
  homeworksDone: number; // عدد الواجبات المنجزة (مثلاً 8 من 8)
  behaviorScore: number; // علامة السلوك والأدوات (من 5)
  activityScore: number; // علامة حل النشاط والمشاركة (من 5)
  score: number; // علامة هذه المراقبة من 20 (تحسب تلقائياً)
  notes?: string; // ملاحظة سريعة للتلميذ
};

export type InspectionSession = {
  id: string;
  sessionNumber: number; // 1, 2, 3...
  title?: string; // مثلاً: المراقبة الأولى (الدروس 1 إلى 8)
  date: string; // اليوم والتاريخ : مثلاً "الأربعاء 09 أكتوبر 2026"
  className: string; // القسم : "1 م 1" ، "1 م 2" ، "1 م 3" ، "2 م 3"
  groupName: "فوج 1" | "فوج 2" | "القسم كامل"; // الفوج المعني
  lessonRange: string; // مجال الدروس: مثلاً "الدروس من 1 إلى 8"
  totalLessons: number; // عدد الدروس المقررة للمراقبة (مثلاً 8)
  totalHomeworks: number; // عدد الواجبات المقررة للمراقبة (مثلاً 8)
  records: Record<string, InspectionRecord>; // سجلات التلاميذ (مفتاحها اسم التلميذ)
  createdAt: string;
  updatedAt: string;
};

export type StudentRosterItem = {
  id: string;
  studentName: string;
  className: string;
  groupName?: "فوج 1" | "فوج 2" | "القسم كامل" | string;
  birthDate?: string; // YYYY-MM-DD
  gender?: "M" | "F" | string;
  isRepeater?: boolean;
  parentPhone?: string;
  notes?: string;
};

export type StudentGradeRecord = {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  academicYear?: string;
  trimester: 1 | 2 | 3;

  // تفاصيل التقويم المستمر (المجموع 20 نقطة)
  behaviorScore?: number | string; // 1. المشاركة والسلوك (4 نقاط)
  quiz1Score?: number | string; // 2. استجواب 1 (4 نقاط)
  homework1Score?: number | string; // 3. وظيفة 1 (نقطتان)
  quiz2Score?: number | string; // 4. استجواب 2 (4 نقاط)
  homework2Score?: number | string; // 5. وظيفة 2 (نقطتان)
  notebook1Score?: number | string; // 6. كراس 1 (نقطتان)
  notebook2Score?: number | string; // 7. كراس 2 (نقطتان)
  bonusScore?: number | string; // 8. نقاط إضافية (حل واجبات)
  continuousScore?: number | string; // مجموع التقويم التلقائي (من 20)

  // الفرض، المراقبة، الاختبار والمعدل
  test1Score?: number | string; // علامة الفرض (من 20)
  test2Score?: number | string; // فرض 2 إن وجد
  continuousMonitoring?: number | string; // المراقبة المستمرة = (الفرض + التقويم) / 2
  examScore?: number | string; // الاختبار (من 20)
  termAverage?: number | string; // المعدل الفصلي

  rank?: number;
  totalStudents?: number;
  classAvg?: number;
  appreciation?: string;
  // التقويم المعتمد بقرار الأستاذ (يتقدم على المحسوب في المراقبة والمعدل والكشوف)
  continuousAdjusted?: number;
  continuousBase?: number | string; // التقويم قبل الاعتماد (للتراجع)
  continuousSuggested?: number; // ما اقترحه النظام وقت الاعتماد
  continuousAdjustReason?: string;
  continuousRaiseMode?: string; // نظام الرفع: performance | lenient:15 | manual
  continuousAdjustedAt?: string;
  customScores?: Record<string, any>;
  evaluatedColumns?: Record<string, boolean>;
  updatedAt?: string;
};

export type AnnouncementCategory = "absence" | "lesson" | "update" | "general" | "urgent" | "test" | "remedial";

export type Announcement = {
  id: string;
  title: string; // عنوان الإعلان (مثلاً: تنبيه غياب، رفع حل واجب، ملاحظة...)
  content: string; // نص الإعلان والتفاصيل
  category: AnnouncementCategory; // نوع الإعلان (absence: غياب، lesson: دروس/واجبات، update: تحديث، general: عام، urgent: عاجل)
  date: string; // تاريخ الإعلان أو اليوم المعني
  pinned?: boolean; // هل الإعلان مثبت في الأعلى
  eventDate?: string; // YYYY-MM-DD: موعد الفرض/الحصة — يختفي الإعلان عن الزوار بعده
  eventTime?: string; // "08:00"
  classes?: string[]; // الأفواج المعنية (فارغ = الكل)
  active?: boolean; // هل الإعلان ظاهر للزوار
  createdAt: string;
  views?: number; // إجمالي المشاهدات
  uniqueDevicesCount?: number; // عدد الأجهزة والتلاميذ الفريدين
  viewedDevices?: string[]; // مصفوفة معرفات الأجهزة لمنع تكرار الحساب لنفس الجهاز
};

export type MessageCategory = "question" | "suggestion" | "criticism" | "other" | string;

export type MessageReply = {
  content: string; // نص رد الأستاذ
  repliedAt: string; // تاريخ ووقت الرد
  isPublic?: boolean; // هل يُعرض في الإجابات العامة لتعم الفائدة
  author?: string;
};

export type AnonymousMessage = {
  id: string;
  category: MessageCategory; // تصنيف الرسالة (سؤال ❓، اقتراح 💡، نقد بنّاء ⚖️، أخرى 💬)
  targetLevel?: string; // اختياري: "1 متوسط" | "2 متوسط" | "ولي أمر" | "غير محدد"
  content: string; // نص الرسالة
  createdAt: string;
  read?: boolean; // هل تمت قراءتها من الأستاذ

  // معلومات اختيارية للمرسل والتلميذ
  studentName?: string; // اسم التلميذ (اختياري)
  senderName?: string; // اسم الولي أو المرسل (اختياري)
  senderPhone?: string; // رقم هاتف / واتساب للتواصل والرد (اختياري)
  className?: string; // القسم أو الفوج (اختياري، مثلاً 1م1، 1م2، 1م3، 2م3)
  trackingCode?: string; // رمز تتبع فريد وسهل (مثل M-4821) للمتابعة والردود
  reply?: MessageReply; // رد الأستاذ
};

export type VisitorDeviceType = "mobile" | "desktop" | "tablet";

export type AnalyticsEventLog = {
  id: string;
  timestamp: string; // ISO string
  type: "visit" | "lesson_view";
  visitorId: string; // Persistent device UUID e.g. "dev_a1b2c3d4"
  shortDeviceId: string; // Readable code e.g. "DEV-A1B2"
  isNewVisitor: boolean; // First time seen
  visitIndex: number; // 1 = first visit, 2+ = returning
  deviceType: VisitorDeviceType;
  os: string;
  browser: string;
  screen?: string;
  path?: string;
  lessonId?: string;
  lessonTitle?: string;
  level?: 1 | 2;
  referrer?: string;
};

export type HourlyBucket = {
  date: string; // YYYY-MM-DD
  hour: number; // 0..23
  visits: number;
  views: number;
  devices: string[]; // unique visitorIds for this hour
};

export type DailyBucket = {
  date: string; // YYYY-MM-DD
  visits: number;
  views: number;
  uniqueDevices: number;
  newVisitors: number;
  returningVisitors: number;
  devicesBreakdown: {
    mobile: number;
    desktop: number;
    tablet: number;
  };
  browsers: Record<string, number>;
  os: Record<string, number>;
};

export type KnownDeviceSummary = {
  id: string; // visitorId
  shortId: string; // e.g. DEV-8F2A
  deviceType: VisitorDeviceType;
  os: string;
  browser: string;
  screen?: string;
  firstSeen: string;
  lastSeen: string;
  totalVisits: number;
  totalViews: number;
  lastPage?: string;
  lastLessonTitle?: string;
};

export type FeatureMetric = {
  views: number; // إجمالي المشاهدات والفتحات للخدمة
  uniqueDevicesCount: number; // عدد الأجهزة والتلاميذ الفريدين
  viewedDevices?: string[]; // معرفات الأجهزة لمنع التكرار
};

// سجل يوم مستقل (بتوقيت الجزائر) — لا تراكم بين الأيام
export type DayStatsV2 = {
  date: string;
  sessions: number; // عدد الجلسات (زيارات)
  pageViews: number;
  devices: Record<string, { v: number; t: VisitorDeviceType; n: 0 | 1; p: Record<string, 1>; o?: string; b?: string; h?: number }>; // v زيارات، n جديد؟، p صفحات زارها، o نظام، b متصفح، h ساعة أول ظهور
  pages: Record<string, { views: number; devices?: number }>; // devices قديم: يُشتق الآن من الأجهزة
  hours?: Record<string, number>; // قديم: يُشتق الآن من الأجهزة
  flow: Record<string, number>; // "من→إلى"
  os?: Record<string, number>; // قديم: يُشتق الآن من الأجهزة
  browsers?: Record<string, number>; // قديم
};

export type SiteAnalyticsData = {
  daysV2?: Record<string, DayStatsV2>; // key: YYYY-MM-DD (توقيت الجزائر)
  daysV2Since?: string; // بداية القياس الدقيق
  totalVisits: number;
  lastVisit?: string;
  todayVisits?: number;
  todayDate?: string;
  todayViews?: number;
  totalViews?: number;
  uniqueDevicesCount?: number;
  featureBaselineRemoved?: boolean; // أُزيلت الأرقام التقديرية القديمة من عدادات الخدمات (مرة واحدة)
  featureStats?: Record<string, FeatureMetric>; // إحصائيات الخدمات المحددة (calculator, rewards, grades, parents, honor, messages)
  hourly?: Record<string, HourlyBucket>; // key: "YYYY-MM-DD_HH"
  daily?: Record<string, DailyBucket>; // key: "YYYY-MM-DD"
  knownDevices?: Record<string, KnownDeviceSummary>; // key: visitorId
  recentEvents?: AnalyticsEventLog[]; // last ~150-200 events
  quizStats?: Record<string, Record<string, { attempts: number; correct: number }>>; // إحصاءات مجهولة للاختبارات القصيرة: [lessonId][questionId]
  ratings?: Record<string, Record<string, number>>; // تقييم الدروس بالنجوم 1–5: [lessonId][deviceId] (لكل جهاز تقييم واحد قابل للتعديل)
};

/** أرقام تقديرية كانت تُضاف سابقاً فوق العدّ الحقيقي؛ تُستعمل الآن فقط لإزالتها من القيم المخزّنة */
export const LEGACY_FEATURE_BASELINE: Record<string, { views: number; uniqueDevicesCount: number }> = {
  calculator: { views: 412, uniqueDevicesCount: 84 },
  rewards: { views: 348, uniqueDevicesCount: 76 },
  grades: { views: 520, uniqueDevicesCount: 98 },
  parents: { views: 195, uniqueDevicesCount: 52 },
  honor: { views: 260, uniqueDevicesCount: 65 },
  messages: { views: 180, uniqueDevicesCount: 45 },
};

/** يحوّل إحصاءة خدمة مخزّنة إلى عدّ حقيقي (يطرح الرقم التقديري القديم إن لم تُنظَّف بعد) */
export function realFeatureMetric(
  siteAnalytics: SiteAnalyticsData | null | undefined,
  featureKey: string
): { views: number; uniqueDevicesCount: number } {
  const stat = siteAnalytics?.featureStats?.[featureKey];
  if (!stat) return { views: 0, uniqueDevicesCount: 0 };
  const deviceCount = stat.viewedDevices?.length || 0;
  if (siteAnalytics?.featureBaselineRemoved) {
    return { views: Math.max(0, stat.views || 0, deviceCount), uniqueDevicesCount: Math.max(stat.uniqueDevicesCount || 0, deviceCount) };
  }
  const base = LEGACY_FEATURE_BASELINE[featureKey] || { views: 0, uniqueDevicesCount: 0 };
  return { views: Math.max(0, (stat.views || 0) - base.views), uniqueDevicesCount: deviceCount };
}

export function getFeatureMetrics(
  siteAnalytics?: SiteAnalyticsData | null,
  featureKey?: string
): { views: number; uniqueDevicesCount: number } {
  if (!featureKey) return { views: 0, uniqueDevicesCount: 0 };
  return realFeatureMetric(siteAnalytics, featureKey);
}

export type LessonsData = {
  lessons: Lesson[];
  summons?: ParentSummons[];
  honors?: HonorStudent[];
  penalties?: Penalty[];
  evaluations?: StudentEvaluation[];
  inspectionSessions?: InspectionSession[];
  studentRoster?: StudentRosterItem[];
  gradebookRecords?: StudentGradeRecord[];
  parentGradebookLookup?: any[];
  announcements?: Announcement[];
  pushLog?: import("./fcm").PushLogEntry[]; // آخر إشعارات أُرسلت لتطبيق الهاتف (للسقف اليومي)
  anonymousMessages?: AnonymousMessage[];
  siteAnalytics?: SiteAnalyticsData;
  rewardSubmissions?: RewardProofSubmission[];
  examReviews?: ExamReview[];
  gradesPortal?: GradesPortalState; // فتح/غلق فضاء استعلام الأولياء عن النقاط
  gradesViews?: import("./gradesViews").GradesViewsState; // عدّاد اطلاع الأولياء (بلا أسماء)
  weeklyDiary?: WeeklyDiaryEntry[]; // الدفتر الأسبوعي: حصة لكل (تاريخ، توقيت، فوج) — خاص بالأستاذ
  diarySettings?: DiarySettings; // ترويسة طباعة الدفترين
  publicPrivacy?: import("./privacy").PublicPrivacy; // إخفاء ألقاب التلاميذ في الصفحات العامة
  publicStats?: import("./publicStats").PublicStatsSettings; // صفحة مستوى الأفواج العامة (أرقام مجمّعة فقط)
  progression?: ProgressionPlan[]; // التدرج السنوي لكل مستوى — خاص بالأستاذ
  monthlyPlans?: MonthlyPlan[]; // المخطط الشهري (تعديلات الأستاذ على ما يُشتق من التدرج)
  internship?: import("./internship").InternshipNotebook; // دفتر التربص — خاص بالأستاذ
  remedialSessions?: import("./remedial").RemedialSession[]; // حضور حصص المعالجة
  diaryCalendar?: import("./calendar").OrgCalendar; // الرزنامة التنظيمية (التكوين، العطل، المواعيد)
  diaryTimetable?: import("./timetable").Timetable; // جدول التوقيت الأسبوعي للأستاذ
  diaryReadiness?: import("./readiness").ReadinessChecks; // جاهزية الملف: البنود الورقية التي يؤشّرها الأستاذ
};

/** أسبوع في المخطط الشهري: نص المبرمج إن عدّله الأستاذ، وملاحظاته */
export type MonthlyWeek = { sunday: string; planned?: string; notes?: string };

export type MonthlyPlan = {
  id: string; // "1-2026-12"
  level: number;
  month: string; // YYYY-MM
  objectives?: string;
  weeks: MonthlyWeek[];
  updatedAt?: string;
};

/** مرحلة من سيرورة الحصة في الدفتر اليومي */
export type DiaryStep = { id: string; label: string; content: string };

/** نص الدفتر اليومي لحصة واحدة (مسودة آلية يعدّلها الأستاذ) */
export type DailyPlan = {
  objectives: string; // الأهداف / مؤشرات الكفاءة
  steps: DiaryStep[]; // سيرورة الحصة
  assessment: string; // التقويم
  source?: "ai" | "template" | "manual" | "jusoor";
  updatedAt?: string;
};

/** حصة في الدفتر الأسبوعي */
export type WeeklyDiaryEntry = {
  id: string;
  date: string; // YYYY-MM-DD
  periodTime: string; // "08:00 - 09:00"
  className: string; // 1م1 ...
  lessonTitle: string; // عنوان المورد / الحصة
  section?: string; // "المقطع 2 | إنجاز مماثلات أشكال مستوية"
  field?: string; // الميدان
  sessionType?: string; // درس، أعمال موجهة، فرض...
  lessonNoteNumber?: string; // رقم المذكرة
  homework?: string;
  notes?: string;
  lessonId?: string; // ربط اختياري بدرس من دروس المنصة
  daily?: DailyPlan;
  source?: "jusoor";
  /** تصنيف يدوي للحصة في دفتر النصوص (يتقدم على التصنيف الآلي) */
  textbookKinds?: import("./textbook").TextbookKind[];
  createdAt: string;
  updatedAt?: string;
};

/** مورد في التدرج السنوي */
export type ProgressionResource = {
  id: string;
  title: string;
  number?: number; // رقم المورد داخل المقطع
  lessonId?: string;
  weekFrom?: number; // الأسبوع الدراسي (1 = أول أسبوع من السنة)
  weekTo?: number;
  /** الشهر والأسبوع فيه كما في التدرج الرسمي: "YYYY-MM:w" (يُقدَّم على weekFrom) */
  slot?: string;
  /** محطة (وضعية انطلاقية، تقويم، وظيفة، فرض، إدماج...) وليست مورداً معرفياً: لا تُحسب في المقارنة */
  kind?: "milestone";
};

/** مقطع تعلمي في التدرج السنوي */
export type ProgressionSection = {
  id: string;
  title: string; // "المقطع 1: الأعداد الطبيعية..."
  field?: string;
  resources: ProgressionResource[];
};

/** التدرج السنوي لمستوى (1 = أولى متوسط، 2 = ثانية...) */
export type ProgressionPlan = {
  id: string; // "level-1" (معرّف ثابت حتى يدمجه الحفظ المتزامن)
  level: number;
  yearStart: string; // YYYY-MM-DD: أحد أول أسبوع دراسي
  breaks?: { from: string; to: string }[]; // العطل: أسابيعها لا تُحسب
  sections: ProgressionSection[];
  /** أول أحد لكل شهر إن خالف الحساب الآلي: { "2026-10": "2026-10-04" } */
  monthStarts?: Record<string, string>;
  /** أعمال موجهة لكل أسبوع: { "2026-10:1": "إدماج جزئي" } */
  guided?: Record<string, string>;
  /** سطور خارج المقاطع (تقويم تشخيصي، اختبارات الفصل...) */
  markers?: { id: string; slot: string; text: string }[];
  directorate?: string; // مديرية التربية لولاية
  schoolYear?: string; // 2026/2027
  updatedAt?: string;
};

export type DiarySettings = {
  teacherName?: string;
  schoolName?: string;
  subject?: string;
  inspectorName?: string;
  principalName?: string;
};

/** حالة فضاء استعلام الأولياء (/grades): يغلقه الأستاذ مع ملاحظة يكتبها بنفسه */
export type GradesPortalState = {
  open: boolean;
  message?: string; // سبب الغلق وموعد الفتح، يكتبه الأستاذ
  showComparison?: boolean; // إظهار مقارنة الفرض ↔ الاختبار لكل ولي (مخفية افتراضياً)
  updatedAt?: string;
};

export type RewardChallengeTierId =
  | "tier1_remontada"
  | "tier2_full_mark"
  | "tier3_excellence"
  | "tier4_elite";

export type RewardChallengeTier = {
  id: RewardChallengeTierId;
  name: string;
  shortName: string;
  badge: string;
  conditionText: string;
  detailedCondition: string;
  targetAudience: string;
  minScoreText: string;
  colorName: "amber" | "slate" | "yellow" | "purple";
};

export type RewardProofSubmission = {
  id: string;
  studentName: string;
  className: string;
  tierId: RewardChallengeTierId;
  parentPhone?: string;
  proofImageUrl: string;
  notes?: string;
  status: "pending" | "approved" | "rejected";
  teacherFeedback?: string;
  submittedAt: string;
  reviewedAt?: string;
};

export const REWARD_TIERS: RewardChallengeTier[] = [
  {
    id: "tier1_remontada",
    name: "تحدي الريمونتادا والقفزة الكبرى",
    shortName: "الريمونتادا",
    badge: "⚡ الريمونتادا",
    conditionText: "علامة الاختبار فوق 17",
    detailedCondition: "الحصول في اختبار مادة الرياضيات على علامة فوق 17 من 20",
    targetAudience: "تلاميذ الفرض الأول (أقل من 5 نقاط)",
    minScoreText: "فرض أقل من 5",
    colorName: "amber",
  },
  {
    id: "tier2_full_mark",
    name: "تحدي العلامة الكاملة",
    shortName: "العلامة الكاملة",
    badge: "🥈 التحدي الفضي",
    conditionText: "علامة الاختبار 20 / 20",
    detailedCondition: "الحصول في اختبار مادة الرياضيات على العلامة الكاملة 20 من 20",
    targetAudience: "تلاميذ الفرض الأول (من 5 إلى أقل من 10)",
    minScoreText: "فرض من 5 إلى أقل من 10",
    colorName: "slate",
  },
  {
    id: "tier3_excellence",
    name: "تحدي الامتياز الفصلي",
    shortName: "الامتياز الفصلي",
    badge: "🥇 التحدي الذهبي",
    conditionText: "اختبار 20 + معدل الفصل فوق 15",
    detailedCondition: "الحصول في اختبار الرياضيات على 20 / 20 + معدل الفصل الأول العام فوق 15 من 20",
    targetAudience: "تلاميذ الفرض الأول (من 10 إلى أقل من 15)",
    minScoreText: "فرض من 10 إلى أقل من 15",
    colorName: "yellow",
  },
  {
    id: "tier4_elite",
    name: "تحدي النخبة والعباقرة",
    shortName: "النخبة والعباقرة",
    badge: "💎 التحدي الماسي",
    conditionText: "اختبار 20 + معدل الفصل فوق 18",
    detailedCondition: "الحصول في اختبار الرياضيات على 20 / 20 + معدل الفصل الأول العام فوق 18 من 20",
    targetAudience: "تلاميذ الفرض الأول (من 15 إلى 20)",
    minScoreText: "فرض من 15 إلى 20",
    colorName: "purple",
  },
];

export const REWARD_REGULATION_NOTICE =
  "توزع الهدايا والجوائز بحسب عدد الفائزين المتأهلين، وفي حال كان عدد الفائزين أكثر من المتوقع، يحق للأستاذ تشديد معايير وشروط المفاضلة لضمان تكريم التلاميذ الأكثر اجتهاداً واستحقاقاً.";

export const LEVELS = {
  1: { label: "السنة الأولى متوسط", short: "1 متوسط" },
  2: { label: "السنة الثانية متوسط", short: "2 متوسط" },
} as const;

export const NOTEBOOKS = {
  lessons: {
    id: "lessons" as NotebookType,
    title: "كراس الدروس",
    subtitle: "192 صفحة • الميادين، المقاطع وحلول الواجبات",
    short: "كراس الدروس",
    icon: "📘",
  },
  directed_work: {
    id: "directed_work" as NotebookType,
    title: "الأعمال الموجهة",
    subtitle: "96 صفحة • حصص التفويج وتطبيقات القسم",
    short: "الأعمال الموجهة",
    icon: "📗",
  },
  worksheets: {
    id: "worksheets" as NotebookType,
    title: "سلاسل التمارين",
    subtitle: "سلاسل التمارين، الواجبات الورقية والحلول",
    short: "سلاسل التمارين",
    icon: "📑",
  },
  summaries: {
    id: "summaries" as NotebookType,
    title: "الملخصات والمطويات",
    subtitle: "ملخصات القواعد، بطاقات القوانين ومراجعة الاختبارات",
    short: "الملخصات",
    icon: "📌",
  },
} as const;

export const COMMON_FIELDS = [
  "أنشطة عددية",
  "أنشطة هندسية",
  "تنظيم معطيات",
] as const;

export const RECEPTION_INFO = {
  officialDay: "الأربعاء",
  officialTime: "10:00 إلى 11:00 صباحاً",
  extraDay: "الأحد",
  extraTime: "08:00 إلى 09:00 صباحاً",
  extraNote: "توقيت إضافي (مبادرة من الأستاذ لعدم الانتظار لأسبوع كامل) وليس ساعة استقبال رسمية",
  location: "متوسطة المجاهد باهي علي",
  motto: "أود استقبالكم الآن لمتابعة مستوى أبنائكم ومعالجة النقائص، وليس بعد الإعلان عن نتائج الفصل الأول!",
} as const;

/** «ماذا تراجع للاختبار»: قائمة دروس/ملفات يختارها الأستاذ مع رسالة، تظهر للتلاميذ في صفحة /review */
export type ExamReviewItem = { lessonId: string; note?: string };
export type ExamReview = {
  id: string;
  title: string;
  message?: string;
  level?: 1 | 2 | null; // المستوى المعني (اختياري: فارغ = الجميع)
  examDate?: string; // نص حر أو تاريخ ISO (اختياري)
  items: ExamReviewItem[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
};
