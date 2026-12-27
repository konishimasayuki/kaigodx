"use client";

import { useSyncExternalStore } from "react";
import type { Values } from "@/lib/options";

// カート(この端末のブラウザにだけ保存する)。同じ商品でも、オーダー内容が違えば別の行にする
export type CartLine = { id: string; v: Values; n: number };
const KEY = "kouplus-cart-2";
export const MAX_QTY = 20;
const EMPTY: CartLine[] = [];
let cur: CartLine[] | null = null;
const subs = new Set<() => void>();

function read(): CartLine[] {
  if (cur) return cur;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]") as CartLine[];
    cur = v.filter((l) => typeof l.id === "string" && l.v && typeof l.v === "object" && Number.isInteger(l.n) && l.n > 0 && l.n <= MAX_QTY);
  } catch {
    cur = [];
  }
  return cur;
}
function write(c: CartLine[]) {
  cur = c;
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
  } catch {
    // 保存できない設定のブラウザでも、開いている間は使える
  }
  subs.forEach((f) => f());
}
export const lineKey = (l: Pick<CartLine, "id" | "v">) => JSON.stringify([l.id, Object.entries(l.v).sort()]);
export function setQty(key: string, n: number) {
  write(n > 0 ? read().map((l) => (lineKey(l) === key ? { ...l, n: Math.min(MAX_QTY, n) } : l)) : read().filter((l) => lineKey(l) !== key));
}
export function addLine(id: string, v: Values, n: number) {
  const key = lineKey({ id, v });
  const hit = read().find((l) => lineKey(l) === key);
  if (hit) setQty(key, hit.n + n);
  else write([...read(), { id, v, n }]);
}
export const clearCart = () => write([]);

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};
export const useCart = () => useSyncExternalStore(subscribe, read, () => EMPTY);
const never = () => () => {};
export const useReady = () => useSyncExternalStore(never, () => true, () => false);
