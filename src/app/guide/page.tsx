import TabHub from "@/components/hubs/TabHub";
import A from "@/components/hubs/assessment";
import B from "@/components/hubs/announcement";
import C from "@/components/hubs/announcements";

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return <TabHub title="دليل الولي" subtitle="الميثاق والتوجيهات والإعلانات" icon="📘" initial={tab} tabs={[
    { key: "assessment", label: "ميثاق التقويم", Component: A },
    { key: "announcement", label: "توجيهات الكراريس", Component: B },
    { key: "announcements", label: "سجل الإعلانات", Component: C },
  ]} />;
}
