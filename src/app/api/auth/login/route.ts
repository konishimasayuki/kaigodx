import { NextRequest, NextResponse } from "next/server";
import { LIMIT, LOCK_MINUTES, checkPassword, clientIp, getAuth, setSession } from "@/lib/auth";
import { authStore } from "@/lib/store";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { username?: unknown; password?: unknown } | null;
  const username = String(body?.username ?? "").trim();
  const password = String(body?.password ?? "").slice(0, 200);
  const ip = clientIp(req);
  // 先に1回分数えてから確かめる(同時に大量に送っても上限を超えられないように)
  const tries = await authStore.countTry(ip, LOCK_MINUTES * 60);
  if (tries > LIMIT) return NextResponse.json({ ok: false, message: `続けて間違えたため、ログインを止めています。${LOCK_MINUTES}分ほど待ってからやり直してください` }, { status: 429 });
  const auth = await getAuth();
  const passwordOk = await checkPassword(auth, password);
  if (username !== auth.username || !passwordOk) return NextResponse.json({ ok: false, message: "IDまたはパスワードが違います" }, { status: 401 });
  await authStore.clearTry(ip);
  const res = NextResponse.json({ ok: true });
  setSession(res, auth);
  return res;
}
