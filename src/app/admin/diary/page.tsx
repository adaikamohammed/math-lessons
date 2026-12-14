import { redirect } from "next/navigation";

export default function DiaryIndex() {
  redirect("/admin/diary/weekly");
}
