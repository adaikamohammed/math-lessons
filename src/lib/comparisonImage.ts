// يرسم صورة PNG لمقارنة الفرض بالاختبار لكل فوج، للأولياء: أرقام مجمّعة فقط، بلا أي اسم.
import { BANDS, maskCount, pct, THRESHOLDS, type ClassComparison, type SeriesStats } from "./gradeComparison";

export type ComparisonImageOptions = {
  blocks: ClassComparison[]; // الأفواج المختارة (ومعها «كل الأفواج» إن طُلب)
  testLabel: string; // «الفرض» أو «الفرض 2»
  trimester: number;
  mask: boolean; // إخفاء الأعداد 1 و2
  teacherName?: string;
  schoolName?: string;
};

const W = 1080;
const HEADER = 190;
const LEGEND = 70;
const BLOCK = 560;
const FOOTER = 80;
const INK = "#0f172a";
const MUTED = "#64748b";
const TEST_COLOR = "#6366f1";
const EXAM_COLOR = "#059669";

export const comparisonImageHeight = (o: ComparisonImageOptions) => HEADER + LEGEND + o.blocks.length * BLOCK + FOOTER;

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

export async function renderComparisonPng(o: ComparisonImageOptions): Promise<Blob> {
  const H = comparisonImageHeight(o);
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  try {
    await document.fonts?.ready;
  } catch {
    /* ignore */
  }
  const family = `${getComputedStyle(document.body).fontFamily || ""}, Tahoma, Arial, sans-serif`;
  const font = (px: number, weight = 700) => {
    ctx.font = `${weight} ${px}px ${family}`;
  };
  ctx.direction = "rtl";

  // الخلفية والترويسة
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, "#065a48");
  g.addColorStop(1, "#0d9488");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HEADER);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  font(40, 900);
  ctx.fillText(`مقارنة نتائج ${o.testLabel} والاختبار`, W / 2, 72);
  font(24, 700);
  ctx.fillStyle = "#d1fae5";
  ctx.fillText(`الفصل ${o.trimester} • مادة الرياضيات • إحصائيات مجمّعة بلا أسماء`, W / 2, 118);
  if (o.teacherName || o.schoolName) {
    font(20, 600);
    ctx.fillText([o.schoolName, o.teacherName].filter(Boolean).join(" — "), W / 2, 156);
  }

  // مفتاح الألوان
  let lx = W - 40;
  const ly = HEADER + 40;
  font(15, 700);
  ctx.textAlign = "right";
  for (const b of BANDS) {
    ctx.fillStyle = b.color;
    rr(ctx, lx - 18, ly - 14, 18, 18, 4);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillText(b.label, lx - 26, ly);
    lx -= 26 + ctx.measureText(b.label).width + 22;
  }

  o.blocks.forEach((blk, i) => drawBlock(blk, HEADER + LEGEND + i * BLOCK));

  // التذييل
  ctx.textAlign = "center";
  ctx.fillStyle = MUTED;
  font(17, 600);
  ctx.fillText(
    o.mask ? "الأعداد الصغيرة (1 أو 2) تظهر «أقل من 3» حمايةً لخصوصية التلاميذ • لا تتضمن هذه الصورة أي اسم" : "لا تتضمن هذه الصورة أي اسم تلميذ",
    W / 2,
    H - 36
  );

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("تعذر توليد الصورة"))), "image/png"));

  function drawBlock(blk: ClassComparison, top: number) {
    const x0 = 30;
    const w = W - 60;
    ctx.save();
    ctx.shadowColor = "rgba(15,23,42,0.06)";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#fff";
    rr(ctx, x0, top, w, BLOCK - 24, 22);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1.5;
    rr(ctx, x0, top, w, BLOCK - 24, 22);
    ctx.stroke();

    // عنوان الفوج
    ctx.textAlign = "right";
    ctx.fillStyle = INK;
    font(28, 900);
    const title = blk.className === "كل الأفواج" ? "كل الأفواج" : `فوج ${blk.className}`;
    ctx.fillText(title, W - 60, top + 48);
    font(19, 600);
    ctx.fillStyle = MUTED;
    ctx.fillText(`${blk.total} تلميذ`, W - 70 - ctx.measureText(title).width - 60, top + 48);

    // جدول العتبات
    const cols = ["", ...THRESHOLDS.map((t) => `≥ ${t}`), "< 10", "المعدل", "النجاح"];
    const colW = (w - 40) / cols.length;
    const tx = (c: number) => W - 50 - colW * c - colW / 2;
    let ty = top + 96;
    ctx.fillStyle = "#f1f5f9";
    rr(ctx, x0 + 20, ty - 28, w - 40, 40, 10);
    ctx.fill();
    ctx.textAlign = "center";
    font(18, 800);
    ctx.fillStyle = INK;
    cols.forEach((c, ci) => ctx.fillText(c, tx(ci), ty));
    const line = (label: string, s: SeriesStats, color: string) => {
      ty += 50;
      ctx.fillStyle = color;
      font(20, 900);
      ctx.fillText(label, tx(0), ty);
      const counts = [...THRESHOLDS.map((t) => s.atLeast[t]), s.below10];
      font(20, 800);
      ctx.fillStyle = INK;
      counts.forEach((c, ci) => {
        const masked = maskCount(c, o.mask);
        ctx.fillText(masked === String(c) ? `${c} (${pct(c, s.recorded)}%)` : masked, tx(ci + 1), ty);
      });
      ctx.fillText(s.mean === null ? "—" : String(s.mean).replace(".", ","), tx(cols.length - 2), ty);
      ctx.fillText(s.passRate === null ? "—" : `${s.passRate}%`, tx(cols.length - 1), ty);
    };
    line(o.testLabel, blk.test, TEST_COLOR);
    line("الاختبار", blk.exam, EXAM_COLOR);

    // الدائرتان
    const cy = top + 340;
    donut(W - 150, cy, blk.test, o.testLabel, TEST_COLOR);
    donut(W - 380, cy, blk.exam, "الاختبار", EXAM_COLOR);

    // المنحنى
    curve(x0 + 40, top + 262, 470, 205, blk);
  }

  function donut(cx: number, cy: number, s: SeriesStats, label: string, color: string) {
    const r = 92;
    const total = s.recorded;
    let a = -Math.PI / 2;
    ctx.lineWidth = 34;
    if (!total) {
      ctx.strokeStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    s.bands.forEach((c, i) => {
      if (!c || !total) return;
      const da = (c / total) * Math.PI * 2;
      ctx.strokeStyle = BANDS[i].color;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a, a + da);
      ctx.stroke();
      a += da;
    });
    ctx.textAlign = "center";
    ctx.fillStyle = color;
    font(20, 900);
    ctx.fillText(label, cx, cy - 4);
    ctx.fillStyle = INK;
    font(18, 700);
    ctx.fillText(s.passRate === null ? "—" : `نجاح ${s.passRate}%`, cx, cy + 24);
  }

  function curve(x: number, y: number, w: number, h: number, blk: ClassComparison) {
    const maxY = Math.max(10, ...blk.test.curve, ...blk.exam.curve);
    const px = (i: number) => x + w - (i + 0.5) * (w / 10); // RTL: 0 على اليمين
    const py = (v: number) => y + h - (v / maxY) * h;
    // المحور وخط 10
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = "#f43f5e";
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y - 10);
    ctx.lineTo(x + w / 2, y + h);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = "center";
    ctx.fillStyle = MUTED;
    font(15, 700);
    for (let i = 0; i <= 10; i += 1) ctx.fillText(String(i * 2), x + w - i * (w / 10), y + h + 22);
    ctx.fillStyle = "#f43f5e";
    ctx.fillText("10", x + w / 2, y - 14);
    const draw = (vals: number[], color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      vals.forEach((v, i) => (i ? ctx.lineTo(px(i), py(v)) : ctx.moveTo(px(i), py(v))));
      ctx.stroke();
      ctx.fillStyle = color;
      vals.forEach((v, i) => {
        ctx.beginPath();
        ctx.arc(px(i), py(v), 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
    };
    draw(blk.test.curve, TEST_COLOR);
    draw(blk.exam.curve, EXAM_COLOR);
    ctx.textAlign = "right";
    font(16, 800);
    ctx.fillStyle = TEST_COLOR;
    ctx.fillText(`— ${o.testLabel}`, x + w, y - 36);
    ctx.fillStyle = EXAM_COLOR;
    ctx.fillText("— الاختبار", x + w - 110, y - 36);
    ctx.fillStyle = MUTED;
    ctx.textAlign = "left";
    font(14, 600);
    ctx.fillText("نسبة التلاميذ % حسب العلامة", x, y - 36);
  }
}
