import { NextRequest, NextResponse } from "next/server";
import { LIMIT, LOCK_MINUTES, checkPassword, clientIp, getAuth, hasSession, makeAuth, setSession } from "@/lib/auth";
import { authStore } from "@/lib/store";

const fail = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

export async function POST(req: NextRequest) {
  if (!(await hasSession(req))) return fail("ログインし直してください", 401);
  const b = (await req.json()) as { current?: string; username?: string; password?: string };
  const username = String(b.username ?? "").trim();
  const password = String(b.password ?? "");
  const ip = `pw:${clientIp(req)}`;
  if ((await authStore.countTry(ip, LOCK_MINUTES * 60)) > LIMIT) return fail(`続けて間違えたため止めています。${LOCK_MINUTES}分ほど待ってください`, 429);
  if (!(await checkPassword(await getAuth(), String(b.current ?? "")))) return fail("今のパスワードが違います");
  await authStore.clearTry(ip);
  if (!username || username.length > 50) return fail("ユーザーIDは1〜50文字で入力してください");
  if (password.length < 8 || password.length > 200) return fail("新しいパスワードは8文字以上にしてください");
  const next = await makeAuth(username, password);
  await authStore.save(next);
  const res = NextResponse.json({ ok: true });
  setSession(res, next); // 変更した本人はログインしたまま
  return res;
}
