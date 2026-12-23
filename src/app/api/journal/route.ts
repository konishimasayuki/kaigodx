import { NextRequest, NextResponse } from "next/server";
import { journalStore } from "@/lib/store";
import type { JournalEntry } from "@/lib/types";

type Body = { id?: string; date: string; debitAccount: string; creditAccount: string; amount: number; memo: string };

function check(b: Body) {
  if (!b.date || !b.debitAccount || !b.creditAccount || !Number(b.amount)) return "日付・借方・貸方・金額を入力してください";
  if (b.debitAccount === b.creditAccount) return "借方と貸方に同じ科目は使えません";
  return "";
}

export async function GET() {
  return NextResponse.json({ ok: true, data: await journalStore.list() });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Body;
  const err = check(body);
  if (err) return NextResponse.json({ ok: false, message: err }, { status: 400 });
  const entries = await journalStore.list();
  const newEntry: JournalEntry = {
    id: `j${Date.now()}`,
    date: body.date,
    debitAccount: body.debitAccount,
    creditAccount: body.creditAccount,
    amount: Math.round(Number(body.amount)),
    memo: String(body.memo || "").slice(0, 200),
    createdAt: new Date().toISOString(),
  };
  await journalStore.save([newEntry, ...entries]);
  return NextResponse.json({ ok: true, entry: newEntry });
}

export async function PUT(req: NextRequest) {
  const body = (await req.json()) as Body;
  const err = check(body);
  if (err) return NextResponse.json({ ok: false, message: err }, { status: 400 });
  const entries = await journalStore.list();
  if (!entries.some((e) => e.id === body.id)) return NextResponse.json({ ok: false, message: "仕訳が見つかりません" }, { status: 404 });
  const next = entries.map((e) =>
    e.id === body.id
      ? { ...e, date: body.date, debitAccount: body.debitAccount, creditAccount: body.creditAccount, amount: Math.round(Number(body.amount)), memo: String(body.memo || "").slice(0, 200) }
      : e
  );
  await journalStore.save(next);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const { id } = (await req.json()) as { id: string };
  const entries = await journalStore.list();
  await journalStore.save(entries.filter((e) => e.id !== id));
  return NextResponse.json({ ok: true });
}
