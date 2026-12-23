"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_SECTIONS } from "@/lib/nav";

// 会計の画面の切り替え
export default function BooksTabs() {
  const path = usePathname();
  const nav = useRef<HTMLElement>(null);
  // スマホで、選んでいるタブが見える位置まで横にずらす
  useEffect(() => {
    const n = nav.current;
    const on = n?.querySelector<HTMLElement>("[aria-current]");
    if (n && on) n.scrollLeft = on.offsetLeft - n.offsetLeft - (n.clientWidth - on.offsetWidth) / 2;
  }, [path]);
  const items = NAV_SECTIONS.find((s) => s.icon === "book")!.items;
  return (
    <nav ref={nav} className="yz-nav" aria-label="会計のメニュー">
      {items.map((i) => (
        <Link key={i.href} href={i.href} aria-current={path === i.href ? "page" : undefined}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
