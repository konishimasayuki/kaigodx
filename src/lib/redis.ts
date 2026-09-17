import { Redis } from "@upstash/redis";

// UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN は
// Vercelの環境変数、またはローカルの .env.local に設定してください。
const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;

export const redisEnabled = Boolean(url && token);

// 環境変数が未設定でもビルド・起動時に落ちないよう、ダミー値でフォールバックする。
// 実際の読み書きは redisEnabled を見て呼び出し側でガードすること。
export const redis = new Redis({
  url: url || "https://placeholder.upstash.io",
  token: token || "placeholder",
});
