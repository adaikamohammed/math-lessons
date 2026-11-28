// دمج ثلاثي لحالة المنصة: يمنع ضياع تعديل جهاز بسبب حفظ جهاز آخر في نفس اللحظة.
// base  = النسخة التي قرأناها قبل التعديل
// mine  = نسختنا بعد التعديل
// theirs = آخر نسخة محفوظة في قاعدة البيانات (قد تحتوي تعديلات الآخرين)

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

type Item = { id: string };
const isItem = (x: unknown): x is Item =>
  typeof x === "object" && x !== null && typeof (x as { id?: unknown }).id === "string";
const isPlainObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);

// عدّادات تراكمية: إن زادها جهازان معاً نجمع الزيادتين بدل أن تمحو إحداهما الأخرى.
// النقاط والدرجات ليست عدّادات، لذلك عند تعديلها من جهازين يفوز تعديلنا.
function isCounterPath(path: string[]): boolean {
  return path[0] === "siteAnalytics" || path[path.length - 1] === "views" || path[path.length - 1] === "uniqueDevicesCount";
}

function mergeValue(base: unknown, mine: unknown, theirs: unknown, path: string[]): unknown {
  if (same(mine, base)) return theirs;
  if (same(theirs, base)) return mine;

  if (isPlainObject(mine) && isPlainObject(theirs)) {
    const b = isPlainObject(base) ? base : {};
    const out: Record<string, unknown> = {};
    for (const key of new Set([...Object.keys(b), ...Object.keys(mine), ...Object.keys(theirs)])) {
      const v = mergeValue(b[key], mine[key], theirs[key], [...path, key]);
      if (v !== undefined) out[key] = v;
    }
    return out;
  }
  if (Array.isArray(mine) && Array.isArray(theirs)) {
    return mergeArray(Array.isArray(base) ? base : [], mine, theirs, path);
  }
  if (typeof mine === "number" && typeof theirs === "number" && typeof base === "number" && isCounterPath(path)) {
    return theirs + (mine - base);
  }
  return mine; // تعارض حقيقي على نفس القيمة: تعديلنا هو الأصل
}

function mergeArray(base: unknown[], mine: unknown[], theirs: unknown[], path: string[]): unknown[] {
  const all = [...base, ...mine, ...theirs];

  if (!all.every(isItem)) {
    // مصفوفة بلا معرّفات: إن كان تعديلنا إضافة في النهاية فقط نُلحقها بنسخة الآخرين
    if (mine.length >= base.length && same(mine.slice(0, base.length), base)) {
      return [...theirs, ...mine.slice(base.length)];
    }
    return mine;
  }

  const baseMap = new Map((base as Item[]).map((x) => [x.id, x]));
  const mineMap = new Map((mine as Item[]).map((x) => [x.id, x]));
  const theirsMap = new Map((theirs as Item[]).map((x) => [x.id, x]));
  const result: unknown[] = [];

  for (const m of mine as Item[]) {
    const b = baseMap.get(m.id);
    const t = theirsMap.get(m.id);
    if (!b) {
      result.push(m); // أضفته أنا
    } else if (same(m, b)) {
      if (t) result.push(t); // لم أغيّره: آخر نسخة عند الآخرين (وإن حذفوه يُحذف)
    } else if (t && !same(t, b)) {
      result.push(mergeValue(b, m, t, [...path, m.id])); // عدّلناه معاً: دمج حقل بحقل
    } else {
      result.push(m); // غيّرته أنا فقط
    }
  }
  // عناصر أضافها الآخرون ولم تكن موجودة عندي
  for (const t of theirs as Item[]) {
    if (!mineMap.has(t.id) && !baseMap.has(t.id)) result.push(t);
  }
  return result;
}

export function mergeStates<T extends object>(base: T, mine: T, theirs: T): T {
  return mergeValue(base, mine, theirs, []) as T;
}
