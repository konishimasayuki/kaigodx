"use client";

import Scaled from "./Scaled";
import DocSheet from "./DocSheet";
import { COLOR_PRESETS, TEMPLATES, tplColor } from "@/lib/templates";
import type { BillingDoc, Settings } from "@/lib/types";

type Preview = { doc: BillingDoc; company: Settings["company"]; note: string };

// テンプレートの見本を並べて選ぶ。row=横スクロール / grid=一覧
export function TemplateList({ doc, company, note, value, onPick, layout }: Preview & { value: number; onPick: (tpl: number) => void; layout: "row" | "grid" }) {
  return (
    <div className={layout === "row" ? "flex gap-3 overflow-x-auto pb-2" : "grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3"}>
      {TEMPLATES.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-pressed={value === t.id}
          onClick={() => onPick(t.id)}
          className={`text-left rounded-lg border-2 p-2 bg-white ${layout === "row" ? "w-32 shrink-0" : ""} ${value === t.id ? "border-brand ring-2 ring-brand/20" : "border-slate-200 hover:border-slate-300"}`}
        >
          <span className="block border border-slate-100 pointer-events-none" aria-hidden>
            <Scaled maxH={layout === "row" ? 130 : 200}>
              <DocSheet doc={doc} company={company} note={note} tpl={t.id} color={tplColor(t.id)} />
            </Scaled>
          </span>
          <span className="block mt-2 text-xs font-bold text-slate-700">
            {t.id}. {t.name}
          </span>
          {layout === "grid" && <span className="block text-[11px] text-slate-500 leading-snug">{t.desc}</span>}
        </button>
      ))}
    </div>
  );
}

export function ColorPicker({ tpl, value, onPick }: { tpl: number; value: string; onPick: (color: string) => void }) {
  const cur = (value || tplColor(tpl)).toLowerCase();
  return (
    <div className="flex flex-wrap items-center gap-2">
      {COLOR_PRESETS.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={`色 ${c}`}
          aria-pressed={cur === c.toLowerCase()}
          onClick={() => onPick(c)}
          className={`h-8 w-8 rounded-full border-2 border-white ${cur === c.toLowerCase() ? "ring-2 ring-brand" : "ring-1 ring-slate-200"}`}
          style={{ background: c }}
        />
      ))}
      <input type="color" aria-label="好きな色" className="h-8 w-10 rounded border border-slate-300 bg-white" value={cur} onChange={(e) => onPick(e.target.value)} />
      {value && (
        <button type="button" onClick={() => onPick("")} className="text-xs text-brand underline">
          標準の色に戻す
        </button>
      )}
    </div>
  );
}
