"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AcctInput, { acctLabel, resolveAcct } from "./AcctInput";
import { TitleBar, sendJournal, useAsk } from "./bits";
import { fyOf, nf, slash } from "@/lib/books";
import { TAX, buildLines, defaultTax, taxIn, taxOn, taxOptions, toInput, type LineInput } from "@/lib/journalTax";
import type { Books } from "@/lib/loadBooks";
import type { JournalEntry, Side, TaxCat } from "@/lib/types";

// tax: undefined=科目に合わせて自動 / "OUT"=対象外
type Cell = { txt: string; amt: string; sub: string; tax?: TaxCat | "OUT"; taxAmount?: number };
type Row = { debit: Cell; credit: Cell };
const cell = (): Cell => ({ txt: "", amt: "", sub: "" });
const blank = (): Row => ({ debit: cell(), credit: cell() });
const noop = () => () => {};
const SIDES: Side[] = ["debit", "credit"];
const NAME = { debit: "借方", credit: "貸方" };

// 仕訳入力(新規・詳細の修正)。複合仕訳・補助科目・税区分に対応
export default function Entry({ b, entry }: { b: Books; entry?: JournalEntry }) {
  const router = useRouter();
  const on = taxOn(b.acct);
  // 画面の準備が終わる前に打った文字が消えないよう、終わるまで入力欄を止めておく
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const [date, setDate] = useState(entry?.date ?? b.today);
  const [memo, setMemo] = useState(entry?.memo ?? "");
  const [rows, setRows] = useState<Row[]>(() => {
    if (!entry) return [blank()];
    const x = toInput(entry.lines);
    const by = SIDES.map((s) => x.filter((l) => l.side === s));
    const c = (l?: LineInput): Cell => {
      if (!l) return cell();
      const a = b.accounts.find((v) => v.name === l.account);
      return { txt: a ? acctLabel(a) : l.account, amt: String(l.amount), sub: l.sub ?? "", tax: l.tax ?? "OUT", taxAmount: l.taxAmount };
    };
    return Array.from({ length: Math.max(by[0].length, by[1].length) }, (_, i) => ({ debit: c(by[0][i]), credit: c(by[1][i]) }));
  });
  const [round, setRound] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<JournalEntry[]>([]);
  const [ask, dialog] = useAsk();

  const set = (i: number, s: Side, p: Partial<Cell>) => setRows((x) => x.map((r, k) => (k === i ? { ...r, [s]: { ...r[s], ...p } } : r)));
  const setAmt = (i: number, s: Side, v: string) => {
    const amt = v.normalize("NFKC").replace(/[^0-9]/g, "").slice(0, 12);
    // 1行だけの仕訳は、反対側にも同じ金額を入れる
    if (rows.length === 1) setRows(([r]) => [{ debit: { ...r.debit, amt, taxAmount: undefined }, credit: { ...r.credit, amt, taxAmount: undefined } }]);
    else set(i, s, { amt, taxAmount: undefined });
  };
  const taxOf = (c: Cell, s: Side): TaxCat | undefined => {
    if (!on) return undefined;
    if (c.tax) return c.tax === "OUT" ? undefined : c.tax;
    return defaultTax(resolveAcct(b.accounts, c.txt), s);
  };

  const input: LineInput[] = [];
  let problem = "";
  rows.forEach((r, i) =>
    SIDES.forEach((s) => {
      const c = r[s];
      if (!c.txt.trim() && !c.amt) return;
      const a = resolveAcct(b.accounts, c.txt);
      if (!a) problem ||= `${i + 1}行目の${NAME[s]}の勘定科目を確認してください`;
      else if (!Number(c.amt)) problem ||= `${i + 1}行目の${NAME[s]}の金額を入れてください`;
      else input.push({ side: s, account: a.name, sub: c.sub || undefined, amount: Number(c.amt), tax: taxOf(c, s), taxAmount: c.taxAmount });
    })
  );
  const total = (s: Side) => rows.reduce((t, r) => t + (Number(r[s].amt) || 0), 0);
  const [dr, cr] = SIDES.map(total);
  const ok = dr === cr && dr > 0 && !problem;

  async function save() {
    if (busy) return;
    if (!ok) return setErr(problem || (dr || cr ? "借方と貸方の合計が一致していません" : "金額を入れてください"));
    setErr("");
    setBusy(true);
    const r = await sendJournal(entry ? "PUT" : "POST", { id: entry?.id, date, memo, lines: buildLines(input, b.acct) }, ask);
    setBusy(false);
    if (r.cancelled) return;
    if (!r.ok) return setErr(r.message ?? "登録できませんでした");
    if (entry) return router.push(`/accounting/journal?fy=${fyOf(date, b.acct.fiscalStartMonth)}&focus=${entry.id}`);
    setDone((x) => [r.data!, ...x].slice(0, 10));
    setRows([blank()]);
    setMemo("");
    setRound((n) => n + 1); // 科目の欄にカーソルを戻す
    router.refresh();
  }

  const side = (r: Row, i: number, s: Side) => {
    const c = r[s];
    const a = resolveAcct(b.accounts, c.txt);
    const opts = on ? taxOptions(a) : [];
    const tax = taxOf(c, s);
    const t = c.taxAmount ?? taxIn(Number(c.amt) || 0, tax);
    const subs = [...new Set([...(a?.subs ?? []), ...(c.sub ? [c.sub] : [])])];
    return (
      <div className="ye-side" key={s}>
        <AcctInput
          key={`${round}${ready}`}
          id={`e${i}-${s}`}
          label={`${i + 1}行目の${NAME[s]}科目`}
          placeholder={`${NAME[s]}の科目`}
          accounts={b.accounts}
          value={c.txt}
          autoFocus={i === 0 && s === "debit" && (round > 0 || !entry)}
          onChange={(txt) => set(i, s, resolveAcct(b.accounts, txt)?.name === a?.name ? { txt } : { txt, tax: undefined, taxAmount: undefined, sub: "" })}
        />
        <input className="ye-in num" inputMode="numeric" aria-label={`${i + 1}行目の${NAME[s]}金額`} placeholder="金額" value={c.amt ? nf(Number(c.amt)) : ""} onChange={(e) => setAmt(i, s, e.target.value)} />
        {subs.length > 0 && (
          <select className="ye-in wide" aria-label="補助科目" value={c.sub} onChange={(e) => set(i, s, { sub: e.target.value })}>
            <option value="">補助科目なし</option>
            {subs.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        )}
        {opts.length > 0 && (
          <div className="wide">
            <select className="ye-in" aria-label="税区分" value={tax ?? "OUT"} onChange={(e) => set(i, s, { tax: e.target.value as TaxCat | "OUT", taxAmount: undefined })}>
              <option value="OUT">対象外</option>
              {opts.map((o) => (
                <option key={o} value={o}>
                  {TAX[o].label}
                </option>
              ))}
            </select>
            {t > 0 && <small>うち消費税 {nf(t)}円</small>}
          </div>
        )}
      </div>
    );
  };

  const text = (j: JournalEntry, s: Side) => j.lines.filter((l) => l.side === s).map((l) => `${l.account} ${nf(l.amount)}`).join("、");
  return (
    <div className="yz">
      <TitleBar title={entry ? `仕訳の修正(伝票No ${entry.no})` : "仕訳入力"} />
      {entry?.docId && <p className="yz-hint">請求書・領収書から自動で作った仕訳です。帳票の金額を直すと、この仕訳も作り直されます。</p>}
      <form
        className="yz"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <fieldset className="yz" disabled={!ready}>
        <div className="yz-bar">
          <label className="yz-sel">
            <span>日付</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="yz-sel grow">
            <span>摘要</span>
            <input value={memo} maxLength={200} placeholder="例: 商品仕入(掛)" onChange={(e) => setMemo(e.target.value)} />
          </label>
        </div>
        <div className="ye-grid">
          <div className="ye-row head">
            <span>借方</span>
            <span>貸方</span>
          </div>
          {rows.map((r, i) => (
            <div className="ye-row" key={i}>
              {SIDES.map((s) => side(r, i, s))}
              {rows.length > 1 && (
                <button type="button" className="yz-btn" aria-label={`${i + 1}行目を削除`} onClick={() => setRows((x) => x.filter((_, k) => k !== i))}>
                  ×
                </button>
              )}
            </div>
          ))}
          <button type="button" className="yz-btn" onClick={() => setRows((x) => [...x, blank()])}>
            + 行を追加(複合仕訳)
          </button>
        </div>
        <p className="yz-hint">科目は、漢字・ひらがな・ローマ字・コードのどれでも探せます(例: 消耗品費 → しょう / shou / 550)。</p>
        <p className={`ye-bal${ok ? " ok" : dr || cr ? " ng" : ""}`}>
          借方計 <b>{nf(dr)}</b> 貸方計 <b>{nf(cr)}</b> {dr !== cr ? `差額 ${nf(Math.abs(dr - cr))}` : dr > 0 ? "貸借一致" : ""}
        </p>
        {err && (
          <p className="yz-err" role="alert">
            {err}
          </p>
        )}
        <div className="yz-bar">
          <button type="submit" className="yz-btn on big" disabled={busy}>
            {busy ? "保存中..." : entry ? "修正を保存" : "登録(Enter)"}
          </button>
          <Link className="yz-btn big" href="/accounting/journal">
            仕訳日記帳へ
          </Link>
        </div>
        </fieldset>
      </form>
      {done.length > 0 && (
        <div className="ye-done">
          <h2>いま登録した仕訳</h2>
          {done.map((j) => (
            <p key={j.id}>
              No.{j.no} {slash(j.date)} <b>{text(j, "debit")}</b> / <b>{text(j, "credit")}</b> {j.memo}
            </p>
          ))}
        </div>
      )}
      {dialog}
    </div>
  );
}
