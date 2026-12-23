// 仕訳のCSV(弥生会計・マネーフォワード・freee)の読み書き
import type { JournalEntry, TaxCat } from "./types";
import { slash, type Acct } from "./books";
import { taxOn, toInput, type LineInput } from "./journalTax";

export type CsvFormat = "yayoi" | "mf" | "freee";
export type CsvEntry = { date: string; memo: string; lines: LineInput[] };

const q = (v: unknown) => {
  const s = String(v ?? "");
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const toCsv = (rows: unknown[][]) => rows.map((r) => r.map(q).join(",")).join("\r\n") + "\r\n";

// 弥生の税区分の書き方(公式の「記述形式」)。金額は税込で書く
const YAYOI: Record<TaxCat, (m: string, kind: string) => string> = {
  S10: (m, k) => `課税売上${m}${k}10%`,
  S8: (m, k) => `課税売上${m}${k}軽減8%`,
  SN: () => "非課売上",
  P10: (m) => `課対仕入${m}10%`,
  P8: (m) => `課対仕入${m}軽減8%`,
  PN: () => "非課仕入",
};
const MF: Record<TaxCat, string> = { S10: "課税売上 10%", S8: "課税売上 (軽)8%", SN: "非課税売上", P10: "課税仕入 10%", P8: "課税仕入 (軽)8%", PN: "非課税仕入" };
const FREEE: Record<TaxCat, string> = { S10: "課税売上10%", S8: "課税売上8%(軽)", SN: "非課売上", P10: "課対仕入10%", P8: "課対仕入8%(軽)", PN: "非課仕入" };

export function exportCsv(js: JournalEntry[], format: CsvFormat, a: Acct) {
  const on = taxOn(a);
  const yayoiTax = (l?: LineInput) => (on && l?.tax ? YAYOI[l.tax](a.taxMethod === "excluded" ? "内" : "込", a.taxMode === "simple" ? "一二三四五六"[a.simpleType - 1] ?? "" : "") : "対象外");
  const rows: unknown[][] = [];
  if (format === "mf")
    rows.push("取引No,取引日,借方勘定科目,借方補助科目,借方部門,借方取引先,借方税区分,借方インボイス,借方金額(円),借方税額,貸方勘定科目,貸方補助科目,貸方部門,貸方取引先,貸方税区分,貸方インボイス,貸方金額(円),貸方税額,摘要,仕訳メモ,タグ,MF仕訳タイプ,決算整理仕訳,作成日時,作成者,最終更新日時,最終更新者".split(","));
  if (format === "freee") rows.push("取引日,伝票番号,借方勘定科目,借方補助科目,借方税区分,借方金額,借方税額,貸方勘定科目,貸方補助科目,貸方税区分,貸方金額,貸方税額,摘要".split(","));
  js.forEach((j, n) => {
    const x = toInput(j.lines);
    const D = x.filter((l) => l.side === "debit");
    const C = x.filter((l) => l.side === "credit");
    const len = Math.max(D.length, C.length);
    for (let i = 0; i < len; i++) {
      const d = D[i];
      const c = C[i];
      const t = (l?: LineInput) => (on && l?.tax ? l.taxAmount ?? 0 : 0);
      if (format === "yayoi") {
        const flag = len === 1 ? "2000" : i === 0 ? "2110" : i === len - 1 ? "2101" : "2100";
        rows.push([flag, j.no, "", slash(j.date), d?.account, d?.sub, "", yayoiTax(d), d?.amount ?? 0, t(d), c?.account, c?.sub, "", yayoiTax(c), c?.amount ?? 0, t(c), j.memo, "", "", len === 1 ? 0 : 3, "", "", "", "", "no"]);
      } else if (format === "mf") {
        const tx = (l?: LineInput) => (l ? (on && l.tax ? MF[l.tax] : "対象外") : "");
        rows.push([n + 1, slash(j.date), d?.account, d?.sub, "", "", tx(d), "", d?.amount, d ? t(d) : "", c?.account, c?.sub, "", "", tx(c), "", c?.amount, c ? t(c) : "", j.memo, "", "", "", "", "", "", "", ""]);
      } else {
        const tx = (l?: LineInput) => (l ? (on && l.tax ? FREEE[l.tax] : "対象外") : "");
        rows.push([j.date, j.no, d?.account, d?.sub, tx(d), d?.amount, d ? t(d) : "", c?.account, c?.sub, tx(c), c?.amount, c ? t(c) : "", j.memo]);
      }
    }
  });
  return toCsv(rows);
}

export function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let quoted = false;
  const endRow = () => {
    row.push(cur.replace(/\r$/, ""));
    rows.push(row);
    row = [];
    cur = "";
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cur += c;
      else if (text[i + 1] === '"') {
        cur += '"';
        i++;
      } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cur);
      cur = "";
    } else if (c === "\n") endRow();
    else cur += c;
  }
  if (cur || row.length) endRow();
  return rows.filter((r) => r.some((v) => v !== ""));
}

const iso = (s = "") => {
  const t = s.trim();
  const p = (v: string) => v.padStart(2, "0");
  let m = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/.exec(t) ?? /^(\d{4})(\d{2})(\d{2})$/.exec(t);
  if (m) return `${m[1]}-${p(m[2])}-${p(m[3])}`;
  m = /^R\.?(\d{1,2})[/.](\d{1,2})[/.](\d{1,2})$/i.exec(t);
  return m ? `${2018 + Number(m[1])}-${p(m[2])}-${p(m[3])}` : "";
};
const num = (v = "") => Math.round(Number(v.replace(/[,円¥\s]/g, "")) || 0);
const catOf = (s = ""): TaxCat | undefined => {
  const k = /売上/.test(s) ? "S" : /仕入/.test(s) ? "P" : "";
  if (!k || /対象外|対外/.test(s)) return undefined;
  if (/非課/.test(s)) return `${k}N`;
  if (/軽/.test(s) && /8%/.test(s)) return `${k}8`;
  return /10%/.test(s) ? `${k}10` : undefined;
};

// 形式を見分けて、仕訳の一覧にそろえる
export function parseJournal(text: string): { format: string; entries: CsvEntry[] } {
  const rows = parseCsv(text);
  if (!rows.length) return { format: "", entries: [] };
  const H = rows[0];
  const line = (side: "debit" | "credit", account = "", sub = "", tax = "", amount = "", taxAmount = ""): LineInput[] => {
    const v = num(amount);
    if (!account || !v) return [];
    const cat = catOf(tax);
    // マイナスの金額は反対側に置き換える
    const s = v < 0 ? (side === "debit" ? "credit" : "debit") : side;
    return [{ side: s, account, sub: sub || undefined, amount: Math.abs(v), tax: cat, taxAmount: cat && num(taxAmount) ? Math.abs(num(taxAmount)) : undefined }];
  };

  if (/^2\d{3}$/.test(H[0])) {
    const entries: CsvEntry[] = [];
    let multi: CsvEntry | null = null;
    for (const r of rows) {
      const lines = [...line("debit", r[4], r[5], r[7], r[8], r[9]), ...line("credit", r[10], r[11], r[13], r[14], r[15])];
      if (r[0] === "2110") multi = { date: iso(r[3]), memo: r[16] ?? "", lines };
      else if (multi && (r[0] === "2100" || r[0] === "2101")) multi.lines.push(...lines);
      else entries.push({ date: iso(r[3]), memo: r[16] ?? "", lines });
      if (r[0] === "2101" && multi) {
        entries.push(multi);
        multi = null;
      }
    }
    return { format: "弥生会計", entries: entries.map((e) => ({ ...e, lines: e.lines.filter((l) => l.account !== "諸口") })) };
  }

  const at = (r: string[], n: string) => r[H.indexOf(n)] ?? "";
  if (H.includes("借方勘定科目") && H.includes("取引日")) {
    const mf = H.includes("取引No");
    const yen = mf ? "金額(円)" : "金額";
    const m = new Map<string, CsvEntry>();
    rows.slice(1).forEach((r, i) => {
      const no = mf ? at(r, "取引No") : at(r, "伝票番号");
      const key = no ? `${at(r, "取引日")}/${no}` : `row${i}`;
      const e = m.get(key) ?? { date: iso(at(r, "取引日")), memo: at(r, "摘要"), lines: [] };
      for (const [side, p] of [["debit", "借方"], ["credit", "貸方"]] as const) e.lines.push(...line(side, at(r, `${p}勘定科目`), at(r, `${p}補助科目`), at(r, `${p}税区分`), at(r, `${p}${yen}`), at(r, `${p}税額`)));
      m.set(key, e);
    });
    return { format: mf ? "マネーフォワード" : "freee", entries: [...m.values()] };
  }
  return { format: "", entries: [] };
}
