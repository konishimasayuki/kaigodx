import type { Metadata } from "next";
import Link from "next/link";
import { loadShop, yenJa } from "@/lib/shop";

export const metadata: Metadata = { title: "ご利用ガイド" };

export default async function Page() {
  const s = await loadShop();
  return (
    <div className="sh-wrap sh-page">
      <h1>ご利用ガイド</h1>
      <div className="sh-prose">
        <p className="sh-note">開店に向けて準備中の内容です。開店までに変わることがあります。</p>
        <h2>ご注文</h2>
        <p>商品をカートに入れ、「ご購入手続きへ」からお届け先を入力してください。お支払いが終わると、確認のメールをお送りします。</p>
        <h2>お支払い</h2>
        <p>クレジットカードをご利用いただけます。カード情報は決済会社Stripeの画面で入力するため、当店には保存されません。</p>
        <h2>送料とお届け</h2>
        <p>送料は全国一律{yenJa(s.shipping)}(税込)です。オーダー品は、ご注文を受けてからお作りして発送します。お届けまでの日数は、開店までにご案内します。</p>
        <h2>返品・交換</h2>
        <p>届いた商品が不良品のとき、ご注文と違うときは、到着から7日以内にご連絡ください。送料は当店が負担し、交換または返金します。</p>
        <p>オーダー品は、お一人ずつに合わせてお作りするため、お客さまのご都合による返品はお受けできません。サイズをよくお確かめのうえ、ご注文ください。</p>
        <h2>オンライン相談のキャンセル</h2>
        <p>前日までのご連絡で、全額を返金します。当日のキャンセルは返金できません。</p>
        <p>
          くわしくは<Link href="/shop/law">特定商取引法に基づく表記</Link>をご覧ください。
        </p>
      </div>
    </div>
  );
}
