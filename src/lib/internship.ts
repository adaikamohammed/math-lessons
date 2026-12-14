// دفتر التربص: بطاقة مرافقة الأستاذ المتربص (المفتشية العامة للبيداغوجيا، المراسلة 640/11/م.ع.ب/2014)،
// رزنامة المرافقة، بطاقة تقويم أستاذ متربص، والندوات الداخلية. البنية ثابتة، والقيم كلها فارغة افتراضياً.

export type InfoField = { key: string; label: string; wide?: boolean };

/** معلومات البطاقة (الصفحة الأولى) */
export const INFO_FIELDS: InfoField[] = [
  { key: "wilaya", label: "الولاية" },
  { key: "commune", label: "البلدية" },
  { key: "school", label: "المؤسسة" },
  { key: "traineeName", label: "اسم ولقب الأستاذ المتربص", wide: true },
  { key: "birth", label: "تاريخ ومكان الميلاد", wide: true },
  { key: "startDate", label: "تاريخ بداية التربص" },
  { key: "visaNumber", label: "تأشيرة الوظيف العمومي رقم" },
  { key: "visaDate", label: "بتاريخ" },
  { key: "degree", label: "الشهادة المتحصل عليها" },
  { key: "degreeDate", label: "بتاريخ" },
  { key: "university", label: "من جامعة" },
  { key: "mentorName", label: "الأستاذ المرافق (المكون)" },
  { key: "mentorSchool", label: "مؤسسة العمل" },
  { key: "inspectorName", label: "المفتش المشرف" },
  { key: "subject", label: "المادة" },
];

export type SessionField = { key: string; label: string; kind?: "text" | "line" | "yesno"; rows?: number };

export type SessionDef = {
  n: number;
  title: string;
  description: string;
  fields: SessionField[]; // إضافة إلى "ملاحظات الأستاذ المكون" العامة
  request?: string; // ملاحظة هامة: ما يُطلب من المتربص للحصة القادمة
};

const LESSON: SessionField[] = [
  { key: "lessonTitle", label: "عنوان الحصة", kind: "line" },
  { key: "activityType", label: "نوع النشاط", kind: "line" },
  { key: "className", label: "القسم", kind: "line" },
];
const POS_NEG: SessionField[] = [
  { key: "positives", label: "النقاط الإيجابية" },
  { key: "improvements", label: "النقاط التي تستوجب التحسين" },
];
const NEEDS: SessionField = { key: "needs", label: "ملاحظات الأستاذ المكون حول النقاط الواجب إثارتها لتلبية حاجات المتربص" };

export const TEST_QUESTIONS = [
  "هل تم إبراز الكفاءات المراد تقويمها وكذا المحتوى العلمي؟",
  "هل غطى موضوع الفرض جزءاً من المنهاج الدراسي المقرر؟",
  "هل كان منسجماً مع الوقت المخصص له؟",
  "هل كان مناسباً لمستوى التلاميذ؟",
  "هل كانت الأسئلة واضحة ومحددة المطلوب وغير قابلة للتأويل؟",
  "هل خلت الأسئلة من الأخطاء اللغوية والعلمية؟",
  "هل كانت البيانات والرسوم واضحة (في حالة توفرها)؟",
];

export const SESSIONS: SessionDef[] = [
  {
    n: 1,
    title: "التعرف على وثائق الأستاذ",
    description:
      "تعقد جلسة بين الأستاذ المكون والأستاذ المتربص بغرض التعرف على وثائق عمل الأستاذ وكذا السندات الرسمية، لا سيما: المنهاج، الوثيقة المرافقة، الكتاب المدرسي، دليل الكتاب المدرسي، المذكرة البيداغوجية، كراس التنقيط، التوزيع السنوي، دفتر المراسلة، كشف النقاط الفصلي...",
    fields: [],
  },
  {
    n: 2,
    title: "استغلال السندات التربوية في تحضير «وضعية تعلمية»",
    description:
      "تعقد جلسة بين الأستاذ المكون والأستاذ المتربص بغرض التعرف على كيفية استغلال السندات التربوية لتحضير «وضعية تعلمية» (درس)، لا سيما: المنهاج والوثيقة المرافقة وكذا الكتاب المدرسي ودليل الأستاذ.",
    fields: [],
  },
  {
    n: 3,
    title: "تحضير بطاقة تسيير حصة (مذكرة بيداغوجية)",
    description:
      "تعقد جلسة بين الأستاذ المكون والأستاذ المتربص بغرض التعرف على كيفية تحضير مذكرة بيداغوجية (بطاقة تسيير حصة) وفق ما تقتضيه المقاربة المعتمدة (المقاربة بالكفاءات)، مع تقديم نماذج مختلفة.",
    fields: [],
    request: "يُطلب من الأستاذ المتربص تحضير بطاقة تسيير حصة (مذكرة درس).",
  },
  {
    n: 4,
    title: "مناقشة «بطاقة تسيير حصة» المعدة من طرف الأستاذ المتربص",
    description:
      "خلال هذه الحصة تتم مناقشة بطاقة تسيير الحصة (المذكرة البيداغوجية) المنجزة من طرف الأستاذ المتربص، لا سيما تنظيم خطوات الحصة، منهجية التقديم، إدراج التقويم بأنواعه...",
    fields: [
      { key: "positives", label: "النقاط الإيجابية في تحضير الحصة" },
      { key: "improvements", label: "النقاط التي تستوجب التحسين" },
      { key: "other", label: "ملاحظات أخرى" },
    ],
  },
  {
    n: 5,
    title: "متابعة «وضعية تعلمية» (درس) ومناقشتها (1)",
    description:
      "يقوم الأستاذ المكون بتنشيط «وضعية تعلمية» بحضور الأستاذ المتربص. خلال هذه الحصة تتم مناقشة الوضعية التعلمية من جميع جوانبها، مع التركيز على: مراحلها، الوقت المخصص لكل مرحلة، أهمية التقويم التكويني، أهمية التسجيل على السبورة، ما يكتبه التلاميذ على كراريسهم، استغلال الوسائل خلال الحصة...",
    fields: LESSON,
    request: "يُطلب من المتربص تحضير موضوع الحصة (الدرس) القادمة.",
  },
  {
    n: 6,
    title: "متابعة «وضعية تعلمية» (درس) ومناقشتها (2)",
    description:
      "بعد متابعة الحصة التي ينشطها الأستاذ المكون تتم المناقشة كالآتي: مقارنة ما حضّره المتربص مع ما حضّره الأستاذ المكون متبوعاً بمناقشة مستفيضة؛ مناقشة الحصة من جميع جوانبها مع التركيز على مراحلها، الوقت المخصص لكل منها، أهمية التقويم التكويني، أهمية التسجيل على السبورة، ما يكتبه التلاميذ على كراريسهم، استغلال الوسائل التعليمية خلال الحصة...",
    fields: LESSON,
    request: "يُطلب من المتربص تحضير «وضعية تعلمية» لتقديمها أمام الأستاذ المكون.",
  },
  {
    n: 7,
    title: "تحضير «وضعية تعلمية» وتنشيطها (1)",
    description:
      "بعد متابعة الحصة التي ينشطها الأستاذ المتربص تتم المناقشة كالآتي: مقارنة ما حضّره المتربص مع ما حضّره الأستاذ المكون، متبوعة بمناقشة مستفيضة؛ مناقشة الحصة من جميع جوانبها مع التركيز على: مراحل الحصة، الوقت المخصص لكل منها، أهمية التقويم التكويني، أهمية التسجيل على السبورة، ما يكتبه التلاميذ على كراريسهم، استغلال الوسائل.",
    fields: LESSON,
    request: "يُطلب من المتربص تحضير «وضعية تعلمية» (درس) لتنشيطها أمام الأستاذ المكون.",
  },
  {
    n: 8,
    title: "تحضير «وضعية تعلمية» وتنشيطها (2)",
    description:
      "بعد متابعة الحصة التي نشطها المتربص تتم مناقشتها من جميع الجوانب، لا سيما: الربط بين الكفاءات المستهدفة والمضمون، النشاطات المختارة ومدى تحقيقها للأهداف المستهدفة، أهمية التخطيط للدرس، مكانة التقويم في الفعل التعليمي/التعلمي، مدى جعل التلميذ محور العملية التعليمية/التعلمية...",
    fields: [...LESSON, ...POS_NEG, NEEDS],
    request: "يُطلب من المتربص تحضير «وضعية تعلمية» لتنشيطها أمام الأستاذ المكون.",
  },
  {
    n: 9,
    title: "تحضير «وضعية تعلمية» وتنشيطها (3)",
    description:
      "بعد متابعة الحصة التي نشطها الأستاذ المتربص تتم مناقشتها من جميع الجوانب، لا سيما: تنظيم الأفواج، تقويم أعمال التلاميذ، مراقبة كراريس التلاميذ، استغلال واستعمال الوسائل البيداغوجية، الاهتمام بالفوارق الفردية...",
    fields: [...LESSON, ...POS_NEG, NEEDS],
    request: "يُطلب من الأستاذ المتربص تحضير بحث قصير حول أهمية التقويم وأنواعه ووسائله.",
  },
  {
    n: 10,
    title: "مناقشة موضوع التقويم",
    description:
      "في هذا اللقاء يناقش الأستاذ المكون رفقة الأستاذ المتربص موضوع «التقويم»، لا سيما: التقويم كعنصر من عناصر المنهاج؛ التقويم جزء لا يتجزأ من الفعل التعليمي/التعلمي؛ أنواع التقويم: التشخيصي، التكويني، التحصيلي؛ أهمية التقويم المستمر وقراءة المنشور الخاص به وتحليله؛ قراءة كشف النقاط وكيفية حساب معدل المادة والمعدل السنوي.",
    fields: [{ key: "needs", label: "ملاحظات الأستاذ المكون حول النقاط الواجب إثارتها لتلبية حاجات المتربص فيما يخص موضوع التقويم" }],
    request: "يُطلب من الأستاذ المتربص تحضير موضوع فرض للتلاميذ (تعيين المستوى).",
  },
  {
    n: 11,
    title: "مناقشة موضوع الفرض",
    description:
      "في هذا اللقاء يناقش الأستاذ المكون «الفرض» المحضّر من طرف الأستاذ المتربص بطرح مجموعة الأسئلة أدناه. تنبيه: يجب مناقشة الإجابة النموذجية المقترحة من الأستاذ المتربص وتحليلها وكذا سلم التنقيط.",
    fields: [...TEST_QUESTIONS.map((q, i) => ({ key: `q${i + 1}`, label: q, kind: "yesno" as const })), { key: "guidance", label: "توجيهات الأستاذ المكون" }],
    request: "يسلّم الأستاذ المكون لزميله المتربص مجموعة أوراق إجابة التلاميذ (فرض منزلي أو فرض محروس) ويطلب منه تصحيحها وفق نموذج الإجابة والسلم المتفق عليهما.",
  },
  {
    n: 12,
    title: "تصحيح أوراق إجابات التلاميذ",
    description:
      "خلال هذه الحصة يراجع الأستاذ المكون رفقة الأستاذ المتربص مجموعة من أوراق الإجابات، ويشرح له كيفية استنتاج النقائص الواجب معالجتها وكذا طرائق المعالجة المقترحة.",
    fields: [],
    request: "يطلب الأستاذ المكون من المتربص إعداد بحث قصير حول «مفهوم المعالجة البيداغوجية».",
  },
  {
    n: 13,
    title: "إدارة حصة «المعالجة البيداغوجية»",
    description:
      "خلال هذه الحصة يحضر الأستاذ المتربص حصة تُعنى بالمعالجة البيداغوجية ينشطها الأستاذ المكون. عقب الحصة تتم المناقشة من جميع الجوانب التربوية والبيداغوجية، لا سيما: كيفية الإعداد لحصة المعالجة البيداغوجية؛ كيفية تنشيطها؛ الاهتمام بالفوارق الفردية؛ التقويم قصد التثبت من بلوغ الأهداف المسطرة.",
    fields: [],
    request: "يُطلب من الأستاذ المتربص إعداد حصة «المعالجة البيداغوجية» لتنشيطها.",
  },
  {
    n: 14,
    title: "تنشيط حصة «المعالجة البيداغوجية»",
    description: "خلال هذه الحصة ينشط الأستاذ المتربص رفقة مجموعة من التلاميذ حصة «المعالجة البيداغوجية».",
    fields: [
      { key: "prepPositives", label: "النقاط الإيجابية في التحضير" },
      { key: "prepNegatives", label: "النقاط السلبية في التحضير" },
      { key: "runStrengths", label: "نقاط القوة في إدارة هذه الحصة وتنشيطها" },
      { key: "runWeaknesses", label: "نقاط الضعف في إدارة هذه الحصة وتنشيطها" },
      { key: "other", label: "ملاحظات أخرى وتوجيهات" },
    ],
    request: "تحضير بحث حول «أهمية إدراج المعلوماتية في تدريس المادة».",
  },
  {
    n: 15,
    title: "إدماج المعلوماتية في تدريس المادة",
    description:
      "يقدم الأستاذ المتربص عرضاً حول البحث الذي أنجزه. تتم مناقشة الموضوع من مختلف جوانبه مع تبيان أهمية إدراج المعلوماتية في تدريس مختلف المواد ومدى مساهمتها في تحقيق الأهداف المسطرة لحصة تربوية أو مجموعة حصص. يقدم الأستاذ المكون أمثلة واقعية وملموسة من المنهاج.",
    fields: [],
  },
];

// ───────── بطاقة تقويم أستاذ متربص ─────────

export type EvalLevel = "full" | "partial" | "none";
export const EVAL_LEVELS: { key: EvalLevel; label: string }[] = [
  { key: "full", label: "متحكم فيها" },
  { key: "partial", label: "متحكم فيها جزئياً" },
  { key: "none", label: "غير متحكم فيها" },
];

export const EVAL_GROUPS: { title: string; items: { n: string; text: string }[] }[] = [
  {
    title: "تنظيم وضعيات التعلم والتخطيط لها",
    items: [
      { n: "01", text: "التحكم في قراءة المنهاج" },
      { n: "02", text: "تحديد الأهداف لكل حصة" },
      { n: "03", text: "بناء وإدارة وضعيات تعلمية" },
      { n: "04", text: "استعمال الوثائق البيداغوجية المرافقة" },
      { n: "05", text: "التخطيط المحكم للدرس" },
      { n: "06", text: "توظيف أنشطة الدعم والمعالجة البيداغوجية" },
    ],
  },
  {
    title: "تنظيم العمل في حجرة التدريس",
    items: [
      { n: "07", text: "مرافقة التلاميذ من الساحة حتى حجرة القسم" },
      { n: "08", text: "تنظيم مجموعات العمل وتسييرها" },
      { n: "09", text: "تنظيم النشاطات التربوية داخل القسم" },
      { n: "10", text: "تنظيم تدخلات التلاميذ وتوجيههم" },
      { n: "11", text: "الاستعمال الحسن للسبورة والوسائل البيداغوجية" },
      { n: "12", text: "الاهتمام بالأثر الكتابي عند التلاميذ" },
    ],
  },
  {
    title: "تقويم أعمال التلاميذ",
    items: [
      { n: "13", text: "يعرف بين مختلف أنواع التقويمات" },
      { n: "14", text: "يميز بين مختلف عناصر التقويم" },
      { n: "15", text: "ينظم عمليات التقويم المختلفة" },
      { n: "16", text: "يحلل ويستغل النتائج" },
    ],
  },
  {
    title: "إدارة التكوين المستمر الذاتي",
    items: [
      { n: "17", text: "الوعي بأن التكوين الذاتي هو السبيل للتطور" },
      { n: "18", text: "تحديد حاجياته والعمل على تلبيتها بالبحث" },
      { n: "19", text: "تبادل التجارب مع باقي الزملاء" },
      { n: "20", text: "العمل داخل فريق المؤسسة" },
    ],
  },
];

export const EVAL_ITEMS = EVAL_GROUPS.flatMap((g) => g.items);

// ───────── الندوات الداخلية: وثيقة تقييم أستاذ للدرس والوثائق التربوية ─────────

export const SEMINAR_MONTHS = ["أكتوبر", "نوفمبر", "ديسمبر", "جانفي", "فيفري", "مارس", "أفريل", "ماي"];

export const SEMINAR_HEADER: InfoField[] = [
  { key: "school", label: "المتوسطة" },
  { key: "date", label: "التاريخ" },
  { key: "time", label: "التوقيت" },
  { key: "className", label: "القسم" },
  { key: "studentsCount", label: "عدد التلاميذ" },
  { key: "presenter", label: "الأستاذ(ة) المنشط(ة) للدرس" },
  { key: "role", label: "الصفة" },
  { key: "attendees", label: "الأساتذة الحاضرون", wide: true },
  { key: "field", label: "الميدان" },
  { key: "section", label: "المقطع" },
  { key: "resource", label: "المورد" },
  { key: "competence", label: "الكفاءة المستهدفة", wide: true },
];

/** شبكة ما يطّلع عليه الأساتذة الزائرون */
export const SEMINAR_GRID: { title: string; items: { key: string; label: string }[] }[] = [
  {
    title: "التحضير والإعداد (الوثائق)",
    items: [
      { key: "yearly", label: "التوزيع: التدرج السنوي" },
      { key: "monthly", label: "التوزيع: الشهري" },
      { key: "memos", label: "المذكرات" },
      { key: "evalBook", label: "د. التقويم" },
      { key: "trainingBook", label: "د. التكوين" },
      { key: "dailyBook", label: "د. اليومي" },
      { key: "textsLessons", label: "د. النصوص: الدروس" },
      { key: "textsHomework", label: "د. النصوص: الوظائف" },
      { key: "textsQuizzes", label: "د. النصوص: الاستجوابات" },
      { key: "textsExercises", label: "د. النصوص: التطبيقات" },
      { key: "coordination", label: "دفتر التنسيق" },
    ],
  },
  {
    title: "الوسائل التعليمية",
    items: [
      { key: "board", label: "السبورة" },
      { key: "book", label: "الكتاب" },
      { key: "otherTools", label: "وسائل أخرى" },
    ],
  },
  {
    title: "المشاركة والحوار",
    items: [
      { key: "studentsRole", label: "دور التلاميذ" },
      { key: "teacherRole", label: "دور الأستاذ" },
    ],
  },
  {
    title: "منهجية الدرس",
    items: [
      { key: "infoValue", label: "قيمة المعلومات" },
      { key: "infoSequence", label: "تسلسل المعلومات" },
      { key: "stages", label: "احترام المراحل" },
      { key: "method", label: "اختيار الطريقة" },
      { key: "clearGoals", label: "وضوح الأهداف" },
      { key: "goalsReached", label: "بلوغ الأهداف" },
      { key: "timing", label: "التحكم في زمن الحصة" },
    ],
  },
  {
    title: "تقويم أعمال التلاميذ",
    items: [
      { key: "notebooks", label: "مراقبة الكراريس" },
      { key: "tests", label: "الفروض والاختبارات" },
      { key: "homework", label: "الواجبات والوظائف المنزلية" },
    ],
  },
];

// ───────── البيانات المحفوظة ─────────

export type InternshipSession = {
  id: string; // "s1".."s15"
  n: number;
  proposedDate?: string; // الرزنامة: التاريخ المقترح
  altDate?: string; // التاريخ البديل
  changeReason?: string; // سبب تغيير التاريخ
  date?: string; // تاريخ الإنجاز الفعلي
  from?: string;
  to?: string;
  notes?: string; // ملاحظات الأستاذ المكون
  values?: Record<string, string>; // حقول الحصة الخاصة
  done?: boolean;
};

export type Seminar = {
  id: string;
  month: string; // من SEMINAR_MONTHS
  topic?: string; // الموضوع المحتمل
  calendarNotes?: string;
  header: Record<string, string>; // SEMINAR_HEADER
  activities: { id: string; activity: string; remark: string }[];
  grid: Record<string, string>; // SEMINAR_GRID
  guidance?: string; // التوجيهات المقدمة للأستاذ
};

export type InternshipNotebook = {
  info: Record<string, string>;
  directorate?: string; // مديرية التربية لولاية
  sessions: InternshipSession[];
  finalNotes?: string;
  evaluation: { mentor: Record<string, EvalLevel>; self: Record<string, EvalLevel>; date?: string };
  seminars: Seminar[];
  updatedAt?: string;
};

export function emptyNotebook(): InternshipNotebook {
  return {
    info: {},
    sessions: SESSIONS.map((s) => ({ id: `s${s.n}`, n: s.n })),
    evaluation: { mentor: {}, self: {} },
    seminars: [],
  };
}

/** يضمن وجود الحصص الخمس عشرة بترتيبها مهما كان المحفوظ */
export function withAllSessions(nb: InternshipNotebook | undefined | null): InternshipNotebook {
  const base = nb || emptyNotebook();
  const byN = new Map((base.sessions || []).map((s) => [s.n, s]));
  return {
    ...emptyNotebook(),
    ...base,
    evaluation: { ...base.evaluation, mentor: base.evaluation?.mentor || {}, self: base.evaluation?.self || {} },
    sessions: SESSIONS.map((d) => byN.get(d.n) || { id: `s${d.n}`, n: d.n }),
    seminars: base.seminars || [],
  };
}

/** حصة منجزة: مُعلّمة كذلك، أو لها تاريخ إنجاز وملاحظات */
export function sessionDone(s: InternshipSession): boolean {
  return Boolean(s.done || (s.date && (s.notes || Object.values(s.values || {}).some(Boolean))));
}

export function internshipProgress(nb: InternshipNotebook): { done: number; total: number; next: SessionDef | null } {
  const done = nb.sessions.filter(sessionDone);
  const doneSet = new Set(done.map((s) => s.n));
  return { done: done.length, total: SESSIONS.length, next: SESSIONS.find((d) => !doneSet.has(d.n)) || null };
}

/** تقدير المتحكم فيه: عدد البنود لكل مستوى */
export function evalSummary(levels: Record<string, EvalLevel>): Record<EvalLevel | "empty", number> {
  const out = { full: 0, partial: 0, none: 0, empty: 0 };
  for (const it of EVAL_ITEMS) out[levels[it.n] || "empty"]++;
  return out;
}

// ───────── تنظيف ما يرسله المتصفح ─────────

type Loose = Record<string, unknown>;
const txt = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const isYmd = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

function strMap(raw: unknown, keys: string[], n: number): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const k of keys) {
    const v = txt((raw as Loose)[k], n);
    if (v) out[k] = v;
  }
  return out;
}

const SESSION_KEYS = new Map(SESSIONS.map((s) => [s.n, s.fields.map((f) => f.key)]));
const EVAL_KEYS = EVAL_ITEMS.map((i) => i.n);
const LEVEL_KEYS = new Set(EVAL_LEVELS.map((l) => l.key));
const GRID_KEYS = SEMINAR_GRID.flatMap((g) => g.items.map((i) => i.key));
const HEADER_KEYS = SEMINAR_HEADER.map((f) => f.key);

function levels(raw: unknown): Record<string, EvalLevel> {
  const out: Record<string, EvalLevel> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const k of EVAL_KEYS) {
    const v = (raw as Loose)[k];
    if (typeof v === "string" && LEVEL_KEYS.has(v as EvalLevel)) out[k] = v as EvalLevel;
  }
  return out;
}

export function sanitizeNotebook(raw: unknown, now = new Date().toISOString()): InternshipNotebook | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Loose;
  const sessions = (Array.isArray(r.sessions) ? r.sessions : [])
    .filter((s): s is Loose => !!s && typeof s === "object" && SESSION_KEYS.has(Number((s as Loose).n)))
    .map((s) => {
      const n = Number(s.n);
      const out: InternshipSession = { id: `s${n}`, n };
      for (const k of ["proposedDate", "altDate", "date"] as const) if (isYmd(s[k])) out[k] = s[k] as string;
      for (const k of ["from", "to"] as const) if (txt(s[k], 10)) out[k] = txt(s[k], 10);
      if (txt(s.changeReason, 300)) out.changeReason = txt(s.changeReason, 300);
      if (txt(s.notes, 4000)) out.notes = txt(s.notes, 4000);
      const values = strMap(s.values, SESSION_KEYS.get(n) || [], 4000);
      if (Object.keys(values).length) out.values = values;
      if (s.done === true) out.done = true;
      return out;
    });
  const seminars = (Array.isArray(r.seminars) ? r.seminars : [])
    .filter((s): s is Loose => !!s && typeof s === "object")
    .slice(0, 40)
    .map((s, i) => ({
      id: txt(s.id, 60) || `sem_${i}`,
      month: SEMINAR_MONTHS.includes(txt(s.month, 20)) ? txt(s.month, 20) : SEMINAR_MONTHS[0],
      topic: txt(s.topic, 300) || undefined,
      calendarNotes: txt(s.calendarNotes, 1000) || undefined,
      header: strMap(s.header, HEADER_KEYS, 300),
      activities: (Array.isArray(s.activities) ? s.activities : [])
        .filter((a): a is Loose => !!a && typeof a === "object")
        .slice(0, 20)
        .map((a, j) => ({ id: txt(a.id, 60) || `a${j}`, activity: txt(a.activity, 3000), remark: txt(a.remark, 3000) }))
        .filter((a) => a.activity || a.remark),
      grid: strMap(s.grid, GRID_KEYS, 200),
      guidance: txt(s.guidance, 4000) || undefined,
    }))
    .map((s) => Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined)) as Seminar);
  const ev = (r.evaluation && typeof r.evaluation === "object" ? r.evaluation : {}) as Loose;
  const out: InternshipNotebook = {
    info: strMap(r.info, INFO_FIELDS.map((f) => f.key), 200),
    sessions,
    evaluation: { mentor: levels(ev.mentor), self: levels(ev.self) },
    seminars,
    updatedAt: now,
  };
  if (isYmd(ev.date)) out.evaluation.date = ev.date;
  if (txt(r.directorate, 120)) out.directorate = txt(r.directorate, 120);
  if (txt(r.finalNotes, 6000)) out.finalNotes = txt(r.finalNotes, 6000);
  return out;
}
