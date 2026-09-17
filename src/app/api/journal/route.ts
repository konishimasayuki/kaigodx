import { NextRequest, NextResponse } from "next/server";
import { journalStore } from "@/lib/store";
import type { JournalEntry } from "@/lib/types";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { date, debitAccount, creditAccount, amount, memo } = body as {
    date: string;
    debitAccount: string;
    creditAccount: string;
    amount: number;
    memo: string;
  };

  if (!date || !debitAccount || !creditAccount || !amount) {
    return NextResponse.json({ ok: false, message: "必須項目が不足しています" }, { status: 400 });
  }

  const entries = await journalStore.list();
  const newEntry: JournalEntry = {
    id: `j${Date.now()}`,
    date,
    debitAccount,
    creditAccount,
    amount: Number(amount),
    memo: memo || "",
    createdAt: new Date().toISOString(),
  };
  await journalStore.save([newEntry, ...entries]);

  return NextResponse.json({ ok: true, entry: newEntry });
}
