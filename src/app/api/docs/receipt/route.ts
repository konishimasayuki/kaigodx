import { NextRequest, NextResponse } from "next/server";
import { createDoc, findDoc } from "@/lib/billing";

// 請求書から領収書を作る(全額入金済みのとき。仕訳は入金時に作成済みなので作らない)
export async function POST(req: NextRequest) {
  const { id } = (await req.json()) as { id: string };
  const { doc } = await findDoc(id);
  if (!doc || doc.type !== "invoice") return NextResponse.json({ ok: false, message: "請求書が見つかりません" }, { status: 404 });
  if ((doc.paid ?? 0) < doc.total) return NextResponse.json({ ok: false, message: "全額の入金が済んでから領収書を作れます" }, { status: 400 });
  const last = doc.payments?.at(-1);
  const rec = await createDoc(
    "receipt",
    {
      issueDate: last?.date,
      customerName: doc.customerName,
      customerHonorific: doc.customerHonorific,
      items: doc.items,
      proviso: `${doc.subject || "お品代"}として`,
      method: last?.method || "振込",
    },
    { fromId: doc.id }
  );
  return NextResponse.json({ ok: true, data: rec });
}
