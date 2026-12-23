import { sealStore, settingsStore } from "@/lib/store";
import { PageTitle } from "@/components/ui";
import SealUploader from "@/components/settings/SealUploader";
import SettingsForm from "@/components/settings/SettingsForm";

export default async function Page() {
  const [s, seal] = await Promise.all([settingsStore.get(), sealStore.get()]);
  return (
    <div>
      <PageTitle title="事業者情報" subtitle="見積書・請求書・領収書の発行元として印字されます" />
      <SettingsForm
        section="company"
        title="発行元の情報"
        initial={s.company}
        fields={[
          { key: "name", label: "屋号・会社名", wide: true },
          { key: "owner", label: "代表者名" },
          { key: "tel", label: "電話番号" },
          { key: "zip", label: "郵便番号", placeholder: "例: 833-0000" },
          { key: "email", label: "メールアドレス" },
          { key: "address", label: "住所", wide: true },
          { key: "invoiceNo", label: "適格請求書発行事業者の登録番号(任意)", placeholder: "例: T1234567890123", hint: "登録していない場合は空欄のままで大丈夫です(帳票に表示されません)" },
          { key: "bankInfo", label: "振込先(請求書に印字)", type: "textarea", placeholder: "例: 〇〇銀行 〇〇支店 普通 1234567 コウプラス オオヤブチカ" },
        ]}
      />
      <SealUploader saved={seal} />
    </div>
  );
}
