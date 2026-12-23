import { NextRequest, NextResponse } from "next/server";
import { docStore, journalStore, settingsStore } from "@/lib/store";
import { applyInput, createDoc, findDoc, removeJournals, type DocInput } from "@/lib/billing";
import type { DocType } from "@/lib/types";

const TYPES: DocType[] = ["quote", "invoice", "receipt"];

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type");
  let list = await docStore.list();
  if (type) list = list.filter((d) => d.type === type);
  return NextResponse.json({ ok: true, data: list });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as DocInput & { type: DocType };
  if (!TYPES.includes(body.type)) return NextResponse.json({ ok: false, message: "帳票の種類が不正です" }, { status: 400 });
  if (!body.customerName) return NextResponse.json({ ok: false, message: "宛名を入力してください" }, { status: 400 });
  if (!body.items?.some((i) => i.name?.trim())) return NextResponse.json({ ok: false, message: "明細を1行以上入力してください" }, { status: 400 });
  const doc = await createDoc(body.type, body);
  return NextResponse.json({ ok: true, data: doc });
}

export async function PUT(req: NextRequest) {
  const body = (await req.json()) as DocInput & { id: string };
  const { list, doc } = await findDoc(body.id);
  if (!doc) return NextResponse.json({ ok: false, message: "帳票が見つかりません" }, { status: 404 });
  const s = await settingsStore.get();
  const updated = applyInput(doc, body, s);
  // 自動で作った売上仕訳(貸方が売上の科目)の金額・日付を帳票に合わせる。入金仕訳はそのまま
  if (updated.journalIds?.length) {
    const ids = new Set(updated.journalIds);
    const journals = await journalStore.list();
    const cash = s.accounting.cashAccount;
    const deposit = s.accounting.depositAccount;
    await journalStore.save(
      journals.map((j) => {
        if (!ids.has(j.id) || j.creditAccount !== s.accounting.salesAccount) return j;
        // 単独の領収書は支払方法の変更も反映
        const debitAccount = updated.type === "receipt" ? (updated.method === "現金" ? cash : deposit) : j.debitAccount;
        return { ...j, debitAccount, amount: updated.total, date: updated.issueDate, memo: `${updated.customerName} ${updated.no}` };
      })
    );
  }
  await docStore.save(list.map((d) => (d.id === doc.id ? updated : d)));
  return NextResponse.json({ ok: true, data: updated });
}

export async function DELETE(req: NextRequest) {
  const { id } = (await req.json()) as { id: string };
  const { list, doc } = await findDoc(id);
  if (!doc) return NextResponse.json({ ok: false, message: "帳票が見つかりません" }, { status: 404 });
  await removeJournals(doc.journalIds ?? []);
  await docStore.save(list.filter((d) => d.id !== id));
  return NextResponse.json({ ok: true });
}
