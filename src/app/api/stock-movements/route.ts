import { NextRequest, NextResponse } from "next/server";
import { stockStore, productStore } from "@/lib/store";
import type { StockMovement } from "@/lib/types";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { productId, type, quantity, memo } = body as {
    productId: string;
    type: StockMovement["type"];
    quantity: number;
    memo: string;
  };

  const products = await productStore.list();
  const product = products.find((p) => p.id === productId);
  if (!product) {
    return NextResponse.json({ ok: false, message: "商品が見つかりません" }, { status: 400 });
  }

  const movements = await stockStore.list();
  const newMovement: StockMovement = {
    id: `s${Date.now()}`,
    productId,
    productName: product.name,
    type,
    quantity,
    memo: memo || "",
    createdAt: new Date().toISOString(),
  };
  await stockStore.save([newMovement, ...movements]);

  // 在庫数に反映
  const delta = type === "in" ? quantity : type === "out" ? -quantity : quantity;
  const updatedProducts = products.map((p) =>
    p.id === productId ? { ...p, stock: Math.max(0, p.stock + delta) } : p
  );
  await productStore.save(updatedProducts);

  return NextResponse.json({ ok: true, movement: newMovement });
}
