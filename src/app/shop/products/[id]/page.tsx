import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AddToCart from "@/components/shop/AddToCart";
import Art from "@/components/shop/Art";
import Items from "@/components/shop/Items";
import { loadItems, loadShop, needOf, yenJa } from "@/lib/shop";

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
        <div className="sh-pic" style={{ background: need?.color ?? "#EDF1F5" }}>
          <Art id={p.id} category={p.category} title={`${p.name}のイメージイラスト`} />
        </div>
        <div>
          <h1>{p.name}</h1>
          <p className="sh-price big">
            {yenJa(p.price)}
            <small>税込</small>
          </p>
          <p>{p.description}</p>
          <AddToCart id={p.id} soldOut={p.soldOut} />
          <dl className="sh-dl">
            <div>
              <dt>送料</dt>
              <dd>全国一律 {yenJa(shop.shipping)}</dd>
            </div>
            <div>
              <dt>お支払い</dt>
              <dd>クレジットカード</dd>
            </div>
          </dl>
          <p className="sh-note">絵は商品のイメージで、実物とは異なります。</p>
          <p className="sh-ask">
            サイズや使い方に迷ったら、<Link href="/shop/consultation">オンライン相談</Link>もご利用ください。
          </p>
        </div>
      </div>
      <section className="sh-sec">
        <h2>ほかの商品</h2>
        <Items items={others} />
      </section>
    </div>
  );
}
