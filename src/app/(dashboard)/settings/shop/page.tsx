import { settingsStore } from "@/lib/store";
import { PageTitle } from "@/components/ui";
import SettingsForm from "@/components/settings/SettingsForm";

export default async function Page() {
  const s = await settingsStore.get();
  return (
    <div>
      <PageTitle title="ショップ設定" subtitle="お客さまが見るネットショップの設定" />
      <p className="mb-4 text-sm">
        <a className="font-semibold text-brand underline" href="/shop" target="_blank" rel="noreferrer">
          ネットショップを開く
        </a>
        <a className="ml-5 font-semibold text-brand underline" href="/home" target="_blank" rel="noreferrer">
          ホームページを開く
        </a>
      </p>
      <SettingsForm
        section="shop"
        title="送料と事業者情報"
        initial={s.shop}
        fields={[
          { key: "shipping", label: "送料(全国一律・税込)", type: "number" },
          { key: "showContact", label: "番地と電話番号をホームページとショップに載せる", type: "checkbox", wide: true, hint: "オフのときは市区町村までを載せ、「ご請求があればお知らせします」と表示します。ご自宅の住所を載せるときは、ご本人の了解を取ってください" },
        ]}
      />
    </div>
  );
}
