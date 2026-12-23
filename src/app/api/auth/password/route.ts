import { NextRequest, NextResponse } from "next/server";
import { settingsStore } from "@/lib/store";

export async function POST(req: NextRequest) {
  const { current, username, password } = (await req.json()) as { current: string; username: string; password: string };
  const s = await settingsStore.get();
  if (current !== s.login.password) return NextResponse.json({ ok: false, message: "今のパスワードが違います" }, { status: 400 });
  if (!username?.trim() || !password) return NextResponse.json({ ok: false, message: "ユーザーIDと新しいパスワードを入力してください" }, { status: 400 });
  await settingsStore.save({ ...s, login: { username: username.trim().slice(0, 50), password: String(password).slice(0, 100) } });
  return NextResponse.json({ ok: true });
}
