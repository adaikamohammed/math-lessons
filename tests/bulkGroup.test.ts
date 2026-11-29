import { describe, it, expect } from "vitest";
import { groupBulkFiles, parseLessonFolderName } from "../src/lib/bulkGroup";

describe("bulkGroup", () => {
  it("يفهم رقم وعنوان المجلد", () => {
    expect(parseLessonFolderName("03 - الأعداد الطبيعية")).toEqual({ number: 3, title: "الأعداد الطبيعية" });
    expect(parseLessonFolderName("الجمع")).toEqual({ number: null, title: "الجمع" });
    expect(parseLessonFolderName("12_الكسور")).toEqual({ number: 12, title: "الكسور" });
  });
  it("يجمع مجلدات الدروس ويرتب الصور طبيعياً", () => {
    const f = (path: string) => ({ path, name: path.split("/").pop()! });
    const g = groupBulkFiles([
      f("كراس/2 - ب/img10.jpg"),
      f("كراس/2 - ب/img2.jpg"),
      f("كراس/1 - أ/a.png"),
      f("كراس/1 - أ/notes.txt"),
    ]);
    expect(g.map((x) => x.number)).toEqual([1, 2]);
    expect(g[1].files.map((x) => x.name)).toEqual(["img2.jpg", "img10.jpg"]);
    expect(g[0].files).toHaveLength(1);
  });
  it("ملفات مفردة تصير مجموعة واحدة", () => {
    const g = groupBulkFiles([{ path: "a.jpg", name: "a.jpg" }, { path: "b.jpg", name: "b.jpg" }]);
    expect(g).toHaveLength(1);
    expect(g[0].key).toBe("");
  });
});
