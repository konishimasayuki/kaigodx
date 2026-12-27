import type { Metadata } from "next";
import { Checkout } from "@/components/shop/CartView";
import { loadItems, loadShop } from "@/lib/shop";

export const metadata: Metadata = { title: "ご購入手続き" };

export default async function Page() {
  const [items, { shipping }] = await Promise.all([loadItems(), loadShop()]);
  return (
    <div className="sh-wrap sh-page">
      <h1>ご購入手続き</h1>
      <Checkout items={items} shipping={shipping} />
    </div>
  );
}
