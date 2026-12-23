import { accountStore, journalStore, settingsStore } from "./store";
import { byDate, type Acct } from "./books";
import { todayJST } from "./tax";
import type { Account, JournalEntry } from "./types";

// 会計の画面で共通に使うデータ
export type Books = { journals: JournalEntry[]; accounts: Account[]; acct: Acct; company: string; today: string };

export async function loadBooks(): Promise<Books> {
  const [journals, accounts, s] = await Promise.all([journalStore.list(), accountStore.list(), settingsStore.get()]);
  return { journals: journals.sort(byDate), accounts, acct: s.accounting, company: s.company.name, today: todayJST() };
}

export type Query = Record<string, string | string[] | undefined>;
// 画面を移るときに渡す条件(?fy=2026&from=1&to=12&account=現金&focus=仕訳ID)
export function readNav(q: Query) {
  const one = (k: string) => (typeof q[k] === "string" ? (q[k] as string) : undefined);
  const n = (k: string, lo: number, hi: number) => {
    const v = Number(one(k));
    return Number.isInteger(v) && v >= lo && v <= hi ? v : undefined;
  };
  return { fy: n("fy", 1900, 2200), from: n("from", 1, 12), to: n("to", 1, 12), account: one("account"), sub: one("sub"), focus: one("focus"), id: one("id") };
}
export type Nav = ReturnType<typeof readNav>;
