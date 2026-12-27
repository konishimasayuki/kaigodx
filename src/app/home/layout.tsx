import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource/zen-maru-gothic/500.css";
import "@fontsource/zen-maru-gothic/700.css";
import "@fontsource/zen-maru-gothic/900.css";
import "@fontsource/darumadrop-one/latin-400.css";
import "../shop/shop.css";
import "./home.css";
import { Logo } from "@/components/shop/Logo";
import { loadShop } from "@/lib/shop";

export const metadata: Metadata = {
  title: "KOU+(コウプラス) 医療的ケア用品の製作・販売とオンライン介護相談",
  description: "KOU+(コウプラス)は、医療的ケアのある子どものためのケア用品を手づくりで製作・販売する、福岡県筑後市の事業者です。",
  robots: { index: false, follow: false }, // 開店するまでは検索に出さない
};

const NAV = [
  ["事業内容", "#business"],
  ["製作しているもの", "#products"],
  ["事業者概要", "#profile"],
  ["お問い合わせ", "#contact"],
];

export default async function HomeLayout({ children }: { children: React.ReactNode }) {
  const s = await loadShop();
  return (
    <div className="shop hp">
      <p className="sh-sample">公開準備中です。ご注文の受付は、これから始めます。</p>
      <header className="sh-wrap hp-head">
        <Link href="/home" aria-label="KOU+ コウプラス">
          <Logo />
        </Link>
        <nav aria-label="メニュー">
          {NAV.map(([label, href]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
        </nav>
        <Link href="/shop" className="sh-btn">
          ネットショップ
        </Link>
      </header>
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
            </p>
          </div>
          <nav aria-label="フッター">
            <Link href="/shop">ネットショップ</Link>
            <Link href="/shop/consultation">オンライン相談</Link>
            <Link href="/shop/law">特定商取引法に基づく表記</Link>
            <Link href="/shop/privacy">プライバシーポリシー</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
