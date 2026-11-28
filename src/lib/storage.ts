import { put, del, list, get } from "@vercel/blob";
import fs from "fs/promises";
import path from "path";
import { Lesson, LessonsData } from "./types";
import seedLessonsData from "../../data/lessons.json";

const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_DATA_FILE = path.join(LOCAL_DATA_DIR, "lessons.json");
const LOCAL_UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");

export function getBlobToken(): string | undefined {
  return process.env.BLOB_READ_WRITE_TOKEN;
}

export function isVercelBlobConfigured(): boolean {
  return Boolean(getBlobToken());
}

// Ensure local folders exist
async function ensureLocalDirs() {
  await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
  await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
}

// Mutex lock to serialize writes and prevent concurrent race conditions
let writeQueue: Promise<any> = Promise.resolve();

// كاش ذاكرة فوري لمنع قراءة بيانات قديمة من كاش CDN بعد الحفظ المباشر
let memoryCache: { data: LessonsData; timestamp: number } | null = null;

// استخراج الطابع الزمني الرقمي من مسار النسخة db/v-123456.json
function getVersionTs(pathname: string, uploadedAt?: string | Date): number {
  const match = pathname.match(/v-(\d+)\.json/);
  if (match) return Number(match[1]);
  return uploadedAt ? new Date(uploadedAt).getTime() : 0;
}

function normalizeClass(raw?: string): string {
  if (!raw) return "1م1";
  const s = raw.replace(/\s+/g, "").trim();
  if (s === "1م1" || s === "1-1" || s === "11") return "1م1";
  if (s === "1م2" || s === "2م1" || s === "1-2" || s === "12" || s === "م12") return "1م2";
  if (s === "1م3" || s === "3م1" || s === "1-3" || s === "13" || s === "م13") return "1م3";
  if (s === "2م3" || s === "3م2" || s === "2-3" || s === "23" || s === "م23") return "2م3";
  if (s.startsWith("1م") || s.endsWith("م1")) {
    if (s.includes("1")) return "1م1";
    if (s.includes("2")) return "1م2";
    if (s.includes("3")) return "1م3";
  }
  if (s.startsWith("2م") || s.endsWith("م2")) {
    return "2م3";
  }
  return s;
}

// مزامنة آمنة: قائمة التلاميذ الرسمية (studentRoster) هي المرجع الوحيد
export function synchronizeStudents(data: LessonsData): LessonsData {
  if (!data.studentRoster) data.studentRoster = [];
  if (!data.evaluations) data.evaluations = [];
  if (!data.gradebookRecords) data.gradebookRecords = [];

  // توحيد أسماء الأفواج إلى الأفواج الأربعة الرسمية
  data.studentRoster = data.studentRoster.map((r) => ({
    ...r,
    className: normalizeClass(r.className),
  }));

  const rosterKeys = new Set(
    data.studentRoster.map(
      (r) => `${(r.studentName || "").trim().toLowerCase()}_${normalizeClass(r.className)}`
    )
  );

  // إذا كانت قائمة التلاميذ تحتوي على تلاميذ: أي تلميذ حُذف منها يُحذف تلقائياً من التقييمات وسجلات النقاط
  if (data.studentRoster.length > 0) {
    data.evaluations = data.evaluations.filter((e) => {
      const key = `${(e.studentName || "").trim().toLowerCase()}_${normalizeClass(e.className)}`;
      return rosterKeys.has(key);
    });
  }

  // مزامنة التلاميذ في studentRoster إلى evaluations إن لم يكونوا مسجلين
  for (const r of data.studentRoster) {
    const rName = (r.studentName || "").trim();
    if (!rName) continue;
    const rCls = normalizeClass(r.className);
    const exists = data.evaluations.some(
      (e) =>
        (e.studentName || "").trim().toLowerCase() === rName.toLowerCase() &&
        normalizeClass(e.className) === rCls
    );
    if (!exists) {
      data.evaluations.push({
        id: `eval_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        studentName: rName,
        className: rCls,
        groupName: (r.groupName as any) || "فوج 1",
        notebookScore: 5,
        notebookComplete: true,
        homeworkScore: 5,
        homeworkDone: true,
        toolsScore: 5,
        hasTools: true,
        activityScore: 5,
        totalScore: 20,
        rating: "excellent",
        ratingColor: "emerald",
        updatedAt: new Date().toISOString(),
      });
    }
  }

  return data;
}

const FIXED_BLOB_DB_URL = "https://zcvevxcbfufx3f96.public.blob.vercel-storage.com/lessons-db.json";

// ----------------- قراءة بيانات الدروس -----------------
export async function getLessonsData(): Promise<LessonsData> {
  // كاش ذاكرة فوري لتفادي تأخير كاش الـ CDN بعد الحفظ المباشر
  if (memoryCache && Date.now() - memoryCache.timestamp < 30000) {
    return JSON.parse(JSON.stringify(memoryCache.data));
  }

  const token = getBlobToken();

  if (token) {
    try {
      // قراءة مباشرة وفورية للملف الثابت lessons-db.json دون استهلاك أي Advanced Requests (list)
      const res = await fetch(`${FIXED_BLOB_DB_URL}?_t=${Date.now()}`, {
        cache: "no-store",
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
          Pragma: "no-cache",
        },
      });

      if (res.ok) {
        const json = await res.json();
        const rawResult: LessonsData = {
          lessons: Array.isArray(json.lessons) ? json.lessons : [],
          summons: Array.isArray(json.summons) ? json.summons : [],
          honors: Array.isArray(json.honors) ? json.honors : [],
          penalties: Array.isArray(json.penalties) ? json.penalties : [],
          evaluations: Array.isArray(json.evaluations) ? json.evaluations : [],
          inspectionSessions: Array.isArray(json.inspectionSessions) ? json.inspectionSessions : [],
          studentRoster: Array.isArray(json.studentRoster) ? json.studentRoster : [],
          gradebookRecords: Array.isArray(json.gradebookRecords) ? json.gradebookRecords : [],
          parentGradebookLookup: Array.isArray(json.parentGradebookLookup) ? json.parentGradebookLookup : [],
          announcements: Array.isArray(json.announcements) ? json.announcements : [],
          anonymousMessages: Array.isArray(json.anonymousMessages) ? json.anonymousMessages : [],
          siteAnalytics: json.siteAnalytics || { totalVisits: 0 },
          rewardSubmissions: Array.isArray(json.rewardSubmissions) ? json.rewardSubmissions : [],
        };
        const result = synchronizeStudents(rawResult);
        memoryCache = { data: JSON.parse(JSON.stringify(result)), timestamp: Date.now() };
        // حفظ نسخة محلية احتياطية
        ensureLocalDirs()
          .then(() => fs.writeFile(LOCAL_DATA_FILE, JSON.stringify(result, null, 2), "utf-8"))
          .catch(() => {});
        return result;
      }
    } catch (fetchErr) {
      console.warn("Direct blob fetch failed, falling back to local file:", fetchErr);
    }
  }

  // Local fallback: الملف مستورد كوحدة (import) حتى يُضمَّن في بناء Vercel
  let json: any;
  try {
    json = seedLessonsData as any;
  } catch {
    json = null;
  }
  try {
    if (!json) {
      await ensureLocalDirs();
      const data = await fs.readFile(LOCAL_DATA_FILE, "utf-8");
      json = JSON.parse(data);
    }
    return {
      lessons: Array.isArray(json.lessons) ? json.lessons : [],
      summons: Array.isArray(json.summons) ? json.summons : [],
      honors: Array.isArray(json.honors) ? json.honors : [],
      penalties: Array.isArray(json.penalties) ? json.penalties : [],
      evaluations: Array.isArray(json.evaluations) ? json.evaluations : [],
      inspectionSessions: Array.isArray(json.inspectionSessions) ? json.inspectionSessions : [],
      studentRoster: Array.isArray(json.studentRoster) ? json.studentRoster : [],
      gradebookRecords: Array.isArray(json.gradebookRecords) ? json.gradebookRecords : [],
      parentGradebookLookup: Array.isArray(json.parentGradebookLookup) ? json.parentGradebookLookup : [],
      announcements: Array.isArray(json.announcements) ? json.announcements : [],
      anonymousMessages: Array.isArray(json.anonymousMessages) ? json.anonymousMessages : [],
      siteAnalytics: json.siteAnalytics || { totalVisits: 0 },
      rewardSubmissions: Array.isArray(json.rewardSubmissions) ? json.rewardSubmissions : [],
    };
  } catch {
    return {
      lessons: [],
      summons: [],
      honors: [],
      penalties: [],
      evaluations: [],
      inspectionSessions: [],
      studentRoster: [],
      gradebookRecords: [],
      parentGradebookLookup: [],
      announcements: [],
      anonymousMessages: [],
      siteAnalytics: { totalVisits: 0 },
      rewardSubmissions: [],
    };
  }
}

// ----------------- حفظ بيانات الدروس -----------------
async function executeSave(data: LessonsData): Promise<void> {
  synchronizeStudents(data);
  memoryCache = { data: JSON.parse(JSON.stringify(data)), timestamp: Date.now() };
  // دمج وقائي صارم لمنع فقدان الدروس أو التلاميذ عند حدوث أي خطأ في الكاش
  try {
    const existing = await getLessonsData();
    if ((!data.lessons || data.lessons.length === 0) && existing.lessons && existing.lessons.length > 0) {
      data.lessons = existing.lessons;
    }
    if ((!data.studentRoster || data.studentRoster.length === 0) && existing.studentRoster && existing.studentRoster.length > 0) {
      data.studentRoster = existing.studentRoster;
    }
    if ((!data.evaluations || data.evaluations.length === 0) && existing.evaluations && existing.evaluations.length > 0) {
      data.evaluations = existing.evaluations;
    }
    if ((!data.inspectionSessions || data.inspectionSessions.length === 0) && existing.inspectionSessions && existing.inspectionSessions.length > 0) {
      data.inspectionSessions = existing.inspectionSessions;
    }
    if ((!data.gradebookRecords || data.gradebookRecords.length === 0) && existing.gradebookRecords && existing.gradebookRecords.length > 0) {
      data.gradebookRecords = existing.gradebookRecords;
    }
    if ((!data.parentGradebookLookup || data.parentGradebookLookup.length === 0) && existing.parentGradebookLookup && existing.parentGradebookLookup.length > 0) {
      data.parentGradebookLookup = existing.parentGradebookLookup;
    }
    if (data.announcements === undefined && existing.announcements) {
      data.announcements = existing.announcements;
    }
    if (data.anonymousMessages === undefined && existing.anonymousMessages) {
      data.anonymousMessages = existing.anonymousMessages;
    }
    if (data.siteAnalytics === undefined && existing.siteAnalytics) {
      data.siteAnalytics = existing.siteAnalytics;
    }
    if (data.rewardSubmissions === undefined && existing.rewardSubmissions) {
      data.rewardSubmissions = existing.rewardSubmissions;
    }
  } catch (mergeErr) {
    console.warn("Could not merge existing data before save:", mergeErr);
  }

  synchronizeStudents(data);
  const token = getBlobToken();

  if (token) {
    const payload = JSON.stringify(data, null, 2);

    // تحديث مباشر للملف lessons-db.json دون استهلاك طلبات list أو del متقدمة
    try {
      await put("lessons-db.json", payload, {
        access: "public",
        addRandomSuffix: false,
        allowOverwrite: true,
        token,
      });
    } catch (saveErr) {
      console.error("Vercel Blob put error on lessons-db.json:", saveErr);
    }

    // حفظ نسخة محلية أيضاً للأمان
    ensureLocalDirs()
      .then(() => fs.writeFile(LOCAL_DATA_FILE, payload, "utf-8"))
      .catch(() => {});

    return;
  }

  // Local fallback
  await ensureLocalDirs();
  await fs.writeFile(LOCAL_DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
}

export function saveLessonsData(data: LessonsData): Promise<void> {
  synchronizeStudents(data);
  memoryCache = { data: JSON.parse(JSON.stringify(data)), timestamp: Date.now() };
  const next = writeQueue.then(() => executeSave(data));
  writeQueue = next.catch(() => {});
  return next;
}

// ----------------- رفع صورة -----------------
export async function uploadImageFile(
  file: File | Blob,
  fileName: string,
  lessonId: string,
  level: number
): Promise<{ url: string; downloadUrl: string }> {
  const safeName = fileName.replace(/[^a-zA-Z0-9.-]/g, "_");
  const uniqueName = `${Date.now()}-${safeName}`;
  const token = getBlobToken();

  if (token) {
    const blobPath = `lessons/${level}/${lessonId}/${uniqueName}`;
    const blob = await put(blobPath, file, {
      access: "public",
      token,
    });
    return {
      url: blob.url,
      downloadUrl: blob.downloadUrl || blob.url,
    };
  }

  // Local fallback
  await ensureLocalDirs();
  const lessonUploadDir = path.join(LOCAL_UPLOADS_DIR, String(level), lessonId);
  await fs.mkdir(lessonUploadDir, { recursive: true });

  const filePath = path.join(lessonUploadDir, uniqueName);
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(filePath, buffer);

  const localUrl = `/uploads/${level}/${lessonId}/${uniqueName}`;
  return {
    url: localUrl,
    downloadUrl: localUrl,
  };
}

// ----------------- رفع صورة إثبات كشف النقاط لتحدي الهدايا -----------------
export async function uploadRewardProofFile(
  file: File | Blob,
  fileName: string
): Promise<{ url: string }> {
  const safeName = (fileName || "proof.jpg").replace(/[^a-zA-Z0-9.-]/g, "_");
  const uniqueName = `proof-${Date.now()}-${safeName}`;
  const token = getBlobToken();

  if (token) {
    const blobPath = `rewards/proofs/${uniqueName}`;
    const blob = await put(blobPath, file, {
      access: "public",
      token,
    });
    return { url: blob.url };
  }

  // Local fallback
  await ensureLocalDirs();
  const proofsDir = path.join(LOCAL_UPLOADS_DIR, "rewards");
  await fs.mkdir(proofsDir, { recursive: true });
  const filePath = path.join(proofsDir, uniqueName);
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(filePath, buffer);
  return { url: `/uploads/rewards/${uniqueName}` };
}

// ----------------- حذف صورة -----------------
export async function deleteImageFile(url: string): Promise<void> {
  const token = getBlobToken();

  if (token && url.startsWith("http")) {
    try {
      await del(url, { token });
    } catch (e) {
      console.error("Error deleting blob:", e);
    }
    return;
  }

  // Local fallback
  if (url.startsWith("/uploads/")) {
    try {
      const relPath = url.replace("/uploads/", "");
      const fullPath = path.join(LOCAL_UPLOADS_DIR, relPath);
      await fs.unlink(fullPath);
    } catch (e) {
      console.error("Error deleting local file:", e);
    }
  }
}
