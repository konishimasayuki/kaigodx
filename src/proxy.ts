import { NextRequest, NextResponse } from "next/server";
import { hasSession } from "@/lib/auth";

// ログインしていなくても開けるもの。ここに書いたもの以外は、画面もAPIもすべてログインが必要
const PUBLIC = ["/login", "/api/auth/login", "/api/auth/logout", "/favicon.ico"];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // ショップ用のドメイン(kouplus.〜 など)で開いたときは、トップを事業者のホームページにする
  if (pathname === "/" && /^(www\.)?kou-?plus/.test(req.headers.get("host") ?? "")) {
    const url = req.nextUrl.clone();
    url.pathname = "/home";
    return NextResponse.rewrite(url);
  }
  // ホームページとネットショップはだれでも見られる
  if (pathname === "/home" || pathname === "/shop" || pathname.startsWith("/shop/")) return NextResponse.next();
  if (PUBLIC.includes(pathname) || pathname.startsWith("/_next/")) return NextResponse.next();
  if (await hasSession(req)) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ ok: false, message: "ログインの期限が切れました。ログインし直してください" }, { status: 401 });
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
