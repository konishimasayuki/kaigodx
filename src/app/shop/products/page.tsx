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
      <nav className="sh-filter" aria-label="困りごとで絞り込む">
        <Link href="/shop/products" aria-current={cur ? undefined : "true"}>
          すべて
        </Link>
        {NEEDS.map((n) => (
          <Link key={n.key} href={`/shop/products?need=${n.key}`} aria-current={cur === n ? "true" : undefined}>
            {n.label}
          </Link>
        ))}
      </nav>
      {items.length ? <Items items={items} /> : <p>この分類の商品は準備中です。</p>}
      <p className="sh-note">商品と価格は掲載予定のものです。絵は商品のイメージで、実物とは異なります。</p>
    </div>
  );
}
