// 仕訳の登録・修正で共通の確認(サーバー側)
import { NextResponse } from "next/server";
import { fyOf, fyLabel, type Acct } from "./books";
import { todayJST } from "./tax";
import { TAX_CATS } from "./journalTax";
import type { Account, JournalLine, TaxCat } from "./types";

export const fail = (message: string, status = 400, extra: object = {}) => NextResponse.json({ ok: false, message, ...extra }, { status });

export const validDate = (d: unknown): d is string => {
  if (typeof d !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const t = new Date(`${d}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d;
};

// 行を整える。問題があれば理由の文を返す
export function cleanLines(input: unknown, accounts: Account[]): JournalLine[] | string {
  if (!Array.isArray(input)) return "明細がありません";
  const names = new Set(accounts.map((a) => a.name));
  const lines: JournalLine[] = [];
  for (const l of input as Partial<JournalLine>[]) {
    const amount = Number(l.amount);
    if (l.side !== "debit" && l.side !== "credit") return "借方・貸方が正しくありません";
    if (!l.account || !names.has(l.account)) return `勘定科目「${l.account ?? ""}」が見つかりません`;
    if (!Number.isSafeInteger(amount) || amount <= 0) return "金額は1円以上の整数で入力してください";
    const tax = TAX_CATS.includes(l.tax as TaxCat) ? (l.tax as TaxCat) : undefined;
    lines.push({
      side: l.side,
      account: l.account,
      amount,
      ...(l.sub ? { sub: String(l.sub).slice(0, 30) } : {}),
      ...(tax ? { tax, taxAmount: Math.max(0, Math.round(Number(l.taxAmount) || 0)) } : {}),
      ...(l.split ? { split: true } : {}),
      ...(l.taxLine ? { taxLine: true } : {}),
    });
  }
  const sum = (s: string) => lines.reduce((t, l) => t + (l.side === s ? l.amount : 0), 0);
  if (!sum("debit") || !sum("credit")) return "借方と貸方の両方を入力してください";
  if (sum("debit") !== sum("credit")) return `借方と貸方の合計が一致していません(借方 ${sum("debit").toLocaleString()} / 貸方 ${sum("credit").toLocaleString()})`;
  if (lines.length === 2 && lines[0].account === lines[1].account && lines[0].sub === lines[1].sub) return "借方と貸方に同じ科目は使えません";
  return lines;
}

// 今の期より前の仕訳を触るときは、確認(ackPast)が済むまで止める
export function pastTerm(dates: string[], a: Acct, ack?: boolean) {
  if (ack) return null;
  const sm = a.fiscalStartMonth;
  const cur = fyOf(todayJST(), sm);
  const past = [...new Set(dates.map((d) => fyOf(d, sm)).filter((fy) => fy < cur))].sort();
  if (!past.length) return null;
  return fail(`前の期(${past.map((fy) => fyLabel(fy, a)).join("、")})の仕訳です。変えると、今の期の繰越残高も変わります。`, 409, { error: "past_period" });
}
