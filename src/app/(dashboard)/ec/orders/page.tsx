import { orderStore } from "@/lib/store";
import { PageTitle, Card, Table, Badge } from "@/components/ui";

export default async function OrdersPage() {
  const orders = await orderStore.list();

  return (
    <div>
      <PageTitle title="注文管理" subtitle="自社EC・モール等、チャネル横断の注文一覧" />

      <Card>
        <Table headers={["注文番号", "お客様", "内容", "金額", "チャネル", "状況"]}>
          {orders.map((o) => (
            <tr key={o.id}>
              <td className="px-4 py-2.5 whitespace-nowrap text-slate-400">{o.orderNo}</td>
              <td className="px-4 py-2.5 font-medium text-slate-700">{o.customerName}</td>
              <td className="px-4 py-2.5 text-slate-500">{o.items}</td>
              <td className="px-4 py-2.5 whitespace-nowrap">¥{o.amount.toLocaleString()}</td>
              <td className="px-4 py-2.5">
                <Badge color={o.channel === "自社EC" ? "blue" : "gray"}>{o.channel}</Badge>
              </td>
              <td className="px-4 py-2.5">
                <Badge color={o.status === "完了" ? "green" : o.status === "発送済" ? "blue" : "gray"}>
                  {o.status}
                </Badge>
              </td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
