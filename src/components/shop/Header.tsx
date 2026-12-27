"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShoppingBag, X } from "lucide-react";
import { Logo } from "./Art";
import { useCart } from "./cart";

const LINKS = [
  ["商品", "/shop/products"],
  ["オンライン相談", "/shop/consultation"],
  ["お店について", "/shop/about"],
  ["ご利用ガイド", "/shop/guide"],
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const count = Object.values(useCart()).reduce((a, b) => a + b, 0);
  return (
    <header className="sh-header">
      <div className="sh-wrap sh-bar">
        <Link href="/shop" aria-label="KOU+ トップへ" onClick={() => setOpen(false)}>
          <Logo />
        </Link>
        <nav id="sh-nav" className={open ? "open" : ""} aria-label="メニュー">
          {LINKS.map(([label, href]) => (
            <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined} onClick={() => setOpen(false)}>
              {label}
            </Link>
          ))}
        </nav>
        <Link href="/shop/cart" className="sh-cartlink" onClick={() => setOpen(false)}>
          <ShoppingBag size={22} aria-hidden />
          <span>カート</span>
          {count > 0 && <b aria-label={`${count}点`}>{count}</b>}
        </Link>
        <button type="button" className="sh-menu" aria-label={open ? "メニューを閉じる" : "メニューを開く"} aria-expanded={open} aria-controls="sh-nav" onClick={() => setOpen(!open)}>
          {open ? <X size={26} /> : <Menu size={26} />}
        </button>
      </div>
    </header>
  );
}
