"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/types";

export default function StockMovementForm({ products }: { products: Product[] }) {
  const router = useRouter();
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [type, setType] = useState<"in" | "out" | "adjust">("in");
  const [quantity, setQuantity] = useState(1);
  const [memo, setMemo] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch("/api/stock-movements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, type, quantity, memo }),
    });
    setLoading(false);
    setMemo("");
    setQuantity(1);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-2 md:grid-cols-5 gap-3 items-end">
      <div className="col-span-2 md:col-span-1">
        <label className="block text-xs font-medium text-slate-500 mb-1">商品</label>
        <select
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">区分</label>
        <select
          value={type}
          onChange={(e) => setType(e.target.value as "in" | "out" | "adjust")}
          className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
        >
          <option value="in">入庫</option>
          <option value="out">出庫</option>
          <option value="adjust">棚卸し調整</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">数量</label>
        <input
          type="number"
          value={quantity}
          onChange={(e) => setQuantity(Number(e.target.value))}
          className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
        />
      </div>

      <div className="col-span-2 md:col-span-1">
        <label className="block text-xs font-medium text-slate-500 mb-1">メモ</label>
        <input
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          placeholder="例: 仕入入荷"
          className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="bg-brand hover:bg-brand-dark text-white rounded-lg px-4 py-1.5 text-sm font-semibold disabled:opacity-60"
      >
        {loading ? "登録中..." : "登録"}
      </button>
    </form>
  );
}
