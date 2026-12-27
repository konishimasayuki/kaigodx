import { productStore, journalStore, consultationStore } from "@/lib/store";
import { totalOf } from "@/lib/books";
import type { JournalEntry, Side } from "@/lib/types";
import { PageTitle, Card, StatCard, Table, Badge } from "@/components/ui";

const names = (j: JournalEntry, side: Side) => j.lines.filter((l) => l.side === side && !l.taxLine).map((l) => l.account).join("・");

export default async function DashboardPage() {
  const [products, journal, consultations] = await Promise.all([
    productStore.list(),
    journalStore.list(),
    consultationStore.list(),
  ]);

  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const lowStock = products.filter((p) => !p.madeToOrder && p.stock <= 10);
  const sales = journal
    .flatMap((j) => j.lines)
    .filter((l) => l.account === "売上高")
    .reduce((sum, l) => sum + (l.side === "credit" ? l.amount : -l.amount), 0);
  const upcoming = consultations.filter((c) => c.status === "予約済");

  return (
    <div>
      <PageTitle title="ダッシュボード" subtitle="経営状況のサマリー(デモデータ)" />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="商品点数" value={`${products.length}点`} />
        <StatCard label="在庫合計" value={`${totalStock}個`} hint={lowStock.length > 0 ? `${lowStock.length}点が在庫少` : undefined} />
        <StatCard label="EC売上(累計)" value={`¥${sales.toLocaleString()}`} />
        <StatCard label="相談予約(予約済)" value={`${upcoming.length}件`} />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <div className="px-4 pt-4 pb-2">
            <h2 className="text-sm font-bold text-slate-700">在庫アラート</h2>
          </div>
          <Table headers={["商品名", "在庫数"]}>
            {lowStock.length === 0 ? (
              <tr>
                <td colSpan={2} className="px-4 py-4 text-slate-400 text-sm">
                  在庫が少ない商品はありません
                </td>
              </tr>
            ) : (
              lowStock.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5">{p.name}</td>
                  <td className="px-4 py-2.5">
                    <Badge color="red">{p.stock}個</Badge>
                  </td>
                </tr>
              ))
            )}
          </Table>
        </Card>

        <Card>
          <div className="px-4 pt-4 pb-2">
            <h2 className="text-sm font-bold text-slate-700">直近の相談予約</h2>
          </div>
          <Table headers={["お客様", "日時", "状況"]}>
            {consultations.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-2.5">{c.customerName}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">
                  {c.date} {c.time}
                </td>
                <td className="px-4 py-2.5">
                  <Badge color={c.status === "完了" ? "green" : c.status === "キャンセル" ? "gray" : "blue"}>
                    {c.status}
                  </Badge>
                </td>
              </tr>
            ))}
          </Table>
        </Card>
      </div>

      <Card className="mt-6">
        <div className="px-4 pt-4 pb-2">
          <h2 className="text-sm font-bold text-slate-700">直近の仕訳</h2>
        </div>
        <Table headers={["日付", "借方", "貸方", "金額", "摘要"]}>
          {journal.slice(0, 10).map((j) => (
            <tr key={j.id}>
              <td className="px-4 py-2.5 whitespace-nowrap">{j.date}</td>
              <td className="px-4 py-2.5">{names(j, "debit")}</td>
              <td className="px-4 py-2.5">{names(j, "credit")}</td>
              <td className="px-4 py-2.5">¥{totalOf(j).toLocaleString()}</td>
              <td className="px-4 py-2.5 text-slate-500">{j.memo}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
