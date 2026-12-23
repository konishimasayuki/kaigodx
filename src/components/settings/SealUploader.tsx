"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, Button, api } from "@/components/ui";
import { makeSeal } from "@/lib/sealImage";

export default function SealUploader({ saved }: { saved: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [current, setCurrent] = useState(saved);
  const [file, setFile] = useState<File | null>(null);
  const [draft, setDraft] = useState("");
  const [removeBg, setRemoveBg] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function prepare(f: File, bg: boolean) {
    setFile(f);
    setRemoveBg(bg);
    setBusy(true);
    setMsg(null);
    try {
      setDraft(await makeSeal(f, bg));
    } catch (e) {
      setDraft("");
      const own = e instanceof Error && e.message.startsWith("印影");
      setMsg({ ok: false, text: own ? (e as Error).message : "この画像は読み込めませんでした。JPEGかPNGを選んでください" });
    }
    setBusy(false);
  }
  function reset() {
    setFile(null);
    setDraft("");
  }
  async function save() {
    setBusy(true);
    const r = await api("/api/settings/seal", "PUT", { image: draft });
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.message || "保存できませんでした" });
    setCurrent(draft);
    reset();
    setMsg({ ok: true, text: "社印を保存しました" });
    router.refresh();
  }
  async function remove() {
    setBusy(true);
    const r = await api("/api/settings/seal", "DELETE");
    setBusy(false);
    setConfirming(false);
    if (!r.ok) return setMsg({ ok: false, text: r.message || "削除できませんでした" });
    setCurrent("");
    setMsg({ ok: true, text: "社印を削除しました" });
    router.refresh();
  }

  const shown = draft || current;
  return (
    <Card className="p-5 mb-6">
      <h2 className="text-sm font-bold text-slate-700 mb-1">社印</h2>
      <p className="text-xs text-slate-500 mb-4">白い紙に押した印影を、真上から大きめに撮った写真で登録できます(JPEG・PNG)。</p>
      <div className="flex flex-col sm:flex-row gap-5">
        <div className="h-36 w-36 shrink-0 rounded-lg border border-slate-200 bg-white flex items-center justify-center p-3">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt={draft ? "保存前の社印" : "登録中の社印"} className="max-h-full max-w-full object-contain" />
          ) : (
            <span className="text-xs text-slate-400">未登録</span>
          )}
        </div>
        <div className="space-y-3">
          <input
            ref={input}
            type="file"
            accept="image/png,image/jpeg"
            className="hidden"
            aria-label="社印の画像"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) prepare(f, true);
            }}
          />
          {file && (
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" className="h-5 w-5" checked={removeBg} disabled={busy} onChange={(e) => prepare(file, e.target.checked)} />
              紙の背景を消して、余白を切り取る
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            {file ? (
              <>
                <Button type="button" onClick={save} disabled={busy || !draft}>
                  {busy ? "処理中..." : "この社印を保存"}
                </Button>
                <Button type="button" variant="secondary" onClick={() => input.current?.click()} disabled={busy}>
                  選び直す
                </Button>
                <Button type="button" variant="ghost" onClick={reset} disabled={busy}>
                  やめる
                </Button>
              </>
            ) : confirming ? (
              <>
                <Button type="button" variant="danger" onClick={remove} disabled={busy}>
                  本当に削除する
                </Button>
                <Button type="button" variant="secondary" onClick={() => setConfirming(false)}>
                  やめる
                </Button>
              </>
            ) : (
              <>
                <Button type="button" onClick={() => input.current?.click()}>
                  {current ? "画像を差し替える" : "画像を選ぶ"}
                </Button>
                {current && (
                  <Button type="button" variant="danger" onClick={() => setConfirming(true)}>
                    削除
                  </Button>
                )}
              </>
            )}
          </div>
          {msg && (
            <p role="status" className={`text-sm ${msg.ok ? "text-emerald-600" : "text-red-500"}`}>
              {msg.text}
            </p>
          )}
          <p className="text-xs text-slate-500">入れる・入れないは「帳票設定」と、各帳票の「デザイン変更」で切り替えられます。</p>
        </div>
      </div>
    </Card>
  );
}
