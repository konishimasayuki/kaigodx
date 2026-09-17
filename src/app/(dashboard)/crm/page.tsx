import { orderStore, consultationStore } from "@/lib/store";
import { PageTitle, Card, Table, Badge } from "@/components/ui";

export default async function CrmPage() {
  const [orders, consultations] = await Promise.all([orderStore.list(), consultationStore.list()]);

  const names = new Set<string>([
    ...orders.map((o) => o.customerName),
    ...consultations.map((c) => c.customerName),
  ]);

  const customers = [...names].map((name) => {
    const purchaseCount = orders.filter((o) => o.customerName === name).length;
    const consultationCount = consultations.filter((c) => c.customerName === name).length;
    return { name, purchaseCount, consultationCount };
  });

  return (
    <div>
      <PageTitle title="顧客一覧" subtitle="購入履歴・相談履歴を紐づけた顧客管理(デモ)" />

      <Card>
        <Table headers={["お客様", "購入回数", "相談回数"]}>
          {customers.map((c) => (
            <tr key={c.name}>
              <td className="px-4 py-2.5 font-medium text-slate-700">{c.name}</td>
              <td className="px-4 py-2.5">
                <Badge color="blue">{c.purchaseCount}回</Badge>
              </td>
              <td className="px-4 py-2.5">
                <Badge color="green">{c.consultationCount}回</Badge>
              </td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
