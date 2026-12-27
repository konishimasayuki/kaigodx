import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { photoStore } from "@/lib/store";

export async function POST(req: NextRequest) {
  const { image } = (await req.json()) as { image?: unknown };
  const m = typeof image === "string" && image.length < 700_000 ? /^data:image\/jpeg;base64,(\/9j\/[A-Za-z0-9+/]+=*)$/.exec(image) : null;
  if (!m) return NextResponse.json({ ok: false, message: "写真を読み込めませんでした" }, { status: 400 });
  const id = randomBytes(9).toString("hex");
  await photoStore.save(id, m[1]);
  return NextResponse.json({ ok: true, data: { url: `/shop/photo/${id}` } });
}
