import type { DocItem, TaxGroup, TaxRate } from "./types";

export type ItemInput = { name: string; qty: number; unit: string; price: number; rate: TaxRate };
export type Rounding = "floor" | "round" | "ceil";

function roundBy(v: number, mode: Rounding) {
  if (mode === "ceil") return Math.ceil(v);
  if (mode === "round") return Math.round(v);
  return Math.floor(v);
}

// 外税計算。インボイス制度に合わせ、消費税は税率ごとに1回だけ端数処理する。
export function calcDoc(input: ItemInput[], rounding: Rounding = "floor") {
  const items: DocItem[] = input
    .filter((x) => x.name && x.name.trim())
    .map((x) => {
      const qty = Number(x.qty) || 0;
      const price = Number(x.price) || 0;
      const rate = ([10, 8, 0].includes(Number(x.rate)) ? Number(x.rate) : 10) as TaxRate;
      return { name: String(x.name).slice(0, 200), qty, unit: String(x.unit ?? "").slice(0, 10), price, rate, amount: Math.round(qty * price) };
    });
  const groups: TaxGroup[] = ([10, 8, 0] as TaxRate[])
    .map((rate) => {
      const base = items.filter((i) => i.rate === rate).reduce((s, i) => s + i.amount, 0);
      return { rate, base, tax: roundBy((base * rate) / 100, rounding) };
    })
    .filter((g) => g.base !== 0);
  const subtotal = groups.reduce((s, g) => s + g.base, 0);
  const tax = groups.reduce((s, g) => s + g.tax, 0);
  return { items, groups, subtotal, tax, total: subtotal + tax };
}

export const yen = (n: number) => {
  const v = Math.round(n || 0);
  return `${v < 0 ? "-" : ""}¥${Math.abs(v).toLocaleString("ja-JP")}`;
};

export function todayJST() {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
