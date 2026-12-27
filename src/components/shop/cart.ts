"use client";

import { useSyncExternalStore } from "react";

// カート(この端末のブラウザにだけ保存する)
export type Cart = Record<string, number>;
const KEY = "kouplus-cart";
export const MAX_QTY = 20;
const EMPTY: Cart = {};
let cur: Cart | null = null;
const subs = new Set<() => void>();

function read(): Cart {
  if (cur) return cur;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, unknown>;
    cur = Object.fromEntries(Object.entries(v).filter(([, n]) => Number.isInteger(n) && (n as number) > 0 && (n as number) <= MAX_QTY)) as Cart;
  } catch {
    cur = {};
  }
  return cur;
}
function write(c: Cart) {
  cur = c;
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
  } catch {
    // 保存できない設定のブラウザでも、開いている間は使える
  }
  subs.forEach((f) => f());
}
export function setQty(id: string, n: number) {
  const next = { ...read() };
  if (n > 0) next[id] = Math.min(MAX_QTY, n);
  else delete next[id];
  write(next);
}
export const addQty = (id: string, n: number) => setQty(id, (read()[id] ?? 0) + n);
export const clearCart = () => write({});

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};
export const useCart = () => useSyncExternalStore(subscribe, read, () => EMPTY);
const never = () => () => {};
export const useReady = () => useSyncExternalStore(never, () => true, () => false);
