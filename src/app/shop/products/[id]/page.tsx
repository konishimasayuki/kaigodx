import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Gallery from "@/components/shop/Gallery";
import Items from "@/components/shop/Items";
import OrderForm from "@/components/shop/OrderForm";
import { loadItems, loadShop, needOf, priceLabel, yenJa } from "@/lib/shop";

type Props = { params: Promise<{ id: string }> };
const find = async (params: Props["params"]) => {
  const id = decodeURIComponent((await params).id);
  const all = await loadItems();
  return { all, p: all.find((x) => x.id === id) };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { p } = await find(params);
  return { title: p?.name ?? "商品が見つかりません" };
}

export default async function Page({ params }: Props) {
  const [{ all, p }, shop] = await Promise.all([find(params), loadShop()]);
  if (!p) notFound();
  const need = needOf(p.category);
  const others = all.filter((x) => x.id !== p.id && need?.cats.includes(x.category)).concat(all.filter((x) => x.id !== p.id && !need?.cats.includes(x.category))).slice(0, 4);
  return (
    <div className="sh-wrap sh-page">
      <p className="sh-crumb">
        <Link href="/shop/products">商品</Link>
        {need && (
          <>
            {" / "}
            <Link href={`/shop/products?need=${need.key}`}>{need.label}</Link>
          </>
        )}
      </p>
      <div className="sh-detail">
        <Gallery photos={p.photos} name={p.name} />
        <div>
          <h1>{p.name}</h1>
          <p className="sh-price big">
            {priceLabel(p)}
            {p.price > 0 && <small>税込</small>}
          </p>
          <p>{p.description}</p>
          <OrderForm item={p} />
          <dl className="sh-dl">
            <div>
              <dt>送料</dt>
              <dd>全国一律 {yenJa(shop.shipping)}</dd>
            </div>
            {p.madeToOrder && (
              <div>
                <dt>お届け</dt>
                <dd>ご注文を受けてから、手づくりします</dd>
              </div>
            )}
            <div>
              <dt>お支払い</dt>
              <dd>クレジットカード</dd>
            </div>
          </dl>
          {p.notes.length > 0 && (
            <div className="sh-care">
              <h2>ご使用の前に</h2>
              <ul>
                {p.notes.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          )}
          <p className="sh-note">写真の柄は一例です。生地の在庫により、同じ柄をご用意できないことがあります。</p>
          <p className="sh-ask">
            サイズや使い方に迷ったら、<Link href="/shop/consultation">オンライン相談</Link>もご利用ください。
          </p>
        </div>
      </div>
      {others.length > 0 && (
        <section className="sh-sec">
          <h2>ほかの商品</h2>
          <Items items={others} />
        </section>
      )}
    </div>
  );
}
