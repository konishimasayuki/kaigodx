// 仕訳の消費税(金額は税込で入力し、税額は 税込×税率÷(100+税率) の切り捨て)
import type { Account, JournalEntry, JournalLine, Side, TaxCat } from "./types";
import type { Acct } from "./books";

export const TAX: Record<TaxCat, { label: string; rate: number }> = {
  S10: { label: "課税売上 10%", rate: 10 },
  S8: { label: "課税売上 8%(軽減)", rate: 8 },
  SN: { label: "非課税売上", rate: 0 },
  P10: { label: "課対仕入 10%", rate: 10 },
  P8: { label: "課対仕入 8%(軽減)", rate: 8 },
  PN: { label: "非課税仕入", rate: 0 },
};
export const SIMPLE: Record<number, [string, number]> = {
  1: ["第1種(卸売業)", 90],
  2: ["第2種(小売業)", 80],
  3: ["第3種(製造業など)", 70],
  4: ["第4種(その他)", 60],
  5: ["第5種(サービス業など)", 50],
  6: ["第6種(不動産業)", 40],
};
const NONTAX = ["受取利息", "租税公課", "減価償却費", "給料賃金", "専従者給与", "法定福利費", "利子割引料", "損害保険料", "貸倒金"];

export const taxOn = (a: Acct) => a.taxMode !== "exempt";
export const taxIn = (gross: number, cat?: TaxCat) => {
  const r = cat ? TAX[cat].rate : 0;
  return r ? Math.floor((gross * r) / (100 + r)) : 0;
};
// その科目で選べる税区分(空なら税区分なしの科目)
export function taxOptions(acc?: Account): TaxCat[] {
  if (!acc) return [];
  if (acc.category === "収益") return ["S10", "S8", "SN"];
  if (acc.category === "費用") return ["P10", "P8", "PN"];
  if (acc.section === "固定資産") return ["P10", "P8", "PN", "S10", "SN"];
  return [];
}
export function defaultTax(acc: Account | undefined, side: Side): TaxCat | undefined {
  if (!acc || NONTAX.includes(acc.name)) return undefined;
  if (acc.category === "収益") return "S10";
  if (acc.category === "費用" || (acc.section === "固定資産" && side === "debit" && acc.name !== "敷金")) return "P10";
  return undefined;
}

export type LineInput = { side: Side; account: string; sub?: string; amount: number; tax?: TaxCat; taxAmount?: number };

// 入力(税込)→ 仕訳の行。税抜経理なら税額を仮払・仮受消費税の行に分ける(簡易課税は売上だけ)
export function buildLines(input: LineInput[], a: Acct): JournalLine[] {
  return input.flatMap((x): JournalLine[] => {
    const base = { side: x.side, account: x.account, ...(x.sub ? { sub: x.sub } : {}) };
    if (!taxOn(a) || !x.tax) return [{ ...base, amount: x.amount }];
    const t = x.taxAmount ?? taxIn(x.amount, x.tax);
    const sale = x.tax.startsWith("S");
    if (a.taxMethod === "excluded" && t > 0 && (sale || a.taxMode === "standard"))
      return [
        { ...base, amount: x.amount - t, tax: x.tax, taxAmount: t, split: true },
        { side: x.side, account: sale ? "仮受消費税" : "仮払消費税", amount: t, taxLine: true },
      ];
    return [{ ...base, amount: x.amount, tax: x.tax, taxAmount: t }];
  });
}
// 仕訳の行 → 入力(税込)に戻す
export const toInput = (lines: JournalLine[]): LineInput[] =>
  lines.filter((l) => !l.taxLine).map((l) => ({ side: l.side, account: l.account, sub: l.sub, amount: l.split ? l.amount + (l.taxAmount ?? 0) : l.amount, tax: l.tax, taxAmount: l.taxAmount }));

export const TAX_CATS = Object.keys(TAX) as TaxCat[];
// 消費税の集計。返品など反対側に書いた行は差し引く
export function taxTotals(js: JournalEntry[], fromYm: string, toYm: string) {
  const g = Object.fromEntries(TAX_CATS.map((k) => [k, { net: 0, tax: 0 }])) as Record<TaxCat, { net: number; tax: number }>;
  for (const j of js) {
    const ym = j.date.slice(0, 7);
    if (ym < fromYm || ym > toYm) continue;
    for (const l of j.lines) {
      if (!l.tax || l.taxLine) continue;
      const s = (l.tax.startsWith("S") ? "credit" : "debit") === l.side ? 1 : -1;
      const t = l.taxAmount ?? 0;
      g[l.tax].net += s * (l.split ? l.amount : l.amount - t);
      g[l.tax].tax += s * t;
    }
  }
  return g;
}
