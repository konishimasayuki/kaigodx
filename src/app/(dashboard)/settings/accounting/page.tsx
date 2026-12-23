import { settingsStore, accountStore } from "@/lib/store";
import { SIMPLE } from "@/lib/journalTax";
import { PageTitle } from "@/components/ui";
import SettingsForm from "@/components/settings/SettingsForm";
import AccountsManager from "@/components/settings/AccountsManager";

export default async function Page() {
  const [s, accounts] = await Promise.all([settingsStore.get(), accountStore.list()]);
  const opts = (cats: string[]) => accounts.filter((a) => cats.includes(a.category)).map((a) => ({ value: a.name, label: a.name }));
  return (
    <div>
      <PageTitle title="会計設定・勘定科目" subtitle="期・消費税・自動仕訳の科目・勘定科目と補助科目" />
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
            key: "entity",
            label: "事業の形",
            type: "select",
            hint: "個人は、年が変わると事業主貸・事業主借・前年の所得を元入金にまとめて繰り越します",
            options: [
              { value: "個人", label: "個人事業主" },
              { value: "法人", label: "法人" },
            ],
          },
          { key: "firstFy", label: "第1期の年度(西暦)", type: "number", hint: "例: 2026年に開業なら2026。0にすると「第◯期」を表示しません" },
          {
            key: "taxMode",
            label: "消費税",
            type: "select",
            hint: "開業から2年間は原則として免税です。切り替えた後に登録する仕訳から税区分が付きます",
            options: [
              { value: "exempt", label: "免税事業者" },
              { value: "simple", label: "課税事業者(簡易課税)" },
              { value: "standard", label: "課税事業者(本則課税)" },
            ],
          },
          {
            key: "taxMethod",
            label: "消費税の経理方式",
            type: "select",
            hint: "免税事業者は関係ありません。税抜経理は、税額を仮払・仮受消費税に自動で分けます",
            options: [
              { value: "included", label: "税込経理" },
              { value: "excluded", label: "税抜経理" },
            ],
          },
          {
            key: "simpleType",
            label: "簡易課税の事業区分",
            type: "select",
            hint: "簡易課税のときだけ使います",
            options: Object.entries(SIMPLE).map(([k, [label, rate]]) => ({ value: Number(k), label: `${label} ${rate}%` })),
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
