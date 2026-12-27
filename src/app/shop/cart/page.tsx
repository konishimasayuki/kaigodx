import type { Metadata } from "next";
import { CartView } from "@/components/shop/CartView";
import { loadItems, loadShop } from "@/lib/shop";

export const metadata: Metadata = { title: "カート" };

export default async function Page() {
  const [items, { shipping }] = await Promise.all([loadItems(), loadShop()]);
  return (
    <div className="sh-wrap sh-page">
      <h1>カート</h1>
      <CartView items={items} shipping={shipping} />
    </div>
  );
}
