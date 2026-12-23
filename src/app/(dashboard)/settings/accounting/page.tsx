import { settingsStore, accountStore } from "@/lib/store";
import { PageTitle } from "@/components/ui";
import SettingsForm from "@/components/settings/SettingsForm";
import AccountsManager from "@/components/settings/AccountsManager";

export default async function Page() {
  const [s, accounts] = await Promise.all([settingsStore.get(), accountStore.list()]);
  const opts = (cats: string[]) => accounts.filter((a) => cats.includes(a.category)).map((a) => ({ value: a.name, label: a.name }));
  return (
    <div>
      <PageTitle title="会計設定・勘定科目" subtitle="会計年度・課税区分・自動仕訳の科目・勘定科目の管理" />
      <SettingsForm
        section="accounting"
        title="会計の基本設定"
        initial={s.accounting}
        fields={[
          {
            key: "fiscalStartMonth",
            label: "会計年度の始まり(期首月)",
            type: "select",
            hint: "個人事業主は1月(1月〜12月)です",
            options: Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: `${i + 1}月` })),
          },
          {
            key: "taxpayer",
            label: "消費税の課税区分",
            type: "select",
            hint: "開業から2年間は原則として免税事業者です",
            options: [
              { value: "免税", label: "免税事業者" },
              { value: "課税", label: "課税事業者" },
            ],
          },
          { key: "salesAccount", label: "売上の科目", type: "select", options: opts(["収益"]) },
          { key: "receivableAccount", label: "売掛金の科目", type: "select", options: opts(["資産"]) },
          { key: "depositAccount", label: "振込・カード入金の科目", type: "select", options: opts(["資産"]) },
          { key: "cashAccount", label: "現金入金の科目", type: "select", options: opts(["資産"]) },
        ]}
      />
      <AccountsManager accounts={accounts} />
    </div>
  );
}
