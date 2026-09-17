import { journalStore } from "@/lib/store";
import { PageTitle, Card, StatCard, Table } from "@/components/ui";

const REVENUE_ACCOUNTS = new Set(["売上高"]);
const EXPENSE_ACCOUNTS = new Set([
  "仕入高",
  "支払手数料",
  "広告宣伝費",
  "消耗品費",
  "地代家賃",
]);

export default async function AccountingSummaryPage() {
  const entries = await journalStore.list();

  const revenue = entries
    .filter((e) => REVENUE_ACCOUNTS.has(e.creditAccount))
    .reduce((sum, e) => sum + e.amount, 0);

  const expense = entries
    .filter((e) => EXPENSE_ACCOUNTS.has(e.debitAccount))
    .reduce((sum, e) => sum + e.amount, 0);

  const profit = revenue - expense;

  const byAccount = new Map<string, number>();
  for (const e of entries) {
    if (EXPENSE_ACCOUNTS.has(e.debitAccount)) {
      byAccount.set(e.debitAccount, (byAccount.get(e.debitAccount) ?? 0) + e.amount);
    }
  }

  return (
    <div>
      <PageTitle title="月次収支" subtitle="仕訳データから自動集計した簡易損益計算書(PL)" />

      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatCard label="売上高" value={`¥${revenue.toLocaleString()}`} />
        <StatCard label="費用合計" value={`¥${expense.toLocaleString()}`} />
        <StatCard label="利益" value={`¥${profit.toLocaleString()}`} />
      </div>

      <Card>
        <div className="px-4 pt-4 pb-2">
          <h2 className="text-sm font-bold text-slate-700">費用の内訳</h2>
        </div>
        <Table headers={["科目", "金額"]}>
          {[...byAccount.entries()].map(([account, amount]) => (
            <tr key={account}>
              <td className="px-4 py-2.5">{account}</td>
              <td className="px-4 py-2.5">¥{amount.toLocaleString()}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
