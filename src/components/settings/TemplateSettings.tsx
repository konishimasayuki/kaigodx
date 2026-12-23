"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, api } from "@/components/ui";
import Scaled from "@/components/billing/Scaled";
import DocSheet from "@/components/billing/DocSheet";
import { ColorPicker, SealToggle, TemplateList } from "@/components/billing/DesignControls";
import { DOC_LABEL, tplColor } from "@/lib/templates";
import { calcDoc } from "@/lib/tax";
import type { BillingDoc, DocType, Settings } from "@/lib/types";

const TYPES: DocType[] = ["quote", "invoice", "receipt"];

function sample(type: DocType): BillingDoc {
  const items =
    type === "receipt"
      ? [{ name: "オンライン介護相談", qty: 1, unit: "回", price: 1819, rate: 10 as const }]
      : [
          { name: "食事エプロン ポケット付 ジュニア", qty: 10, unit: "枚", price: 3000, rate: 10 as const },
          { name: "自助具 スプーン・フォークセット", qty: 10, unit: "組", price: 1800, rate: 10 as const },
          { name: "とろみ調整食品 500g", qty: 6, unit: "袋", price: 1938, rate: 8 as const },
        ];
  return {
    id: "sample",
    type,
    no: { quote: "Q-2026-0001", invoice: "INV-2026-0001", receipt: "R-2026-0001" }[type],
    issueDate: "2026-12-01",
    dueDate: type === "receipt" ? "" : "2026-12-31",
    customerName: type === "receipt" ? "見本 太郎" : "株式会社サンプル",
    customerHonorific: type === "receipt" ? "様" : "御中",
    customerAddress: "",
    subject: type === "receipt" ? "" : "介護用品 納品分",
    ...calcDoc(items, "floor"),
    note: "",
    status: "",
    proviso: "オンライン介護相談料として",
    method: "現金",
    createdAt: "",
  };
}

export default function TemplateSettings({ docs, company, seal }: { docs: Settings["docs"]; company: Settings["company"]; seal: string }) {
  const router = useRouter();
  const [type, setType] = useState<DocType>("invoice");
  const [templates, setTemplates] = useState(docs.templates);
  const [colors, setColors] = useState(docs.colors);
  const [showSeal, setShowSeal] = useState(docs.showSeal);
  const [msg, setMsg] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // 選んだらそのまま保存
  function update(tpl: number, color: string, withSeal = showSeal[type]) {
    const t = { ...templates, [type]: tpl };
    const c = { ...colors, [type]: color };
    setTemplates(t);
    setColors(c);
    const s = { ...showSeal, [type]: withSeal };
    setShowSeal(s);
    setMsg("保存中...");
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const r = await api("/api/settings", "PUT", { docs: { templates: t, colors: c, showSeal: s } });
      setMsg(r.ok ? "保存しました" : r.message || "保存できませんでした");
      router.refresh();
    }, 400);
  }

  const doc = sample(type);
  const note = { quote: docs.noteQuote, invoice: docs.noteInvoice, receipt: docs.noteReceipt }[type];
  const tpl = templates[type];
  const shownSeal = showSeal[type] ? seal : "";

  return (
    <Card className="p-5 mb-6">
      <div className="flex items-baseline justify-between gap-3 mb-3">
        <h2 className="text-sm font-bold text-slate-700">テンプレート(10種類)</h2>
        <span className="text-xs text-slate-500" role="status">
          {msg || "選ぶとそのまま保存されます"}
        </span>
      </div>
      <div className="flex gap-1 mb-4">
        {TYPES.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={type === t}
            onClick={() => setType(t)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium border ${type === t ? "bg-brand text-white border-brand" : "bg-white text-slate-600 border-slate-200"}`}
          >
            {DOC_LABEL[t]}
          </button>
        ))}
      </div>
      <TemplateList layout="grid" doc={doc} company={company} note={note} seal={shownSeal} value={tpl} onPick={(id) => update(id, "")} />
      <p className="text-xs font-medium text-slate-500 mt-5 mb-2">{DOC_LABEL[type]}の色</p>
      <ColorPicker tpl={tpl} value={colors[type]} onPick={(c) => update(tpl, c)} />
      <p className="text-xs font-medium text-slate-500 mt-5 mb-2">{DOC_LABEL[type]}の社印</p>
      <SealToggle hasSeal={Boolean(seal)} checked={showSeal[type]} onChange={(v) => update(tpl, colors[type], v)} />
      <p className="text-xs font-medium text-slate-500 mt-5 mb-2">{DOC_LABEL[type]}のプレビュー</p>
      <div className="max-w-[560px] border border-slate-200">
        <Scaled>
          <DocSheet doc={doc} company={company} note={note} tpl={tpl} color={colors[type] || tplColor(tpl)} seal={shownSeal} />
        </Scaled>
      </div>
    </Card>
  );
}
