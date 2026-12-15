"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SEEN_REPLIES_KEY, readJson, storedCodes, unseenReplies, type ReplyStatus, type SeenReplies } from "@/lib/messageTracking";

/** تنبيه في الصفحة الرئيسية: «ردّ الأستاذ على رسالتك» لمن أرسل من هذا الجهاز */
export default function ReplyNotifier() {
  const [fresh, setFresh] = useState<ReplyStatus[]>([]);
  useEffect(() => {
    const codes = storedCodes();
    if (!codes.length) return;
    fetch(`/api/messages?codes=${encodeURIComponent(codes.join(","))}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.statuses && setFresh(unseenReplies(d.statuses, readJson<SeenReplies>(SEEN_REPLIES_KEY, {}))))
      .catch(() => {});
  }, []);
  if (!fresh.length) return null;
  const first = fresh[0];
  return (
    <Link
      href={`/contact?tab=messages&code=${encodeURIComponent(first.code)}`}
      className="flex items-center justify-between gap-2 rounded-2xl border-2 border-rose-300 bg-rose-50 px-4 py-3 text-sm font-black text-rose-900 shadow-sm hover:bg-rose-100"
    >
      <span>📨 ردّ الأستاذ على {fresh.length > 1 ? `${fresh.length} من رسائلك` : "رسالتك"} ({first.code})</span>
      <span className="text-xs">اقرأ الرد ←</span>
    </Link>
  );
}
