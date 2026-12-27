import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource/zen-maru-gothic/500.css";
import "@fontsource/zen-maru-gothic/700.css";
import "@fontsource/zen-maru-gothic/900.css";
import "@fontsource/darumadrop-one/latin-400.css";
import "./shop.css";
import Header from "@/components/shop/Header";
import { Logo } from "@/components/shop/Logo";
import { loadShop } from "@/lib/shop";

export const metadata: Metadata = {
  title: { default: "KOU+(コウプラス) 手づくりのケア用品とオンライン相談", template: "%s | KOU+(コウプラス)" },
  description: "医療的ケアのある子どものための、手づくりケア用品のお店。介護の困りごとのオンライン相談も受け付けます。",
  robots: { index: false, follow: false }, // 開店するまでは検索に出さない
};

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const s = await loadShop();
  return (
    <div className="shop">
      <p className="sh-sample">開店準備中のサンプルです。ご注文はまだお受けしていません。</p>
      <Header />
      <main>{children}</main>
      <footer className="sh-footer">
        <div className="sh-wrap">
          <div>
            <Logo />
            <p>
              KOU+(コウプラス)
              <br />
              代表 {s.owner}
              <br />
              {s.address}
              {s.tel && (
                <>
                  <br />
                  電話 {s.tel}
                </>
              )}
            </p>
          </div>
          <nav aria-label="フッター">
            <Link href="/shop/products">商品</Link>
            <Link href="/shop/consultation">オンライン相談</Link>
            <Link href="/shop/about">お店について</Link>
            <Link href="/shop/guide">ご利用ガイド</Link>
            <Link href="/home">事業者のホームページ</Link>
            <Link href="/shop/law">特定商取引法に基づく表記</Link>
            <Link href="/shop/privacy">プライバシーポリシー</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
