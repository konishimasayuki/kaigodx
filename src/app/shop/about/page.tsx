import type { Metadata } from "next";
import { loadShop } from "@/lib/shop";

export const metadata: Metadata = { title: "お店について" };

export default async function Page() {
  const s = await loadShop();
  const rows: [string, string][] = [
    ["屋号", "KOU+(コウプラス)"],
    ["代表者", s.owner],
    ["開業日", "2026年11月1日"],
    ["所在地", s.address],
    ...(s.tel ? ([["電話番号", s.tel]] as [string, string][]) : []),
    ["事業内容", "子ども向け介護用品・福祉用具のインターネット販売、オンライン介護相談"],
    ["お支払い方法", "クレジットカード(Stripe)"],
  ];
  return (
    <div className="sh-wrap sh-page">
      <h1>お店について</h1>
      <div className="sh-prose">
        <p className="sh-lead">子ども向けの介護用品は、扱うお店が多くありません。サイズが合わない、どこで買えるのか分からない。そんなご家族が、必要な品と相談先を一か所で見つけられるお店をめざしています。</p>
        <h2>大切にしていること</h2>
        <h3>子どもの体に合うものを選びます</h3>
        <p>大人用を小さくしただけのものではなく、子どものサイズと暮らしに合う用品にしぼって扱います。</p>
        <h3>買う前にも、買ったあとにも相談できます</h3>
        <p>用品のことも、日々の介護のことも、オンライン相談で話せます。</p>
        <h2>事業者の情報</h2>
        <dl className="sh-dl">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
