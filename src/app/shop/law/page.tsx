import type { Metadata } from "next";
import { CONSULT, loadShop, yenJa } from "@/lib/shop";

export const metadata: Metadata = { title: "特定商取引法に基づく表記" };

export default async function Page() {
  const s = await loadShop();
  const ask = "ご請求があれば、すぐにお知らせします";
  const rows: [string, string][] = [
    ["販売業者", `KOU+(コウプラス) ${s.owner}`],
    ["運営責任者", s.owner],
    ["所在地", s.full ? s.address : `${s.address}(番地は、${ask})`],
    ["電話番号", s.tel || ask],
    ["メールアドレス", s.email || "開店までに掲載します"],
    ["販売価格", "各商品ページに、税込の価格を表示しています"],
    ["オンライン相談の料金", `${CONSULT.minutes}分 ${yenJa(CONSULT.price)}(税込)`],
    ["商品代金のほかに必要な料金", `送料 全国一律${yenJa(s.shipping)}(税込)。インターネットの通信料はお客さまのご負担です`],
    ["お支払い方法", "クレジットカード"],
    ["お支払いの時期", "ご注文・ご予約のときに決済されます"],
    ["商品のお届け時期", "ご注文から5営業日以内に発送します"],
    ["相談の提供時期", "ご予約の日時に、ビデオ通話で行います"],
    ["返品・交換", "不良品・誤配送は、到着から7日以内のご連絡で交換または返金します(送料は当店負担)。お客さまのご都合による返品は、未開封・未使用に限り、到着から7日以内にお受けします(返送料はお客さま負担)。食品と、開封した衛生用品は返品できません"],
    ["相談のキャンセル", "前日までは全額を返金します。当日のキャンセルは返金できません"],
  ];
  return (
    <div className="sh-wrap sh-page">
      <h1>特定商取引法に基づく表記</h1>
      <p className="sh-note">開店に向けて準備中の内容です。開店までに変わることがあります。</p>
      <dl className="sh-dl wide">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
