"use client";

import { useState } from "react";
import Link from "next/link";
import { MAX_QTY, addQty } from "./cart";

export default function AddToCart({ id, soldOut }: { id: string; soldOut: boolean }) {
  const [n, setN] = useState(1);
  const [added, setAdded] = useState(0);
  if (soldOut) return <p className="sh-soldout">ただいま在庫切れです。入荷までお待ちください。</p>;
  return (
    <div className="sh-add">
      <label>
        数量
        <select value={n} onChange={(e) => setN(Number(e.target.value))}>
          {Array.from({ length: 10 }, (_, i) => (
            <option key={i}>{i + 1}</option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="sh-btn"
        onClick={() => {
          addQty(id, n);
          setAdded(added + n);
        }}
      >
        カートに入れる
      </button>
      <p role="status">
        {added > 0 && (
          <>
            {Math.min(added, MAX_QTY)}点をカートに入れました。<Link href="/shop/cart">カートを見る</Link>
          </>
        )}
      </p>
    </div>
  );
}
