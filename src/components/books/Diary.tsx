"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AcctInput, { acctLabel, resolveAcct } from "./AcctInput";
import BookPrint, { type PrintJob } from "./BookPrint";
import { AccountSelect, FySelect, MonthRange, TitleBar, sendJournal, useAsk, useRange } from "./bits";
import { fyOf, nf, periodOf, slash } from "@/lib/books";
import { buildLines, defaultTax, taxOn, toInput, type LineInput } from "@/lib/journalTax";
import type { Books, Nav } from "@/lib/loadBooks";
import type { JournalEntry, JournalLine } from "@/lib/types";

type DraftLine = LineInput & { txt: string; amt: string };
type Draft = { id: string; date: string; memo: string; D: DraftLine[]; C: DraftLine[]; focus: string; err: string; busy: boolean };

// 仕訳日記帳。セルを押すとその場で直せる。行を離れるかEnterで保存、Escで取り消し
export default function Diary({ b, nav }: { b: Books; nav: Nav }) {
  const router = useRouter();
  const r = useRange(b, nav);
  const [account, setAccount] = useState(nav.account ?? "");
  const [q, setQ] = useState("");
  const [ed, setEdState] = useState<Draft | null>(null);
  const edRef = useRef<Draft | null>(null);
  const saving = useRef<Promise<boolean> | null>(null);
  const focusRow = useRef<HTMLTableRowElement>(null);
  const [job, setJob] = useState<PrintJob | null>(null);
  const [msg, setMsg] = useState("");
  const [ask, dialog] = useAsk();
  const setEd = (v: Draft | null) => {
    edRef.current = v;
    setEdState(v);
  };
  const patch = (p: Partial<Draft>) => edRef.current && setEd({ ...edRef.current, err: "", ...p });
  const setLine = (s: "D" | "C", i: number, p: Partial<DraftLine>) => edRef.current && patch({ [s]: edRef.current[s].map((l, k) => (k === i ? { ...l, ...p } : l)) });

  useEffect(() => focusRow.current?.scrollIntoView({ block: "center" }), []);

  const shown = b.journals.filter((j) => {
    const ym = j.date.slice(0, 7);
    if (ym < r.months[r.lo - 1] || ym > r.months[r.hi - 1]) return false;
    if (account && !j.lines.some((l) => l.account === account)) return false;
    const t = q.trim();
    return !t || `${j.no} ${j.memo} ${j.lines.map((l) => `${l.account} ${l.sub ?? ""} ${l.amount}`).join(" ")}`.includes(t);
  });
  const rows = shown.flatMap((j, ji) => {
    const D = j.lines.filter((l) => l.side === "debit");
    const C = j.lines.filter((l) => l.side === "credit");
    const n = Math.max(D.length, C.length);
    return Array.from({ length: n }, (_, i) => ({ j, ji, i, last: i === n - 1, d: D[i] as JournalLine | undefined, c: C[i] as JournalLine | undefined }));
  });
  const sum = (s: "d" | "c") => rows.reduce((t, x) => t + (x[s]?.amount ?? 0), 0);

  const toDraft = (l: LineInput): DraftLine => {
    const a = b.accounts.find((x) => x.name === l.account);
    return { ...l, txt: a ? acctLabel(a) : l.account, amt: String(l.amount) };
  };
  async function start(j: JournalEntry, focus: string) {
    if (edRef.current?.id === j.id) return;
    if (edRef.current && !(await commit())) return;
    // 税額の行がある仕訳は、くずれないように仕訳入力の画面で直す
    if (j.lines.some((l) => l.taxLine)) return router.push(`/accounting/entry?id=${j.id}`);
    const x = toInput(j.lines).map(toDraft);
    setMsg("");
    setEd({ id: j.id, date: j.date, memo: j.memo, D: x.filter((l) => l.side === "debit"), C: x.filter((l) => l.side === "credit"), focus, err: "", busy: false });
  }
  function commit() {
    saving.current ??= doCommit().finally(() => (saving.current = null));
    return saving.current;
  }
  async function doCommit(): Promise<boolean> {
    const e = edRef.current;
    const j = e && b.journals.find((x) => x.id === e.id);
    if (!e || !j) return true;
    const input: LineInput[] = [];
    for (const l of [...e.D, ...e.C]) {
      const a = resolveAcct(b.accounts, l.txt);
      const amount = Number(l.amt);
      if (!a || !(amount > 0)) {
        setEd({ ...e, err: a ? "金額を入れてください" : `${l.side === "debit" ? "借方" : "貸方"}の勘定科目を確認してください` });
        return false;
      }
      const moved = a.name !== l.account;
      input.push({
        side: l.side,
        account: a.name,
        sub: moved ? undefined : l.sub,
        amount,
        tax: moved ? (taxOn(b.acct) ? defaultTax(a, l.side) : undefined) : l.tax,
        taxAmount: moved || amount !== l.amount ? undefined : l.taxAmount,
      });
    }
    const lines = buildLines(input, b.acct);
    const key = (d: string, m: string, ls: JournalLine[]) => JSON.stringify([d, m, ...["debit", "credit"].map((s) => ls.filter((l) => l.side === s).map((l) => [l.account, l.amount]))]);
    if (key(e.date, e.memo, lines) === key(j.date, j.memo, j.lines)) {
      setEd(null);
      return true;
    }
    setEd({ ...e, busy: true });
    const res = await sendJournal("PUT", { id: j.id, date: e.date, memo: e.memo, lines }, ask);
    if (!res.ok) {
      setEd({ ...e, busy: false, err: res.cancelled ? "まだ保存していません" : res.message ?? "保存できませんでした" });
      return false;
    }
    setEd(null);
    router.refresh();
    return true;
  }
  // 入力欄から離れて、同じ仕訳の中に戻らなければ保存する
  const leave = (id: string) =>
    setTimeout(() => {
      const el = document.activeElement;
      if (edRef.current?.id === id && !edRef.current.busy && !el?.closest(`tr[data-ed="${id}"]`)) commit();
    }, 0);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" && !e.defaultPrevented && (e.target as HTMLElement).tagName !== "BUTTON") {
      e.preventDefault();
      commit();
    } else if (e.key === "Escape") setEd(null);
  };
  async function remove(j: JournalEntry) {
    if (!(await ask(`${slash(j.date)} ${j.memo}(伝票No ${j.no})の仕訳を削除します。${j.docId ? "\n請求書・領収書から自動で作った仕訳です。" : ""}`, "削除する"))) return;
    const res = await sendJournal("DELETE", { id: j.id }, ask);
    if (!res.ok && !res.cancelled) setMsg(res.message ?? "削除できませんでした");
    router.refresh();
  }
  const openLedger = (name: string, j: JournalEntry) => {
    const p = periodOf(j.date, b.acct.fiscalStartMonth);
    router.push(`/accounting/ledger?account=${encodeURIComponent(name)}&fy=${fyOf(j.date, b.acct.fiscalStartMonth)}&from=${p}&to=${p}`);
  };

  const pair = (l: JournalLine | undefined, j: JournalEntry, s: "D" | "C", i: number) => {
    if (!l) return <td colSpan={2} />;
    const on = ed?.id === j.id && ed[s][i];
    const side = s === "D" ? "借方" : "貸方";
    if (on)
      return (
        <>
          <td className="ye-cell">
            <AcctInput
              id={`${j.id}-${s}${i}`}
              label={`${side}勘定科目`}
              accounts={b.accounts}
              value={on.txt}
              autoFocus={ed.focus === `${s}${i}a`}
              onChange={(txt) => setLine(s, i, { txt })}
            />
          </td>
          <td className="num ye-cell">
            <input
              className="ye-in num"
              inputMode="numeric"
              aria-label={`${side}金額`}
              autoFocus={ed.focus === `${s}${i}m`}
              value={on.amt ? nf(Number(on.amt)) : ""}
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                const amt = e.target.value.normalize("NFKC").replace(/[^0-9]/g, "");
                // 借方・貸方が1行ずつの仕訳は、反対側も同じ金額にする
                if (ed.D.length === 1 && ed.C.length === 1) patch({ D: [{ ...ed.D[0], amt }], C: [{ ...ed.C[0], amt }] });
                else setLine(s, i, { amt });
              }}
            />
          </td>
        </>
      );
    const hl = account && l.account === account ? " hl" : "";
    return (
      <>
        <td className={`yz-edt${hl}`} onClick={() => start(j, `${s}${i}a`)}>
          {l.account}
          <button
            type="button"
            className="yz-jump"
            aria-label={`${l.account}の総勘定元帳を開く`}
            onClick={(e) => {
              e.stopPropagation();
              openLedger(l.account, j);
            }}
          >
            ↗
          </button>
          {(l.sub || l.tax) && <small>{[l.sub, l.tax && { S10: "課売10%", S8: "課売軽8%", SN: "非課売", P10: "課仕10%", P8: "課仕軽8%", PN: "非課仕" }[l.tax]].filter(Boolean).join(" / ")}</small>}
        </td>
        <td className={`num yz-edt${hl}`} onClick={() => start(j, `${s}${i}m`)}>
          {nf(l.amount)}
        </td>
      </>
    );
  };

  function print() {
    const nm = (l?: JournalLine) => (l ? `${l.account}${l.sub ? `(${l.sub})` : ""}` : "");
    setJob({
      title: "仕訳日記帳",
      landscape: true,
      period: `${r.period}${account ? ` ${account}` : ""}`,
      columns: [{ label: "日付", w: "24mm" }, { label: "伝票No", w: "16mm" }, { label: "借方勘定科目", w: "46mm" }, { label: "借方金額", num: true, w: "28mm" }, { label: "貸方勘定科目", w: "46mm" }, { label: "貸方金額", num: true, w: "28mm" }, { label: "摘要" }],
      rows: [
        ...rows.map((x) => ({ c: [x.i ? "" : slash(x.j.date), x.i ? "" : String(x.j.no), nm(x.d), x.d?.amount ?? "", nm(x.c), x.c?.amount ?? "", x.i ? "" : x.j.memo] })),
        { kind: "total" as const, c: [`合計(${shown.length}件)`, "", "", sum("d"), "", sum("c"), ""] },
      ],
    });
  }

  return (
    <div className="yz">
      <TitleBar title="仕訳日記帳">
        <Link className="yz-btn on" href="/accounting/entry">
          + 仕訳を入力
        </Link>
        <button type="button" className="yz-btn" onClick={print}>
          印刷
        </button>
      </TitleBar>
      <div className="yz-bar">
        <FySelect r={r} b={b} />
        <MonthRange r={r} />
        <div className="yz-sel">
          <span>勘定科目</span>
          <AccountSelect label="勘定科目" accounts={b.accounts} value={account} onChange={setAccount} all="すべて" />
        </div>
        <label className="yz-sel grow">
          <span>検索</span>
          <input value={q} placeholder="摘要・科目・金額" onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>
      {msg && <p className="yz-err">{msg}</p>}
      <div className="yz-scroll">
        <table className="yz-table yz-diary">
          <thead>
            <tr>
              <th>日付</th>
              <th>No</th>
              <th>借方勘定科目</th>
              <th className="num">借方金額</th>
              <th>貸方勘定科目</th>
              <th className="num">貸方金額</th>
              <th>摘要</th>
              <th aria-label="操作" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="yz-none">
                  該当する仕訳がありません
                </td>
              </tr>
            )}
            {rows.map(({ j, ji, i, last, d, c }) => {
              const on = ed?.id === j.id ? ed : null;
              return (
                <Fragment key={`${j.id}:${i}`}>
                  <tr
                    ref={nav.focus === j.id && i === 0 ? focusRow : undefined}
                    data-ed={on ? j.id : undefined}
                    className={`${i === 0 ? "first" : ""}${ji % 2 ? " alt" : ""}${nav.focus === j.id ? " focus" : ""}`}
                    onBlur={on ? () => leave(j.id) : undefined}
                    onKeyDown={on ? onKey : undefined}
                  >
                    {i > 0 ? (
                      <td colSpan={2} />
                    ) : (
                      <>
                        <td className={on ? "ye-cell" : "yz-edt"} onClick={() => start(j, "date")}>
                          {on ? <input className="ye-in" type="date" aria-label="日付" autoFocus={on.focus === "date"} value={on.date} onChange={(e) => patch({ date: e.target.value })} /> : slash(j.date)}
                        </td>
                        <td className="no">{j.no}</td>
                      </>
                    )}
                    {pair(d, j, "D", i)}
                    {pair(c, j, "C", i)}
                    {i > 0 ? (
                      <td colSpan={2} />
                    ) : (
                      <>
                        <td className={`memo ${on ? "ye-cell" : "yz-edt"}`} onClick={() => start(j, "memo")}>
                          {on ? <input className="ye-in" aria-label="摘要" autoFocus={on.focus === "memo"} value={on.memo} maxLength={200} onChange={(e) => patch({ memo: e.target.value })} /> : j.memo}
                        </td>
                        <td className="ops">
                          {on ? (
                            <>
                              <button type="button" className="yz-btn on" disabled={on.busy} onClick={() => commit()}>
                                保存
                              </button>
                              <button type="button" className="yz-btn" onClick={() => setEd(null)}>
                                取消
                              </button>
                            </>
                          ) : (
                            <>
                              <Link className="yz-jump" href={`/accounting/entry?id=${j.id}`}>
                                詳細
                              </Link>
                              <button type="button" className="yz-jump del" aria-label={`伝票No ${j.no}を削除`} onClick={() => remove(j)}>
                                ×
                              </button>
                            </>
                          )}
                        </td>
                      </>
                    )}
                  </tr>
                  {last && on?.err && (
                    <tr>
                      <td colSpan={8} className="yz-err" role="alert">
                        {on.err}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr>
                <td colSpan={3}>合計({shown.length}件)</td>
                <td className="num">{nf(sum("d"))}</td>
                <td />
                <td className="num">{nf(sum("c"))}</td>
                <td colSpan={2}>{sum("d") === sum("c") ? "貸借一致" : "貸借不一致"}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      <p className="yz-hint">セルを押すとその場で直せます(Enterか行を離れると保存、Escで取り消し)。↗でその科目の元帳、「詳細」で行の追加・補助科目・税区分を開きます。</p>
      {dialog}
      {job && <BookPrint job={job} b={b} onClose={() => setJob(null)} />}
    </div>
  );
}
