// شبكة تعلّم بلس: المنصة الأم وتطبيقاتها (بيانات مؤكدة من صفحة المطوّر على Google Play)
export type NetworkApp = {
  id: string;
  name: string;
  tagline: string; // جملة واحدة تقول لمن هو وماذا يقدّم
  icon: string;
  url: string;
  rating?: number; // تقييم Google Play كما ظهر وقت الكتابة
  kind: "platform" | "quiz";
};

const play = (pkg: string) => `https://play.google.com/store/apps/details?id=${pkg}&hl=ar`;

export const LEARNPLUS_SITE = "https://learn-plus.com/";

export const NETWORK_APPS: NetworkApp[] = [
  {
    id: "learnplus",
    name: "تعلّم بلس",
    tagline: "مبادرة تعليمية تسعى لتحسين جودة التعلّم في مختلف المراحل في الجزائر: دروس وتمارين ومتابعة لمستوى التلميذ.",
    icon: "/platforms/learnplus.webp",
    url: play("com.adatech.learnpluss"),
    rating: 3.9,
    kind: "platform",
  },
  {
    id: "quiz-am",
    name: "LearnQuiz AM",
    tagline: "تحدَّ أصدقاءك في أسئلة تعليمية ممتعة، واكسب المعرفة وكن الأفضل.",
    icon: "/platforms/quiz-am.webp",
    url: play("com.adatech.learnquiz"),
    kind: "quiz",
  },
  {
    id: "quiz-bem",
    name: "LearnQuiz Bem",
    tagline: "تحدٍّ تعليمي ممتع لأصحاب شهادة التعليم المتوسط (البيام).",
    icon: "/platforms/quiz-bem.webp",
    url: play("com.adatech.learnquizbem"),
    rating: 5.0,
    kind: "quiz",
  },
  {
    id: "quiz-as",
    name: "LearnQuiz AS",
    tagline: "اختبر فهمك وراجع دروس الثانوي بآلاف الأسئلة والتحديات الذكية.",
    icon: "/platforms/quiz-as.webp",
    url: play("com.adatech.learnquiz_as"),
    kind: "quiz",
  },
  {
    id: "quiz-bac",
    name: "LearnQuiz Bac",
    tagline: "تحدٍّ تعليمي ممتع لأصحاب البكالوريا.",
    icon: "/platforms/quiz-bac.webp",
    url: play("com.adatech.learnquizbac"),
    rating: 4.1,
    kind: "quiz",
  },
];
