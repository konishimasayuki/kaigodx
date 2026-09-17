import { productStore } from "@/lib/store";
import { PageTitle } from "@/components/ui";
import ProductsTable from "@/components/ProductsTable";

export default async function ProductsPage() {
  const products = await productStore.list();

  return (
    <div>
      <PageTitle title="商品一覧" subtitle="ECサイトに掲載する商品のマスタ管理" />
      <ProductsTable initialProducts={products} />
    </div>
  );
}
