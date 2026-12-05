import { Star } from "lucide-react";
import type { Lesson } from "@/lib/types";

// شارة التقييم خارج الدرس: لا تظهر إن لم يقيّم أحد
export function RatingBadge({ lesson }: { lesson: Pick<Lesson, "ratingAvg" | "ratingCount"> }) {
  if (!lesson.ratingCount) return null;
  return (
    <span
      className="flex items-center gap-1 text-[10px] text-amber-700 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-md font-black shadow-2xs"
      title={`${lesson.ratingCount} تقييم`}
    >
      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
      <span>{(lesson.ratingAvg || 0).toLocaleString("ar-DZ")}</span>
      <span className="text-amber-600/70">({lesson.ratingCount})</span>
    </span>
  );
}
