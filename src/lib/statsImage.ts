// يرسم بطاقة تقرير الإحصائيات كصورة PNG (للواتساب/الأولياء). أرقام مجمّعة فقط، بلا معرّفات أجهزة.
import type { DaysReport } from "./dayStats";

export type ReportImageOptions = {
  days: DaysReport["days"]; // الأيام المعروضة (الأقدم أولاً)
  selected: DaysReport["selected"]; // تفصيل اليوم المختار
  labels: Record<string, string>;
  detailed: boolean; // false = تقرير مختصر للأولياء (بلا صفحات)
  teacherName?: string;
  siteName?: string;
};

const W = 1080;
const GREEN = "#059669";
const GREEN_LIGHT = "#6ee7b7";
const INK = "#0f172a";
const MUTED = "#64748b";

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function fit(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1);
  return `${t}…`;
}

const MONTHS = ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const fmtShort = (d: string) => `${Number(d.slice(8))}/${Number(d.slice(5, 7))}`;
const fmtLong = (d: string) => `${Number(d.slice(8))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;

export function reportImageHeight(o: ReportImageOptions): number {
  const pages = o.detailed ? Math.min(8, o.selected.pages.length) : 0;
  return 150 + 150 + 360 + (o.detailed ? 70 + pages * 44 + 20 : 0) + 90;
}

export async function renderReportPng(o: ReportImageOptions): Promise<Blob> {
  const H = reportImageHeight(o);
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  try { await document.fonts?.ready; } catch { /* ignore */ }
  const family = `${getComputedStyle(document.body).fontFamily || ""}, Tahoma, Arial, sans-serif`;
  const font = (px: number, weight = 700) => { ctx.font = `${weight} ${px}px ${family}`; };
  ctx.direction = "rtl";

  // الخلفية والترويسة
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, W, 150);
  g.addColorStop(0, "#047857");
  g.addColorStop(1, "#0f766e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 150);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  font(38, 900);
  ctx.fillText(o.siteName || "منصة الأستاذ محمد عدايكة للرياضيات", W - 48, 70);
  font(22, 600);
  ctx.fillStyle = "#d1fae5";
  const first = o.days[0]?.date;
  const last = o.days[o.days.length - 1]?.date;
  ctx.fillText(`تقرير نشاط الموقع • من ${first ? fmtLong(first) : "-"} إلى ${last ? fmtLong(last) : "-"} ${last?.slice(0, 4) ?? ""}`, W - 48, 112);

  // البطاقات
  const active = o.days.filter((d) => d.uniqueDevices > 0);
  const avg = active.length ? Math.round(active.reduce((a, d) => a + d.uniqueDevices, 0) / active.length) : 0;
  const best = o.days.reduce((b, d) => (d.uniqueDevices > b.uniqueDevices ? d : b), o.days[0] || { date: "", uniqueDevices: 0 });
  const tiles: [string, string][] = [
    ["متوسط الأجهزة يومياً", String(avg)],
    ["أنشط يوم", best && best.uniqueDevices ? `${fmtLong(best.date)} • ${best.uniqueDevices}` : "—"],
    ["إجمالي الزيارات", String(o.days.reduce((a, d) => a + d.sessions, 0))],
    ["صفحات شوهدت", String(o.days.reduce((a, d) => a + d.pageViews, 0))],
  ];
  const tw = (W - 48 * 2 - 18 * 3) / 4;
  tiles.forEach(([label, value], i) => {
    const x = W - 48 - (i + 1) * tw - i * 18;
    ctx.fillStyle = "#ffffff";
    rr(ctx, x, 175, tw, 110, 18);
    ctx.fill();
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = MUTED;
    font(18, 700);
    ctx.fillText(label, x + tw / 2, 212);
    ctx.fillStyle = GREEN;
    font(value.length > 8 ? 24 : 38, 900);
    ctx.fillText(value, x + tw / 2, 258);
  });

  // الأعمدة اليومية
  const cy = 310;
  ctx.textAlign = "right";
  ctx.fillStyle = INK;
  font(24, 900);
  ctx.fillText("الأجهزة الفريدة في كل يوم", W - 48, cy + 24);
  // مفتاح الألوان
  ctx.fillStyle = GREEN; ctx.fillRect(W - 405, cy + 10, 14, 14);
  ctx.fillStyle = GREEN_LIGHT; ctx.fillRect(W - 485, cy + 10, 14, 14);
  ctx.fillStyle = MUTED; font(16, 700);
  ctx.textAlign = "right";
  ctx.fillText("جدد", W - 410, cy + 23);
  ctx.fillText("عائدون", W - 490, cy + 23);

  const chartX = 48, chartW = W - 96, baseY = cy + 290, topY = cy + 60;
  const max = Math.max(1, ...o.days.map((d) => d.uniqueDevices));
  const n = Math.max(1, o.days.length);
  const slot = chartW / n;
  const bw = Math.min(40, slot * 0.7);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(chartX, baseY); ctx.lineTo(chartX + chartW, baseY); ctx.stroke();
  o.days.forEach((d, i) => {
    const x = chartX + i * slot + (slot - bw) / 2; // الأقدم يساراً كما في اللوحة
    const hTot = ((baseY - topY) * d.uniqueDevices) / max;
    const hNew = d.uniqueDevices ? (hTot * d.newDevices) / d.uniqueDevices : 0;
    if (d.uniqueDevices) {
      ctx.fillStyle = GREEN_LIGHT;
      rr(ctx, x, baseY - hTot, bw, hTot, 6);
      ctx.fill();
      ctx.fillStyle = GREEN;
      ctx.fillRect(x, baseY - hNew, bw, hNew);
      ctx.textAlign = "center";
      ctx.fillStyle = INK;
      font(slot > 30 ? 16 : 12, 800);
      ctx.fillText(String(d.uniqueDevices), x + bw / 2, baseY - hTot - 6);
    }
    const step = Math.ceil(n / 14);
    if (i % step === 0) {
      ctx.textAlign = "center";
      ctx.fillStyle = MUTED;
      font(13, 700);
      ctx.fillText(fmtShort(d.date), x + bw / 2, baseY + 22);
    }
  });

  // أين ذهبوا (مفصّل فقط)
  let y = baseY + 60;
  if (o.detailed) {
    ctx.textAlign = "right";
    ctx.fillStyle = INK;
    font(24, 900);
    ctx.fillText(`أين ذهبوا يوم ${fmtLong(o.selected.date)}؟`, W - 48, y + 10);
    y += 34;
    const pages = o.selected.pages.slice(0, 8);
    const pmax = Math.max(1, ...pages.map((p) => p.devices));
    pages.forEach((p, i) => {
      const ry = y + i * 44;
      ctx.textAlign = "right";
      ctx.fillStyle = INK;
      font(18, 700);
      ctx.fillText(fit(ctx, o.labels[p.path] || p.path, 380), W - 48, ry + 22);
      const bx = 48 + 90, bwMax = W - 48 - 400 - bx;
      ctx.fillStyle = "#e2e8f0";
      rr(ctx, bx, ry + 8, bwMax, 16, 8); ctx.fill();
      ctx.fillStyle = "#6366f1";
      rr(ctx, bx + bwMax - (bwMax * p.devices) / pmax, ry + 8, Math.max(8, (bwMax * p.devices) / pmax), 16, 8); ctx.fill();
      ctx.textAlign = "left";
      ctx.fillStyle = MUTED;
      font(16, 700);
      ctx.fillText(`${p.devices} جهاز`, 48, ry + 22);
    });
    y += pages.length * 44;
  }

  // التذييل
  ctx.textAlign = "center";
  ctx.fillStyle = MUTED;
  font(15, 600);
  ctx.fillText("أرقام حقيقية مجمّعة بتوقيت الجزائر • لا تتضمن أي بيانات شخصية عن التلاميذ", W / 2, H - 34);

  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("تعذّر إنشاء الصورة"))), "image/png"),
  );
}
