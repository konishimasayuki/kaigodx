import { docStore, settingsStore } from "@/lib/store";
import { PageTitle } from "@/components/ui";
import DocsPage from "@/components/billing/DocsPage";

export default async function Page() {
  const [docs, settings] = await Promise.all([docStore.list(), settingsStore.get()]);
  return (
    <div>
      <PageTitle title="見積書" subtitle="見積書の作成・請求書への変換" />
      <DocsPage
        type="quote"
        docs={docs.filter((d) => d.type === "quote")}
        rounding={settings.docs.rounding}
        defaultRate={settings.docs.defaultRate}
      />
    </div>
  );
}
