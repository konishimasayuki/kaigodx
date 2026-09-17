import { journalStore } from "@/lib/store";
import { PageTitle, Card, Table } from "@/components/ui";
import JournalForm from "@/components/JournalForm";

export default async function JournalPage() {
  const entries = await journalStore.list();

  return (
    <div>
      <PageTitle title="仕訳入力" subtitle="日々の取引を自由入力で記帳できます" />

      <Card className="p-4 mb-6">
        <h2 className="text-sm font-bold text-slate-700 mb-3">新規仕訳</h2>
        <JournalForm />
      </Card>

      <Card>
        <div className="px-4 pt-4 pb-2">
          <h2 className="text-sm font-bold text-slate-700">仕訳帳</h2>
        </div>
        <Table headers={["日付", "借方", "貸方", "金額", "摘要"]}>
          {entries.map((j) => (
            <tr key={j.id}>
              <td className="px-4 py-2.5 whitespace-nowrap">{j.date}</td>
              <td className="px-4 py-2.5">{j.debitAccount}</td>
              <td className="px-4 py-2.5">{j.creditAccount}</td>
              <td className="px-4 py-2.5 whitespace-nowrap">¥{j.amount.toLocaleString()}</td>
              <td className="px-4 py-2.5 text-slate-500">{j.memo}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
