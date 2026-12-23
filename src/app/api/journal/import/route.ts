import { NextRequest, NextResponse } from "next/server";
import { accountStore, journalStore, settingsStore } from "@/lib/store";
import { fillAccount } from "@/lib/books";
import { buildLines } from "@/lib/journalTax";
import { cleanLines, fail, pastTerm, validDate } from "@/lib/journalServer";
import type { CsvEntry } from "@/lib/journalCsv";
import type { JournalEntry } from "@/lib/types";

// ほかの会計ソフトの仕訳を取り込む。1件でもおかしければ何も登録しない
export async function POST(req: NextRequest) {
  const body = (await req.json()) as { entries?: CsvEntry[]; createMissing?: boolean; ackPast?: boolean };
  const entries = body.entries;
  if (!Array.isArray(entries) || !entries.length || entries.length > 3000) return fail("一度に取り込めるのは1〜3,000件です");
  const [list, saved, s] = await Promise.all([journalStore.list(), accountStore.list(), settingsStore.get()]);
  const accounts = [...saved];
  const missing = new Map<string, string>();
  for (const e of entries) for (const l of e.lines ?? []) if (l.account && !accounts.some((a) => a.name === l.account) && !missing.has(l.account)) missing.set(l.account, l.side);
  if (missing.size && !body.createMissing) return fail("登録されていない勘定科目があります", 409, { error: "missing_accounts", missing: [...missing.keys()] });
  let code = Math.max(900, ...accounts.map((a) => Number(a.code) || 0)) + 1;
  for (const [name, side] of missing) accounts.push(fillAccount({ code: String(code++), name: name.slice(0, 30), category: side === "debit" ? "費用" : "収益", ...(side === "debit" ? {} : { section: "営業外収益" }) }));

  const bad: string[] = [];
  let no = Math.max(0, ...list.map((j) => j.no));
  const now = Date.now();
  const add = entries.flatMap((e, i): JournalEntry[] => {
    const lines = cleanLines(buildLines(e.lines ?? [], s.accounting), [...accounts, ...["仮払消費税", "仮受消費税"].map((name) => fillAccount({ code: "", name, category: "資産" }))]);
    if (!validDate(e.date) || typeof lines === "string") {
      bad.push(`${i + 1}件目${e.date ? `(${e.date})` : ""}: ${typeof lines === "string" ? lines : "日付が正しくありません"}`);
      return [];
    }
    return [{ id: `j${now}i${i}`, no: ++no, date: e.date, memo: String(e.memo ?? "").slice(0, 200), lines, createdAt: new Date(now + i).toISOString() }];
  });
  if (bad.length) return fail(`取り込めない仕訳があるため、何も登録していません。\n${bad.slice(0, 10).join("\n")}${bad.length > 10 ? `\nほか${bad.length - 10}件` : ""}`);
  const stop = pastTerm(add.map((j) => j.date), s.accounting, body.ackPast);
  if (stop) return stop;
  // 取り込む科目の補助科目も登録する
  for (const j of add)
    for (const l of j.lines) {
      const i = l.sub ? accounts.findIndex((a) => a.name === l.account) : -1;
      if (i >= 0 && !accounts[i].subs?.includes(l.sub!)) accounts[i] = { ...accounts[i], subs: [...(accounts[i].subs ?? []), l.sub!] };
    }
  await accountStore.save(accounts.sort((a, b) => a.code.localeCompare(b.code)));
  await journalStore.save([...add, ...list]);
  return NextResponse.json({ ok: true, data: { created: add.length, newAccounts: [...missing.keys()] } });
}
