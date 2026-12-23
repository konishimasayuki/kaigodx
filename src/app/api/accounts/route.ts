import { NextRequest, NextResponse } from "next/server";
import { accountStore, journalStore } from "@/lib/store";
import { CATEGORIES } from "@/lib/accounting";
import type { Account } from "@/lib/types";

export async function GET() {
  return NextResponse.json({ ok: true, data: await accountStore.list() });
}

function valid(a: Partial<Account>): a is Account {
  return Boolean(a.code && a.name && a.category && CATEGORIES.includes(a.category));
}

export async function POST(req: NextRequest) {
  const a = (await req.json()) as Partial<Account>;
  if (!valid(a)) return NextResponse.json({ ok: false, message: "コード・科目名・区分を入力してください" }, { status: 400 });
  const list = await accountStore.list();
  if (list.some((x) => x.name === a.name)) return NextResponse.json({ ok: false, message: "同じ名前の科目があります" }, { status: 400 });
  const next = [...list, { code: String(a.code).slice(0, 10), name: String(a.name).slice(0, 30), category: a.category }].sort((x, y) => x.code.localeCompare(y.code));
  await accountStore.save(next);
  return NextResponse.json({ ok: true, data: next });
}

// 科目名を変えたときは、過去の仕訳の科目名も合わせて変える
export async function PUT(req: NextRequest) {
  const body = (await req.json()) as Partial<Account> & { originalName: string };
  if (!valid(body)) return NextResponse.json({ ok: false, message: "コード・科目名・区分を入力してください" }, { status: 400 });
  const list = await accountStore.list();
  if (body.name !== body.originalName && list.some((x) => x.name === body.name)) return NextResponse.json({ ok: false, message: "同じ名前の科目があります" }, { status: 400 });
  const next = list.map((x) => (x.name === body.originalName ? { code: body.code!, name: body.name!, category: body.category! } : x)).sort((x, y) => x.code.localeCompare(y.code));
  await accountStore.save(next);
  if (body.name !== body.originalName) {
    const journals = await journalStore.list();
    await journalStore.save(
      journals.map((j) => ({
        ...j,
        debitAccount: j.debitAccount === body.originalName ? body.name! : j.debitAccount,
        creditAccount: j.creditAccount === body.originalName ? body.name! : j.creditAccount,
      }))
    );
  }
  return NextResponse.json({ ok: true, data: next });
}

// 仕訳で使われている科目は消せない
export async function DELETE(req: NextRequest) {
  const { name } = (await req.json()) as { name: string };
  const journals = await journalStore.list();
  if (journals.some((j) => j.debitAccount === name || j.creditAccount === name)) {
    return NextResponse.json({ ok: false, message: "仕訳で使われている科目は削除できません" }, { status: 400 });
  }
  const list = await accountStore.list();
  const next = list.filter((x) => x.name !== name);
  await accountStore.save(next);
  return NextResponse.json({ ok: true, data: next });
}
