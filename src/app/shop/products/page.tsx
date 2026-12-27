import type { Metadata } from "next";
import Link from "next/link";
import Items from "@/components/shop/Items";
import { NEEDS, loadItems } from "@/lib/shop";

export const metadata: Metadata = { title: "商品" };

export default async function Page({ searchParams }: { searchParams: Promise<{ need?: string | string[] }> }) {
  const [{ need }, all] = await Promise.all([searchParams, loadItems()]);
  const cur = NEEDS.find((n) => n.key === need);
  const items = cur ? all.filter((p) => cur.cats.includes(p.category)) : all;
  return (
    <div className="sh-wrap sh-page">
      <h1>{cur ? `「${cur.label}」の商品` : "商品"}</h1>
      <nav className="sh-filter" aria-label="使う場面で絞り込む">
        <Link href="/shop/products" aria-current={cur ? undefined : "true"}>
          すべて
        </Link>
        {NEEDS.filter((n) => all.some((p) => n.cats.includes(p.category))).map((n) => (
          <Link key={n.key} href={`/shop/products?need=${n.key}`} aria-current={cur === n ? "true" : undefined}>
            {n.label}
          </Link>
        ))}
      </nav>
      {items.length ? <Items items={items} /> : <p>この分類の商品は準備中です。</p>}
      <p className="sh-note">写真の柄は一例です。生地の在庫により、同じ柄をご用意できないことがあります。</p>
    </div>
  );
}
