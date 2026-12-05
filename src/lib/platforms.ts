// شبكة تعلّم (AdaikaTech): الروابط مأخوذة من رموز QR في وثيقة «رؤية متكاملة للتعليم الرقمي»،
// والأوصاف من نصّ الوثيقة نفسها، والتقييمات من Google Play وقت الكتابة.
export type NetworkItem = {
  id: string;
  name: string;
  tagline: string;
  icon: string;
  url: string;
  year: number; // سنة الإطلاق كما في الوثيقة
  store: "play" | "web"; // تحميل من المتجر أو فتح موقع
  group: "students" | "teachers";
  quizOf?: boolean; // من عائلة LearnQuiz
  rating?: number;
};

const play = (pkg: string) => `https://play.google.com/store/apps/details?id=${pkg}&hl=ar`;

export const NETWORK_SITE = "https://adaikatech.com/";
export const LEARNPLUS_SITE = "https://learn-plus.com/";

export const NETWORK: NetworkItem[] = [
  { id: "learnplus", name: "تعلّم بلس", year: 2022, store: "play", group: "students", rating: 3.9, icon: "/platforms/learnplus.webp", url: play("com.adatech.learnpluss"),
    tagline: "منصة تعليمية تفاعلية شاملة: دروس فيديو وحصص مباشرة لتلاميذ الأطوار الثلاثة في الجزائر، بشكل مجاني للجميع." },
  { id: "quiz-am", name: "LearnQuiz AM", year: 2025, store: "play", group: "students", quizOf: true, icon: "/platforms/quiz-am.webp", url: play("com.adatech.learnquiz"),
    tagline: "تعلّم بالاختبارات: أسئلة ممتعة وتحديات تنافسية تحفّز التلميذ وتقيّم مستواه." },
  { id: "quiz-bem", name: "LearnQuiz BEM", year: 2023, store: "play", group: "students", quizOf: true, rating: 5.0, icon: "/platforms/quiz-bem.webp", url: play("com.adatech.learnquizbem"),
    tagline: "تحدٍّ تعليمي ممتع لأصحاب شهادة التعليم المتوسط (البيام)." },
  { id: "quiz-as", name: "LearnQuiz AS", year: 2025, store: "play", group: "students", quizOf: true, icon: "/platforms/quiz-as.webp", url: play("com.adatech.learnquiz_as"),
    tagline: "اختبر فهمك وراجع دروس الثانوي بآلاف الأسئلة والتحديات الذكية." },
  { id: "quiz-bac", name: "LearnQuiz BAC", year: 2023, store: "play", group: "students", quizOf: true, rating: 4.1, icon: "/platforms/quiz-bac.webp", url: play("com.adatech.learnquizbac"),
    tagline: "تحدٍّ تعليمي ممتع لأصحاب البكالوريا." },
  { id: "muaddal", name: "معدّل +", year: 2025, store: "play", group: "students", icon: "/platforms/muaddal.webp", url: play("com.adatech.LearnMoyenne"),
    tagline: "تطبيق ذكي وسريع لحساب المعدلات الدراسية وتتبعها، يساعد التلميذ والولي على تقييم الأداء ووضع أهداف للنجاح." },
  { id: "learnpdf", name: "Learn PDF", year: 2024, store: "play", group: "students", icon: "/platforms/learnpdf.webp", url: play("com.adatech.LearnPdf"),
    tagline: "تصفّح وتحميل ومشاركة الدروس والفروض والامتحانات في جميع المواد ومختلف الأطوار." },
  { id: "mujtama", name: "مجتمع تعلّم", year: 2023, store: "play", group: "students", icon: "/platforms/mujtama.webp", url: play("com.adatech.sociallearn"),
    tagline: "منتدى رقمي تفاعلي وآمن يجمع الأساتذة والتلاميذ لتبادل المعرفة وطرح التساؤلات، للتعليم فقط." },
  { id: "bousala", name: "بوصلة", year: 2023, store: "web", group: "students", icon: "/platforms/bousala.webp", url: "https://bousala.adaikatech.com/",
    tagline: "مساحة تدريبية بدورات مصغّرة ومركّزة لتنمية المهارات الحياتية والأساسية وتوجيه الطلاب نحو مسارات ناجحة." },
  { id: "satr", name: "منصة سطر", year: 2024, store: "web", group: "students", icon: "/platforms/satr.webp", url: "https://blog.learn-plus.com",
    tagline: "مدوّنة تعليمية تنشر مقالات تربوية وتقنية ونصائح توجيهية لمواكبة التطورات وتوعية أطراف المنظومة التربوية." },

  { id: "tadris", name: "تدريس +", year: 2026, store: "play", group: "teachers", icon: "/platforms/tadris.webp", url: play("com.adatech.tadrisplus"),
    tagline: "مساعد رقمي متكامل للأستاذ: إدارة القوائم وتوليد الكشوف وربط الأستاذ بالولي مباشرة." },
  { id: "sanad", name: "منصة سند", year: 2026, store: "web", group: "teachers", icon: "/platforms/sanad.webp", url: "https://sanad.adaikatech.com",
    tagline: "السند البيداغوجي للأستاذ الجزائري: مذكرات وذكاء اصطناعي لتسهيل تخطيط الدروس." },
  { id: "sunna3", name: "صُنّاع تعلّم", year: 2026, store: "web", group: "teachers", icon: "/platforms/sunna3.webp", url: "https://makers.learn-plus.com/",
    tagline: "بيئة تطوعية تجمع الأساتذة والمبدعين لصناعة محتوى تعليمي هادف ومجتمع تربوي تشاركي." },
];

export const NETWORK_STUDENTS = NETWORK.filter((x) => x.group === "students");
export const NETWORK_TEACHERS = NETWORK.filter((x) => x.group === "teachers");
