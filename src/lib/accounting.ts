import type { Account, JournalEntry } from "./types";

export const CATEGORIES: Account["category"][] = ["資産", "負債", "純資産", "収益", "費用"];

// 借方に増える区分(資産・費用)は 借方-貸方、それ以外は 貸方-借方 を残高とする
export const isDebitSide = (c: Account["category"]) => c === "資産" || c === "費用";

// 会計年度(期首月から12か月)
export function fiscalRange(year: number, startMonth: number) {
  const m = String(startMonth).padStart(2, "0");
  const from = `${year}-${m}-01`;
  const end = new Date(Date.UTC(year, startMonth - 1 + 12, 0));
  return { from, to: end.toISOString().slice(0, 10) };
}

export function currentFiscalYear(today: string, startMonth: number) {
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7));
  return m >= startMonth ? y : y - 1;
}

export function fiscalLabel(year: number, startMonth: number) {
  const r = fiscalRange(year, startMonth);
  return `${year}年度(${r.from.replace(/-/g, "/")}〜${r.to.replace(/-/g, "/")})`;
}

export function inRange(e: JournalEntry, from?: string, to?: string) {
  return (!from || e.date >= from) && (!to || e.date <= to);
}

export type BalanceRow = { account: Account; debit: number; credit: number; balance: number };

export function trialBalance(entries: JournalEntry[], accounts: Account[], from?: string, to?: string): BalanceRow[] {
  const map = new Map<string, { debit: number; credit: number }>();
  for (const e of entries) {
    if (!inRange(e, from, to)) continue;
    const d = map.get(e.debitAccount) ?? { debit: 0, credit: 0 };
    d.debit += e.amount;
    map.set(e.debitAccount, d);
    const c = map.get(e.creditAccount) ?? { debit: 0, credit: 0 };
    c.credit += e.amount;
    map.set(e.creditAccount, c);
  }
  const known = new Set(accounts.map((a) => a.name));
  // 勘定科目マスタにない科目名が仕訳にあっても落とさない(区分は費用扱い)
  const extra: Account[] = [...map.keys()].filter((n) => !known.has(n)).map((n) => ({ code: "999", name: n, category: "費用" }));
  return [...accounts, ...extra]
    .map((account) => {
      const v = map.get(account.name) ?? { debit: 0, credit: 0 };
      const balance = isDebitSide(account.category) ? v.debit - v.credit : v.credit - v.debit;
      return { account, debit: v.debit, credit: v.credit, balance };
    })
    .filter((r) => r.debit !== 0 || r.credit !== 0);
}

export function statements(rows: BalanceRow[]) {
  const sum = (c: Account["category"]) => rows.filter((r) => r.account.category === c).reduce((s, r) => s + r.balance, 0);
  const revenue = sum("収益");
  const expense = sum("費用");
  const profit = revenue - expense;
  const assets = sum("資産");
  const liabilities = sum("負債");
  const equity = sum("純資産");
  return { revenue, expense, profit, assets, liabilities, equity };
}

export type LedgerLine = JournalEntry & { side: "借方" | "貸方"; counter: string; balance: number };

export function ledger(entries: JournalEntry[], account: Account, from?: string, to?: string): { opening: number; lines: LedgerLine[] } {
  const debitSide = isDebitSide(account.category);
  const sorted = [...entries].sort((a, b) => (a.date === b.date ? a.createdAt.localeCompare(b.createdAt) : a.date.localeCompare(b.date)));
  const delta = (e: JournalEntry) => {
    const dr = e.debitAccount === account.name ? e.amount : 0;
    const cr = e.creditAccount === account.name ? e.amount : 0;
    return debitSide ? dr - cr : cr - dr;
  };
  let opening = 0;
  if (from) for (const e of sorted) if (e.date < from) opening += delta(e);
  let bal = opening;
  const lines: LedgerLine[] = [];
  for (const e of sorted) {
    if (!inRange(e, from, to)) continue;
    if (e.debitAccount !== account.name && e.creditAccount !== account.name) continue;
    bal += delta(e);
    const isDr = e.debitAccount === account.name;
    lines.push({ ...e, side: isDr ? "借方" : "貸方", counter: isDr ? e.creditAccount : e.debitAccount, balance: bal });
  }
  return { opening, lines };
}
