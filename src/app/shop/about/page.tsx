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
    ["事業内容", "子ども向け介護用品・ケア用品の製作とインターネット販売、オンライン介護相談"],
    ["お支払い方法", "クレジットカード(Stripe)"],
  ];
  return (
    <div className="sh-wrap sh-page">
      <h1>お店について</h1>
      <div className="sh-prose">
        <p className="sh-lead">医療的ケアで毎日使うものは、サイズが合わなかったり、色や柄が選べなかったりします。KOU+は、その子に合うサイズと、好きな柄で、ケア用品を一つずつ手づくりするお店です。</p>
        <h2>大切にしていること</h2>
        <h3>その子のサイズで作ります</h3>
        <p>長さや幅、厚さ、お肌にあたる生地まで、ご注文のときに選んでいただけます。</p>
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
