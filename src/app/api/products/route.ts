import { NextRequest, NextResponse } from "next/server";
import { productStore } from "@/lib/store";
import type { Product } from "@/lib/types";

const cleanPhotos = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && /^\/shop\/(img|photo)\/[\w-]+(\.jpg)?$/.test(x)).slice(0, 6) : []);

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, category, price, stock, sku, description, notes, photos, madeToOrder } = body as Partial<Product>;

  if (!name || !category || price === undefined || stock === undefined) {
    return NextResponse.json({ ok: false, message: "必須項目が不足しています" }, { status: 400 });
  }

  const products = await productStore.list();
  const newProduct: Product = {
    id: `p${Date.now()}`,
    name,
    category,
    price: Number(price),
    stock: Number(stock),
    sku: sku || "",
    description: description || "",
    notes: notes || "",
    photos: cleanPhotos(photos),
    madeToOrder: madeToOrder === true,
    createdAt: new Date().toISOString(),
  };
  await productStore.save([newProduct, ...products]);

  return NextResponse.json({ ok: true, product: newProduct });
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const { id, name, category, price, stock, sku, description, notes, photos, madeToOrder } = body as Partial<Product> & { id: string };

  if (!id) {
    return NextResponse.json({ ok: false, message: "商品IDが必要です" }, { status: 400 });
  }

  const products = await productStore.list();
  const idx = products.findIndex((p) => p.id === id);
  if (idx === -1) {
    return NextResponse.json({ ok: false, message: "商品が見つかりません" }, { status: 404 });
  }

  const updated: Product = {
    ...products[idx],
    ...(name !== undefined ? { name } : {}),
    ...(category !== undefined ? { category } : {}),
    ...(price !== undefined ? { price: Number(price) } : {}),
    ...(stock !== undefined ? { stock: Number(stock) } : {}),
    ...(sku !== undefined ? { sku } : {}),
    ...(description !== undefined ? { description } : {}),
    ...(notes !== undefined ? { notes } : {}),
    ...(photos !== undefined ? { photos: cleanPhotos(photos) } : {}),
    ...(madeToOrder !== undefined ? { madeToOrder: madeToOrder === true } : {}),
  };
  products[idx] = updated;
  await productStore.save(products);

  return NextResponse.json({ ok: true, product: updated });
}

export async function DELETE(req: NextRequest) {
  const { id } = (await req.json()) as { id: string };
  if (!id) {
    return NextResponse.json({ ok: false, message: "商品IDが必要です" }, { status: 400 });
  }
  const products = await productStore.list();
  const filtered = products.filter((p) => p.id !== id);
  await productStore.save(filtered);
  return NextResponse.json({ ok: true });
}
