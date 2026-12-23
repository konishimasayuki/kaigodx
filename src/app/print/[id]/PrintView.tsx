"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/components/ui";
import Scaled from "@/components/billing/Scaled";
import DocSheet from "@/components/billing/DocSheet";
import { ColorPicker, SealToggle, TemplateList } from "@/components/billing/DesignControls";
import { DOC_LABEL, designFor, tplColor } from "@/lib/templates";
import type { BillingDoc, Settings } from "@/lib/types";

type Props = { doc: BillingDoc; docs: Settings["docs"]; company: Settings["company"]; note: string; seal: string };

type Patch = { tpl?: number; color?: string; showSeal?: boolean };

export default function PrintView({ doc, docs, company, note, seal }: Props) {
  const router = useRouter();
  const first = designFor(doc, docs);
  const [tpl, setTpl] = useState(first.tpl);
  const [color, setColor] = useState(first.color === tplColor(first.tpl) ? "" : first.color);
  const [showSeal, setShowSeal] = useState(doc.showSeal ?? docs.showSeal[doc.type]);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pending = useRef<Patch>({}); // まだ保存していない変更
  const shownSeal = showSeal ? seal : "";

  async function save(asDefault: boolean) {
    clearTimeout(timer.current);
    const patch = asDefault ? { tpl, color, showSeal } : pending.current;
    pending.current = {};
    const r = await api("/api/docs/design", "PUT", { id: doc.id, ...patch, asDefault });
    setMsg(!r.ok ? r.message || "保存できませんでした" : asDefault ? `今後の${DOC_LABEL[doc.type]}の標準にしました` : "この帳票に保存しました");
  }
  function change(patch: Patch) {
    pending.current = { ...pending.current, ...patch };
    setMsg("保存中...");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => save(false), 400);
  }
  function pick(t: number, c: string) {
    setTpl(t);
    setColor(c);
    change({ tpl: t, color: c });
  }
  function close() {
    // 別タブで開いたときはタブを閉じ、閉じられないときは一覧へ戻る
    window.close();
    setTimeout(() => router.push(`/billing/${doc.type}s`), 150);
  }

  return (
    <div className="pd-screen">
      <div className="pd-bar sticky top-0 z-10 bg-slate-800 text-white">
        <div className="max-w-[794px] mx-auto flex items-center gap-2 px-3 py-2.5">
          <p className="hidden sm:block text-sm font-semibold flex-1 min-w-0 truncate">
            {DOC_LABEL[doc.type]} {doc.no}
          </p>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="flex-1 sm:flex-none whitespace-nowrap rounded-lg border border-white/40 px-3 py-2 text-sm font-semibold"
          >
            デザイン変更
          </button>
          <button type="button" onClick={() => window.print()} className="flex-1 sm:flex-none whitespace-nowrap rounded-lg bg-white text-slate-800 px-3 py-2 text-sm font-bold">
            印刷・PDF保存
          </button>
          <button type="button" onClick={close} className="whitespace-nowrap rounded-lg px-2 py-2 text-sm">
            閉じる
          </button>
        </div>
        {open && (
          <div className="bg-white text-slate-700 border-b border-slate-300">
            <div className="max-w-[794px] mx-auto px-3 py-3 space-y-3">
              <TemplateList layout="row" doc={doc} company={company} note={note} seal={shownSeal} value={tpl} onPick={(t) => pick(t, "")} />
              <ColorPicker tpl={tpl} value={color} onPick={(c) => pick(tpl, c)} />
              <SealToggle
                hasSeal={Boolean(seal)}
                checked={showSeal}
                onChange={(v) => {
                  setShowSeal(v);
                  change({ showSeal: v });
                }}
              />
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => save(true)} className="rounded-lg bg-brand text-white px-3 py-1.5 text-xs font-bold">
                  今後の{DOC_LABEL[doc.type]}もこのデザインにする
                </button>
                <span className="text-xs text-slate-500" role="status">
                  {msg}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="pd-stage">
        <Scaled>
          <DocSheet doc={doc} company={company} note={note} tpl={tpl} color={color || tplColor(tpl)} seal={shownSeal} />
        </Scaled>
      </div>
    </div>
  );
}
