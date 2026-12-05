import TabHub from "@/components/hubs/TabHub";
import A from "@/components/hubs/honor";
import B from "@/components/hubs/rewards";

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return <TabHub initial={tab} tabs={[
    { key: "honor", label: "لوحة الشرف", Component: A },
    { key: "rewards", label: "الجوائز", Component: B },
  ]} />;
}
