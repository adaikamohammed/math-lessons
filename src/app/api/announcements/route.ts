import { NextRequest, NextResponse } from "next/server";
import { getLessonsData, saveLessonsData } from "@/lib/storage";
import { verifyAdminSession } from "@/lib/auth";
import { Announcement } from "@/lib/types";
import { applyEventFields, isCategory, isPublicVisible, sortAnnouncements } from "@/lib/announcements";

const todayInAlgeria = () => new Date(Date.now() + 3600000).toISOString().slice(0, 10);

export const dynamic = "force-dynamic";
export const revalidate = 0;

// جلب قائمة الإعلانات (متاح للجميع)
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  // الإعلانات المخفية والمنتهية للأستاذ فقط
  const all = searchParams.get("all") === "true" && (await verifyAdminSession());

  const data = await getLessonsData();
  const today = todayInAlgeria();
  let list = data.announcements || [];
  if (!all) list = list.filter((a) => isPublicVisible(a, today));
  list = sortAnnouncements(list, today);

  return NextResponse.json(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    { announcements: list.map(({ viewedDevices, ...a }) => a) },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    }
  );
}

// إضافة إعلان جديد (للأستاذ فقط)
export async function POST(req: NextRequest) {
  const isAuth = await verifyAdminSession();
  if (!isAuth) {
    return NextResponse.json({ error: "غير مصرح لك - يرجى تسجيل الدخول" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { title, content, category = "general", date, pinned = false } = body;
    if (!isCategory(category)) {
      return NextResponse.json({ error: "نوع إعلان غير معروف" }, { status: 400 });
    }

    if (!title?.trim() || !content?.trim()) {
      return NextResponse.json({ error: "عنوان الإعلان وتفاصيله مطلوبان" }, { status: 400 });
    }

    const data = await getLessonsData();
    data.announcements = data.announcements || [];

    const now = new Date();
    const newAnnouncement: Announcement = applyEventFields({
      id: `ann_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title: String(title).trim(),
      content: String(content).trim(),
      category,
      date: date ? String(date).trim() : now.toLocaleDateString("ar-DZ", { weekday: "long", year: "numeric", month: "long", day: "numeric" }),
      pinned: Boolean(pinned),
      active: true,
      createdAt: now.toISOString(),
      views: 0,
      uniqueDevicesCount: 0,
      viewedDevices: [],
    } as Announcement, body);

    data.announcements.unshift(newAnnouncement);
    await saveLessonsData(data);

    return NextResponse.json({ success: true, announcement: newAnnouncement });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "حدث خطأ أثناء حفظ الإعلان" }, { status: 500 });
  }
}

// تعديل إعلان (للأستاذ فقط)
export async function PUT(req: NextRequest) {
  const isAuth = await verifyAdminSession();
  if (!isAuth) {
    return NextResponse.json({ error: "غير مصرح لك - يرجى تسجيل الدخول" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { id, title, content, category, date, pinned, active } = body;

    if (!id) {
      return NextResponse.json({ error: "معرّف الإعلان مطلوب" }, { status: 400 });
    }

    const data = await getLessonsData();
    data.announcements = data.announcements || [];

    const index = data.announcements.findIndex((a) => a.id === id);
    if (index === -1) {
      return NextResponse.json({ error: "الإعلان غير موجود" }, { status: 404 });
    }

    const existing = data.announcements[index];
    if (category !== undefined && !isCategory(category)) {
      return NextResponse.json({ error: "نوع إعلان غير معروف" }, { status: 400 });
    }
    data.announcements[index] = applyEventFields({
      ...existing,
      title: title !== undefined ? String(title).trim() : existing.title,
      content: content !== undefined ? String(content).trim() : existing.content,
      category: category !== undefined ? category : existing.category,
      date: date !== undefined ? String(date).trim() : existing.date,
      pinned: pinned !== undefined ? Boolean(pinned) : existing.pinned,
      active: active !== undefined ? Boolean(active) : existing.active,
    }, body);

    await saveLessonsData(data);

    return NextResponse.json({ success: true, announcement: data.announcements[index] });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "حدث خطأ أثناء تعديل الإعلان" }, { status: 500 });
  }
}

// حذف إعلان (للأستاذ فقط)
export async function DELETE(req: NextRequest) {
  const isAuth = await verifyAdminSession();
  if (!isAuth) {
    return NextResponse.json({ error: "غير مصرح لك - يرجى تسجيل الدخول" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "معرّف الإعلان مطلوب" }, { status: 400 });
    }

    const data = await getLessonsData();
    data.announcements = (data.announcements || []).filter((a) => a.id !== id);

    await saveLessonsData(data);

    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "حدث خطأ أثناء حذف الإعلان" }, { status: 500 });
  }
}
