import { docStore, settingsStore } from "@/lib/store";
import { PageTitle } from "@/components/ui";
import DocsPage from "@/components/billing/DocsPage";

export default async function Page() {
  const [docs, settings] = await Promise.all([docStore.list(), settingsStore.get()]);
  return (
    <div>
      <PageTitle title="請求書" subtitle="請求書の作成・入金管理・領収書の発行" />
      <DocsPage
        type="invoice"
        docs={docs.filter((d) => d.type === "invoice")}
        rounding={settings.docs.rounding}
        defaultRate={settings.docs.defaultRate}
      />
    </div>
  );
}
