import { NextRequest, NextResponse } from "next/server";
import { docStore, settingsStore } from "@/lib/store";
import { findDoc } from "@/lib/billing";
import { cleanColor, cleanTpl } from "@/lib/templates";
import type { BillingDoc } from "@/lib/types";

// 帳票のデザイン(テンプレート・色・社印)を、送られた項目だけ変える。asDefault なら同じ種類の帳票の標準にもする
export async function PUT(req: NextRequest) {
  const body = (await req.json()) as { id: string; tpl?: number; color?: string; showSeal?: boolean; asDefault?: boolean };
  const patch: Partial<Pick<BillingDoc, "tpl" | "color" | "showSeal">> = {};
  if (body.tpl !== undefined) {
    const tpl = cleanTpl(body.tpl);
    if (!tpl) return NextResponse.json({ ok: false, message: "テンプレートが正しくありません" }, { status: 400 });
    patch.tpl = tpl;
    patch.color = cleanColor(body.color);
  }
  if (typeof body.showSeal === "boolean") patch.showSeal = body.showSeal;

  const { list, doc } = await findDoc(body.id);
  if (!doc) return NextResponse.json({ ok: false, message: "帳票が見つかりません" }, { status: 404 });
  await docStore.save(list.map((d) => (d.id === doc.id ? { ...d, ...patch } : d)));
  if (body.asDefault) {
    const s = await settingsStore.get();
    if (patch.tpl) {
      s.docs.templates = { ...s.docs.templates, [doc.type]: patch.tpl };
      s.docs.colors = { ...s.docs.colors, [doc.type]: patch.color ?? "" };
    }
    if (patch.showSeal !== undefined) s.docs.showSeal = { ...s.docs.showSeal, [doc.type]: patch.showSeal };
    await settingsStore.save(s);
  }
  return NextResponse.json({ ok: true });
}
