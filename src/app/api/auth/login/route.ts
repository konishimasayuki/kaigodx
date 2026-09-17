import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { username, password } = await req.json();

  // デモ用の簡易認証（本番運用前に必ず差し替えてください）
  if (username === "a" && password === "a") {
    const res = NextResponse.json({ ok: true });
    res.cookies.set("kaigodx_session", "ok", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  }

  return NextResponse.json({ ok: false, message: "IDまたはパスワードが違います" }, { status: 401 });
}
