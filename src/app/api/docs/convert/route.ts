import { NextRequest, NextResponse } from "next/server";
import { docStore } from "@/lib/store";
import { createDoc, findDoc } from "@/lib/billing";

// 見積書から請求書を作る
export async function POST(req: NextRequest) {
  const { id } = (await req.json()) as { id: string };
  const { doc } = await findDoc(id);
  if (!doc || doc.type !== "quote") return NextResponse.json({ ok: false, message: "見積書が見つかりません" }, { status: 404 });
  const inv = await createDoc(
    "invoice",
    {
      customerName: doc.customerName,
      customerHonorific: doc.customerHonorific,
      customerAddress: doc.customerAddress,
      subject: doc.subject,
      items: doc.items,
      note: doc.note,
    },
    { fromId: doc.id }
  );
  const list = await docStore.list();
  await docStore.save(list.map((d) => (d.id === doc.id ? { ...d, status: "受注" } : d)));
  return NextResponse.json({ ok: true, data: inv });
}
