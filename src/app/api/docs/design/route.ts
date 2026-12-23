import { NextRequest, NextResponse } from "next/server";
import { docStore, settingsStore } from "@/lib/store";
import { findDoc } from "@/lib/billing";
import { cleanColor, cleanTpl } from "@/lib/templates";

// 帳票のデザインを変える。asDefault なら、同じ種類の帳票の標準にもする
export async function PUT(req: NextRequest) {
  const body = (await req.json()) as { id: string; tpl: number; color?: string; asDefault?: boolean };
  const tpl = cleanTpl(body.tpl);
  if (!tpl) return NextResponse.json({ ok: false, message: "テンプレートが正しくありません" }, { status: 400 });
  const color = cleanColor(body.color);
  const { list, doc } = await findDoc(body.id);
  if (!doc) return NextResponse.json({ ok: false, message: "帳票が見つかりません" }, { status: 404 });
  await docStore.save(list.map((d) => (d.id === doc.id ? { ...d, tpl, color } : d)));
  if (body.asDefault) {
    const s = await settingsStore.get();
    s.docs.templates = { ...s.docs.templates, [doc.type]: tpl };
    s.docs.colors = { ...s.docs.colors, [doc.type]: color };
    await settingsStore.save(s);
  }
  return NextResponse.json({ ok: true });
}
