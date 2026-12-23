import { sealStore, settingsStore } from "@/lib/store";
import { PageTitle } from "@/components/ui";
import TemplateSettings from "@/components/settings/TemplateSettings";
import SettingsForm from "@/components/settings/SettingsForm";

export default async function Page() {
  const [s, seal] = await Promise.all([settingsStore.get(), sealStore.get()]);
  return (
    <div>
      <PageTitle title="帳票設定" subtitle="見積書・請求書・領収書のテンプレート・番号・期限・税計算・備考" />
      <TemplateSettings docs={s.docs} company={s.company} seal={seal} />
      <SettingsForm
        section="docs"
        title="番号と期限"
        initial={s.docs}
        fields={[
          { key: "quotePrefix", label: "見積書の番号の頭文字", hint: "例: Q → Q-2026-0001" },
          { key: "invoicePrefix", label: "請求書の番号の頭文字", hint: "例: INV → INV-2026-0001" },
          { key: "receiptPrefix", label: "領収書の番号の頭文字", hint: "例: R → R-2026-0001" },
          { key: "quoteValidDays", label: "見積書の有効期限(発行日から何日)", type: "number" },
          { key: "invoiceDueDays", label: "請求書の支払期限(発行日から何日)", type: "number" },
          {
            key: "defaultRate",
            label: "明細の標準の税率",
            type: "select",
            options: [
              { value: 10, label: "10%" },
              { value: 8, label: "8%(軽減税率)" },
              { value: 0, label: "非課税" },
            ],
          },
          {
            key: "rounding",
            label: "消費税の端数処理",
            type: "select",
            hint: "税率ごとに1回だけ端数処理します(インボイス制度のルール)",
            options: [
              { value: "floor", label: "切り捨て" },
              { value: "round", label: "四捨五入" },
              { value: "ceil", label: "切り上げ" },
            ],
          },
          { key: "noteQuote", label: "見積書の備考(毎回印字)", type: "textarea" },
          { key: "noteInvoice", label: "請求書の備考(毎回印字)", type: "textarea" },
          { key: "noteReceipt", label: "領収書の備考(毎回印字)", type: "textarea" },
          {
            key: "autoJournal",
            label: "帳票から仕訳を自動で作る",
            type: "checkbox",
            wide: true,
            hint: "請求書の発行で「売掛金/売上高」、入金登録で「預金/売掛金」、単独の領収書で「現金/売上高」を記帳します",
          },
        ]}
      />
    </div>
  );
}
