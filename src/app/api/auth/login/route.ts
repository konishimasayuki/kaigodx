import { NextRequest, NextResponse } from "next/server";
import { settingsStore } from "@/lib/store";

export async function POST(req: NextRequest) {
  const { username, password } = await req.json();
  const s = await settingsStore.get();

  if (username === s.login.username && password === s.login.password) {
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
