"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/types";
import { Card, Table, Badge } from "@/components/ui";
import ProductFormModal from "@/components/ProductFormModal";
import { Plus } from "lucide-react";

export default function ProductsTable({ initialProducts }: { initialProducts: Product[] }) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | undefined>(undefined);

  function openNew() {
    setEditingProduct(undefined);
    setModalOpen(true);
  }

  function openEdit(product: Product) {
    setEditingProduct(product);
    setModalOpen(true);
  }

  function handleSaved() {
    setModalOpen(false);
    router.refresh();
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button
          onClick={openNew}
          className="flex items-center gap-1.5 bg-brand hover:bg-brand-dark text-white rounded-lg px-4 py-2 text-sm font-semibold"
        >
          <Plus size={16} />
          商品を新規登録
        </button>
      </div>

      <Card>
        <Table headers={["写真", "SKU", "商品名", "カテゴリ", "価格", "在庫数", "状態", ""]}>
          {initialProducts.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50">
              <td className="px-4 py-2.5">
                {p.photos?.[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.photos[0]} alt="" className="h-11 w-11 max-w-none rounded object-cover" />
                ) : (
                  <span className="flex h-11 w-11 items-center justify-center rounded bg-slate-100 text-[11px] text-slate-500">なし</span>
                )}
              </td>
              <td className="px-4 py-2.5 text-slate-400 whitespace-nowrap">{p.sku}</td>
              <td className="px-4 py-2.5 font-medium text-slate-700">{p.name}</td>
              <td className="px-4 py-2.5 text-slate-500">{p.category}</td>
              <td className="px-4 py-2.5 whitespace-nowrap">{p.price > 0 ? `¥${p.price.toLocaleString()}${p.options?.length ? "〜" : ""}` : "未定"}</td>
              <td className="px-4 py-2.5 whitespace-nowrap">{p.madeToOrder ? "受注生産" : `${p.stock}個`}</td>
              <td className="px-4 py-2.5">
                {!p.photos?.length ? (
                  <Badge color="gray">写真なし(ショップ非表示)</Badge>
                ) : !p.madeToOrder && p.stock <= 10 ? (
                  <Badge color="red">在庫少</Badge>
                ) : (
                  <Badge color="green">販売中</Badge>
                )}
              </td>
              <td className="px-4 py-2.5 text-right">
                <button
                  onClick={() => openEdit(p)}
                  className="text-brand text-xs font-semibold whitespace-nowrap hover:underline"
                >
                  編集
                </button>
              </td>
            </tr>
          ))}
          {initialProducts.length === 0 && (
            <tr>
              <td colSpan={8} className="px-4 py-8 text-center text-slate-400 text-sm">
                商品が登録されていません
              </td>
            </tr>
          )}
        </Table>
      </Card>

      {modalOpen && (
        <ProductFormModal
          product={editingProduct}
          onClose={() => setModalOpen(false)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
