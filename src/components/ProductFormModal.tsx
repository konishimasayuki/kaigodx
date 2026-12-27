"use client";

import { useState } from "react";
import type { Product } from "@/lib/types";
import PhotoPicker from "@/components/PhotoPicker";

const CATEGORIES = [
  "気管切開・呼吸器",
  "胃ろう",
  "モニター用品",
  "お食事",
  "はみがき・口腔ケア",
  "学習・身のまわりの便利グッズ",
  "衣料品",
  "医療ケア・衛生用品",
  "お風呂",
  "トイレ・排泄",
  "杖・杖関連",
  "車いす関連",
  "とろみ調整",
  "食品・栄養補助",
  "その他",
];

type Props = {
  product?: Product;
  onClose: () => void;
  onSaved: () => void;
};

export default function ProductFormModal({ product, onClose, onSaved }: Props) {
  const isEdit = Boolean(product);
  const [name, setName] = useState(product?.name ?? "");
  const [category, setCategory] = useState(product?.category ?? CATEGORIES[0]);
  const [price, setPrice] = useState<number | "">(product?.price ?? "");
  const [stock, setStock] = useState<number | "">(product?.stock ?? "");
  const [sku, setSku] = useState(product?.sku ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [notes, setNotes] = useState(product?.notes ?? "");
  const [photos, setPhotos] = useState(product?.photos ?? []);
  const [madeToOrder, setMadeToOrder] = useState(Boolean(product?.madeToOrder));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !category || price === "" || (!madeToOrder && stock === "")) {
      setError("商品名・カテゴリ・価格・在庫数は必須です");
      return;
    }
    setError("");
    setLoading(true);

    const payload = { name, category, price, stock: stock === "" ? 0 : stock, sku, description, notes, photos, madeToOrder };
    const res = await fetch("/api/products", {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isEdit ? { id: product!.id, ...payload } : payload),
    });

    setLoading(false);
    if (res.ok) {
      onSaved();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.message || "保存に失敗しました");
    }
  }

  async function handleDelete() {
    if (!product) return;
    if (!confirm(`「${product.name}」を削除しますか？`)) return;
    setLoading(true);
    const res = await fetch("/api/products", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: product.id }),
    });
    setLoading(false);
    if (res.ok) onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg font-bold text-slate-800 mb-4">
          {isEdit ? "商品を編集" : "商品を新規登録"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">商品名 *</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">カテゴリ *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {[...new Set([...CATEGORIES, category])].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">SKU</label>
              <input
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">{product?.options?.length ? "基本の価格(円) *" : "価格(円) *"}</label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value ? Number(e.target.value) : "")}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">在庫数 *</label>
              <input
                type="number"
                disabled={madeToOrder}
                placeholder={madeToOrder ? "数えません" : ""}
                value={madeToOrder ? "" : stock}
                onChange={(e) => setStock(e.target.value ? Number(e.target.value) : "")}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">商品説明</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" className="h-4 w-4" checked={madeToOrder} onChange={(e) => setMadeToOrder(e.target.checked)} />
            注文を受けてから作る(在庫を数えない)
          </label>
          {product?.options?.length ? (
            <p className="text-xs text-slate-500">サイズや生地などの選択肢: {product.options.map((o) => o.label).join("、")}。価格を0円にすると、ショップでは「価格は準備中」になります。</p>
          ) : null}

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">使うときの注意(1行に1つ)</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>

          <PhotoPicker photos={photos} onChange={setPhotos} />

          {error && <p className="text-sm text-red-500">{error}</p>}

          <div className="flex items-center justify-between pt-2">
            <div>
              {isEdit && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={loading}
                  className="text-sm text-red-500 hover:underline disabled:opacity-60"
                >
                  この商品を削除
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm rounded-lg border border-slate-300 text-slate-600"
              >
                キャンセル
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 text-sm rounded-lg bg-brand hover:bg-brand-dark text-white font-semibold disabled:opacity-60"
              >
                {loading ? "保存中..." : "保存"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
