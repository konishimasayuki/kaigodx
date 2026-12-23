import { NextRequest, NextResponse } from "next/server";
import { sealStore } from "@/lib/store";

const MAX = 700_000; // Upstashの1回の上限(1MB)に収める

export async function PUT(req: NextRequest) {
  const { image } = (await req.json()) as { image?: unknown };
  // 画面側でPNGに変換してから送るので、PNG以外は受け付けない
  if (typeof image !== "string" || !/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(image))
    return NextResponse.json({ ok: false, message: "画像を読み込めませんでした" }, { status: 400 });
  if (image.length > MAX) return NextResponse.json({ ok: false, message: "画像が大きすぎます" }, { status: 400 });
  await sealStore.save(image);
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  await sealStore.save("");
  return NextResponse.json({ ok: true });
}
