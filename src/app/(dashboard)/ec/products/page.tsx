import { productStore } from "@/lib/store";
import { PageTitle, Card, Table, Badge } from "@/components/ui";

export default async function ProductsPage() {
  const products = await productStore.list();

  return (
    <div>
      <PageTitle title="商品一覧" subtitle="ECサイトに掲載する商品のマスタ管理" />

      <Card>
        <Table headers={["SKU", "商品名", "カテゴリ", "価格", "在庫数", "状態"]}>
          {products.map((p) => (
            <tr key={p.id}>
              <td className="px-4 py-2.5 text-slate-400 whitespace-nowrap">{p.sku}</td>
              <td className="px-4 py-2.5 font-medium text-slate-700">{p.name}</td>
              <td className="px-4 py-2.5 text-slate-500">{p.category}</td>
              <td className="px-4 py-2.5 whitespace-nowrap">¥{p.price.toLocaleString()}</td>
              <td className="px-4 py-2.5">{p.stock}個</td>
              <td className="px-4 py-2.5">
                {p.stock <= 10 ? (
                  <Badge color="red">在庫少</Badge>
                ) : (
                  <Badge color="green">販売中</Badge>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
