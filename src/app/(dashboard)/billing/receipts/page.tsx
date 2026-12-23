import { docStore, settingsStore } from "@/lib/store";
import { PageTitle } from "@/components/ui";
import DocsPage from "@/components/billing/DocsPage";

export default async function Page() {
  const [docs, settings] = await Promise.all([docStore.list(), settingsStore.get()]);
  return (
    <div>
      <PageTitle title="領収書" subtitle="領収書の作成・発行" />
      <DocsPage
        type="receipt"
        docs={docs.filter((d) => d.type === "receipt")}
        rounding={settings.docs.rounding}
        defaultRate={settings.docs.defaultRate}
      />
    </div>
  );
}
