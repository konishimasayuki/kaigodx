import { NextRequest, NextResponse } from "next/server";
import { docStore } from "@/lib/store";
import { findDoc } from "@/lib/billing";

// 請求書の「送付済」のチェックを付け外しする
export async function PUT(req: NextRequest) {
  const { id, sent } = (await req.json()) as { id: string; sent: boolean };
  const { list, doc } = await findDoc(id);
  if (!doc || doc.type !== "invoice") return NextResponse.json({ ok: false, message: "請求書が見つかりません" }, { status: 404 });
  await docStore.save(list.map((d) => (d.id === doc.id ? { ...d, sent: sent === true } : d)));
  return NextResponse.json({ ok: true });
}
