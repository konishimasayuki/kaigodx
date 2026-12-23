"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// A4(幅794px)の用紙を、置き場所の幅に合わせてそのままの比率で縮小する。印刷時は縮小しない
export default function Scaled({ children, maxH }: { children: ReactNode; maxH?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [k, setK] = useState<{ s: number; h: number } | null>(null);

  useEffect(() => {
    const b = box.current;
    const i = inner.current;
    if (!b || !i) return;
    const ro = new ResizeObserver(() => {
      const s = Math.min(1, b.clientWidth / 794);
      if (s > 0) setK({ s, h: i.offsetHeight * s });
    });
    ro.observe(b);
    ro.observe(i);
    return () => ro.disconnect();
  }, []);

  const h = k ? (maxH ? Math.min(k.h, maxH) : k.h) : (maxH ?? 500);
  return (
    <div ref={box} className="pd-scale" style={{ height: h }}>
      <div ref={inner} className="pd-scale-in" style={{ transform: `scale(${k?.s ?? 1})`, visibility: k ? "visible" : "hidden" }}>
        {children}
      </div>
    </div>
  );
}
