"use client";

import { useRef, useState } from "react";
import { api } from "@/components/ui";

const MAX = 6;
// スマホの大きな写真も、長い辺1,000pxのJPEGにしてから送る
async function shrink(file: File) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff";
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c.toDataURL("image/jpeg", 0.85);
}

export default function PhotoPicker({ photos, onChange }: { photos: string[]; onChange: (p: string[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function add(files: File[]) {
    setErr("");
    setBusy(true);
    let next = photos;
    for (const f of files.slice(0, MAX - photos.length)) {
      try {
        const r = await api<{ url: string }>("/api/products/photo", "POST", { image: await shrink(f) });
        if (!r.ok) throw new Error(r.message);
        next = [...next, r.data!.url];
        onChange(next);
      } catch {
        setErr("登録できない写真がありました。JPEGかPNGの写真を選んでください");
      }
    }
    setBusy(false);
  }
  return (
    <div>
      <p className="text-xs font-medium text-slate-500 mb-1">写真(1枚目が一覧に出ます。{MAX}枚まで)</p>
      <div className="flex flex-wrap gap-2">
        {photos.map((p, i) => (
          <div key={p} className="w-20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p} alt={`写真${i + 1}`} className="h-20 w-20 rounded-lg object-cover border border-slate-200" />
            <div className="flex justify-between text-xs">
              {i > 0 ? (
                <button type="button" className="py-1 text-brand" onClick={() => onChange([p, ...photos.filter((x) => x !== p)])}>
                  先頭へ
                </button>
              ) : (
                <span className="py-1 text-slate-500">1枚目</span>
              )}
              <button type="button" className="py-1 text-red-500" onClick={() => onChange(photos.filter((x) => x !== p))}>
                外す
              </button>
            </div>
          </div>
        ))}
        {photos.length < MAX && (
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className="h-20 w-20 rounded-lg border-2 border-dashed border-slate-300 text-xs text-slate-600">
            {busy ? "登録中..." : "+ 写真を追加"}
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        multiple
        accept="image/jpeg,image/png"
        className="hidden"
        aria-label="商品の写真"
        onChange={(e) => {
          const f = [...(e.target.files ?? [])];
          e.target.value = "";
          if (f.length) add(f);
        }}
      />
      {err && <p className="text-sm text-red-500 mt-1">{err}</p>}
      {!photos.length && <p className="text-xs text-slate-500 mt-1">写真を1枚以上入れると、ネットショップに表示されます。</p>}
    </div>
  );
}
