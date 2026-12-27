import { photoStore } from "@/lib/store";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b64 = /^[0-9a-f]{18}$/.test(id) ? await photoStore.get(id) : null;
  if (!b64) return new Response("Not found", { status: 404 });
  // 写真は差し替えるとURLも変わるので、長く保存させてよい
  return new Response(new Uint8Array(Buffer.from(b64, "base64")), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
}
