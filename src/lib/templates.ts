import type { BillingDoc, DocType, Settings } from "./types";

export const DOC_LABEL: Record<DocType, string> = { quote: "見積書", invoice: "請求書", receipt: "領収書" };

// 帳票テンプレート(ZENOと同じ10種類)。見た目は src/app/doc-sheet.css の .pd-t1〜.pd-t10
export const TEMPLATES: { id: number; name: string; desc: string; color: string }[] = [
  { id: 1, name: "標準", desc: "黒い罫線のいちばん一般的な形", color: "#111111" },
  { id: 2, name: "シンプル", desc: "罫線を減らしてすっきり", color: "#333333" },
  { id: 3, name: "カラー帯", desc: "色の帯の見出しで、きりっと", color: "#1D4ED8" },
  { id: 4, name: "格調(明朝)", desc: "明朝体と二重線。銀行や役所向け", color: "#111111" },
  { id: 5, name: "モダン", desc: "大きな見出しと縞の明細", color: "#0F766E" },
  { id: 6, name: "トップライン", desc: "上に色の線。罫線は薄く上品", color: "#B45309" },
  { id: 7, name: "サイドバー", desc: "左に太い色の帯で目立つ", color: "#7C3AED" },
  { id: 8, name: "丸枠見出し", desc: "見出しを丸い枠で。やさしい印象", color: "#BE185D" },
  { id: 9, name: "淡色ヘッダー", desc: "上部をうすい色で明るく", color: "#0369A1" },
  { id: 10, name: "コンパクト", desc: "文字小さめ。明細が多いとき", color: "#374151" },
];

export const COLOR_PRESETS = ["#111111", "#1D4ED8", "#0369A1", "#0F766E", "#15803D", "#B45309", "#B91C1C", "#BE185D", "#7C3AED", "#374151"];

const isColor = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v);
export const cleanColor = (v: unknown) => (isColor(v) ? v : "");
export const cleanTpl = (v: unknown): number | undefined => TEMPLATES.find((t) => t.id === Number(v))?.id;

export const tplColor = (tpl: number) => (TEMPLATES.find((t) => t.id === tpl) ?? TEMPLATES[0]).color;

// 帳票ごとの指定 → 帳票設定 → テンプレートの標準の色 の順で決める
export function designFor(doc: Pick<BillingDoc, "type" | "tpl" | "color">, docs: Settings["docs"]) {
  if (doc.tpl) return { tpl: doc.tpl, color: doc.color || tplColor(doc.tpl) };
  const tpl = docs.templates[doc.type];
  return { tpl, color: docs.colors[doc.type] || tplColor(tpl) };
}
