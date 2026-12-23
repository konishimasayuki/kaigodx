// 管理画面のログイン。パスワードは元に戻せない形(scrypt)で保存し、
// ログイン中かどうかは、サーバーだけが知る鍵で署名したCookieで確かめる。
import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { authStore, type Auth } from "./store";

export const COOKIE = "kaigodx_session";
const DAYS = 7;
// はじめて使うときのログイン。リポジトリは公開なので、運用前に「設定 › ログイン設定」で必ず変える
const FIRST = { username: "z", password: "z" };

const derive = (password: string, salt: string) =>
  new Promise<Buffer>((ok, ng) => scrypt(password, salt, 32, (e, key) => (e ? ng(e) : ok(key))));
const same = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);
const newSecret = () => randomBytes(32).toString("hex");

export async function makeAuth(username: string, password: string): Promise<Auth> {
  const salt = randomBytes(16).toString("hex");
  // 鍵も毎回作り直すので、変更前にログインしていた端末はすべてログアウトになる
  return { username, salt, hash: (await derive(password, salt)).toString("hex"), secret: newSecret() };
}

export async function getAuth(): Promise<Auth> {
  const cur = await authStore.get();
  if (cur) return cur;
  // 以前の設定でIDやパスワードを自分で変えていたら引き継ぐ。初期値(a/a)のままなら新しい初期値にする
  const old = await authStore.getLegacy();
  const first = old && !(old.username === "a" && old.password === "a") ? old : FIRST;
  await authStore.create(await makeAuth(first.username, first.password));
  await authStore.dropLegacy();
  return (await authStore.get())!;
}

export async function checkPassword(auth: Auth, password: string) {
  return same(await derive(password, auth.salt), Buffer.from(auth.hash, "hex"));
}

const sign = (body: string, secret: string) => createHmac("sha256", secret).update(body).digest("base64url");

export function setSession(res: NextResponse, auth: Auth) {
  const body = `${Date.now() + DAYS * 86400_000}.${randomBytes(12).toString("base64url")}`;
  res.cookies.set(COOKIE, `${body}.${sign(body, auth.secret)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: Boolean(process.env.VERCEL),
    path: "/",
    maxAge: DAYS * 86400,
  });
}

export async function hasSession(req: NextRequest) {
  const [exp, nonce, mac, ...rest] = (req.cookies.get(COOKIE)?.value ?? "").split(".");
  if (!exp || !nonce || !mac || rest.length || !(Number(exp) > Date.now())) return false;
  const auth = await getAuth();
  return same(Buffer.from(mac), Buffer.from(sign(`${exp}.${nonce}`, auth.secret)));
}

// 続けて間違えたときは、同じ接続元からのログインをしばらく止める
export const LIMIT = 10;
export const LOCK_MINUTES = 15;
export const clientIp = (req: NextRequest) => req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
