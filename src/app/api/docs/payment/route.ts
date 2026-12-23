import { NextRequest, NextResponse } from "next/server";
import { docStore, settingsStore } from "@/lib/store";
import { addJournals, findDoc } from "@/lib/billing";
import { todayJST } from "@/lib/tax";

// 請求書に入金を記録する(入金仕訳: 普通預金 or 現金 / 売掛金)
export async function POST(req: NextRequest) {
  const { id, date, amount, method } = (await req.json()) as { id: string; date?: string; amount: number; method?: string };
  const { list, doc } = await findDoc(id);
  if (!doc || doc.type !== "invoice") return NextResponse.json({ ok: false, message: "請求書が見つかりません" }, { status: 404 });
  const amt = Math.round(Number(amount) || 0);
  if (amt <= 0) return NextResponse.json({ ok: false, message: "入金額を入力してください" }, { status: 400 });

  const s = await settingsStore.get();
  const pay = { date: date || todayJST(), amount: amt, method: method || "振込" };
  const payments = [...(doc.payments ?? []), pay];
  const paid = payments.reduce((t, p) => t + p.amount, 0);
  const status = paid >= doc.total ? "入金済み" : "一部入金";
  const journalIds = [...(doc.journalIds ?? [])];

  if (s.docs.autoJournal) {
    const debit = pay.method === "現金" ? s.accounting.cashAccount : s.accounting.depositAccount;
    const j = {
      id: `j${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
      date: pay.date,
      debitAccount: debit,
      creditAccount: s.accounting.receivableAccount,
      amount: amt,
      memo: `入金 ${doc.customerName} ${doc.no}`,
      docId: doc.id,
      createdAt: new Date().toISOString(),
    };
    await addJournals([j]);
    journalIds.push(j.id);
  }

  const updated = { ...doc, payments, paid, status, journalIds };
  await docStore.save(list.map((d) => (d.id === id ? updated : d)));
  return NextResponse.json({ ok: true, data: updated });
}
