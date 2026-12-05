import TabHub from "@/components/hubs/TabHub";
import A from "@/components/hubs/parents";
import B from "@/components/hubs/messages";

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return <TabHub title="التواصل" subtitle="استقبال الأولياء وصندوق الصراحة" icon="💬" initial={tab} tabs={[
    { key: "parents", label: "استقبال الأولياء", Component: A },
    { key: "messages", label: "صندوق الصراحة", Component: B },
  ]} />;
}
