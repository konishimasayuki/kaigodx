import { productStore, stockStore } from "@/lib/store";
import { PageTitle, Card, Table, Badge } from "@/components/ui";
import StockMovementForm from "@/components/StockMovementForm";

const TYPE_LABEL = { in: "入庫", out: "出庫", adjust: "調整" } as const;

export default async function StockPage() {
  const [all, movements] = await Promise.all([productStore.list(), stockStore.list()]);
  const products = all.filter((p) => !p.madeToOrder); // 注文を受けてから作る商品は在庫を数えない

  return (
    <div>
      <PageTitle title="棚卸し・在庫管理" subtitle="入出庫記録と在庫アラート" />

      <Card className="p-4 mb-6">
        <h2 className="text-sm font-bold text-slate-700 mb-3">入出庫を記録</h2>
        <StockMovementForm products={products} />
      </Card>

      <Card className="mb-6">
        <div className="px-4 pt-4 pb-2">
          <h2 className="text-sm font-bold text-slate-700">現在庫</h2>
        </div>
        <Table headers={["商品名", "在庫数", "状態"]}>
          {products.map((p) => (
            <tr key={p.id}>
              <td className="px-4 py-2.5">{p.name}</td>
              <td className="px-4 py-2.5">{p.stock}個</td>
              <td className="px-4 py-2.5">
                {p.stock <= 10 ? <Badge color="red">要発注</Badge> : <Badge color="green">十分</Badge>}
              </td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card>
        <div className="px-4 pt-4 pb-2">
          <h2 className="text-sm font-bold text-slate-700">入出庫履歴</h2>
        </div>
        <Table headers={["商品名", "区分", "数量", "メモ"]}>
          {movements.map((m) => (
            <tr key={m.id}>
              <td className="px-4 py-2.5">{m.productName}</td>
              <td className="px-4 py-2.5">
                <Badge color={m.type === "in" ? "green" : m.type === "out" ? "blue" : "gray"}>
                  {TYPE_LABEL[m.type]}
                </Badge>
              </td>
              <td className="px-4 py-2.5">{m.quantity}</td>
              <td className="px-4 py-2.5 text-slate-500">{m.memo}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
