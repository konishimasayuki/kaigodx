"use client";

import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import BookPrint, { type PrintJob, type PrintRow } from "./BookPrint";
import { AccountSelect, FySelect, MonthRange, TitleBar, downloadCsv, sendJournal, useAsk, useDouble, useRange } from "./bits";
import { allAccounts, ledgerRows, nf, slash, type LedgerRow } from "@/lib/books";
import { buildLines, toInput } from "@/lib/journalTax";
import type { Books, Nav } from "@/lib/loadBooks";

type EntryRow = Extract<LedgerRow, { kind: "entry" }>;
type Draft = { key: string; date: string; memo: string; amt: string; focus: "date" | "memo" | "amt"; err: string; busy: boolean };

// 総勘定元帳(補助科目を選ぶと補助元帳)
export default function Ledger({ b, nav }: { b: Books; nav: Nav }) {
  const router = useRouter();
  const r = useRange(b, nav);
  const accounts = allAccounts(b.journals, b.accounts);
  const [name, setName] = useState(accounts.some((a) => a.name === nav.account) ? nav.account! : b.acct.cashAccount);
  const [sub, setSub] = useState(nav.sub ?? "");
  const [scope, setScope] = useState<"one" | "all">("one");
  const [ed, setEd] = useState<Draft | null>(null);
  const [job, setJob] = useState<PrintJob | null>(null);
  const [ask, dialog] = useAsk();
  const dbl = useDouble();

  const acc = accounts.find((a) => a.name === name) ?? accounts[0];
  const idx = accounts.indexOf(acc);
  const rowsOf = (n: string, s = "") => ledgerRows(b.journals, b.accounts, n, s, r.fy, r.lo, r.hi, b.acct);
  const rows = rowsOf(acc.name, sub);
  const subs = [...new Set([...(acc.subs ?? []), ...b.journals.flatMap((j) => j.lines.filter((l) => l.account === acc.name && l.sub).map((l) => l.sub!))])];
  const move = (n: string) => {
    setName(n);
    setSub("");
    setEd(null);
  };
  const open = (x: EntryRow) => router.push(`/accounting/journal?fy=${r.fy}&from=${r.lo}&to=${r.hi}&focus=${x.j.id}`);

  const start = (x: EntryRow, key: string, focus: Draft["focus"]) => {
    if (ed?.key === key) return;
    setEd({ key, date: x.j.date, memo: x.j.memo, amt: String(x.line.amount), focus, err: "", busy: false });
  };
  const simple = (x: EntryRow) => x.j.lines.length === 2 && !x.j.lines.some((l) => l.taxLine);
  async function save(x: EntryRow) {
    if (!ed || ed.busy) return;
    const amount = Number(ed.amt);
    if (!(amount > 0)) return setEd({ ...ed, err: "金額を入れてください" });
    const changed = amount !== x.line.amount;
    if (!changed && ed.date === x.j.date && ed.memo === x.j.memo) return setEd(null);
    setEd({ ...ed, busy: true });
    const lines = changed ? buildLines(toInput(x.j.lines).map((l) => ({ ...l, amount, taxAmount: undefined })), b.acct) : x.j.lines;
    const res = await sendJournal("PUT", { id: x.j.id, date: ed.date, memo: ed.memo, lines }, ask);
    if (res.ok) {
      setEd(null);
      router.refresh();
    } else setEd({ ...ed, busy: false, err: res.cancelled ? "まだ保存していません" : res.message ?? "保存できませんでした" });
  }

  const targets = () =>
    (scope === "all" ? accounts : [acc])
      .map((a) => ({ a, s: scope === "all" ? "" : sub, rows: rowsOf(a.name, scope === "all" ? "" : sub) }))
      .filter((t) => scope === "one" || t.rows.some((x) => x.kind === "entry") || t.rows[0]?.balance);
  const cells = (x: LedgerRow): (string | number)[] => {
    if (x.kind === "entry") return [slash(x.j.date), String(x.j.no), x.counter, x.j.memo, x.debit || "", x.credit || "", x.balance];
    return ["", "", "", x.label, x.kind === "carry" ? "" : x.debit, x.kind === "carry" ? "" : x.credit, x.balance];
  };
  const file = () => `総勘定元帳_${r.months[r.lo - 1]}-${r.months[r.hi - 1]}_${scope === "all" ? "全科目" : `${acc.name}${sub ? `_${sub}` : ""}`}`;
  const csv = () => downloadCsv(file(), [["勘定科目", "日付", "伝票No", "相手勘定科目", "摘要", "借方", "貸方", "残高"], ...targets().flatMap((t) => t.rows.map((x) => [`${t.a.code} ${t.a.name}`, ...cells(x)]))]);
  const print = () =>
    setJob({
      title: sub ? "補助元帳" : "総勘定元帳",
      landscape: true,
      period: `${r.period}${scope === "all" ? " 全科目" : ` ${acc.code} ${acc.name}${sub ? ` ${sub}` : ""}`}`,
      columns: [{ label: "日付", w: "26mm" }, { label: "伝票No", w: "16mm" }, { label: "相手勘定科目", w: "42mm" }, { label: "摘要" }, { label: "借方", num: true, w: "30mm" }, { label: "貸方", num: true, w: "30mm" }, { label: "残高", num: true, w: "32mm" }],
      rows: targets().flatMap((t): PrintRow[] => [
        ...(scope === "all" ? [{ kind: "head" as const, c: [`${t.a.code} ${t.a.name}`] }] : []),
        ...t.rows.map((x) => ({ kind: x.kind === "month" ? ("sum" as const) : undefined, c: cells(x) })),
      ]),
    });

  return (
    <div className="yz">
      <TitleBar title={sub ? "補助元帳" : "総勘定元帳"}>
        <button type="button" className="yz-btn" onClick={csv}>
          CSV
        </button>
        <button type="button" className="yz-btn" onClick={print}>
          印刷
        </button>
      </TitleBar>
      <div className="yz-bar">
        <div className="yz-sel">
          <span>勘定科目</span>
          <button type="button" className="yz-btn" aria-label="前の科目" disabled={idx <= 0} onClick={() => move(accounts[idx - 1].name)}>
            ◀
          </button>
          <AccountSelect label="勘定科目" accounts={accounts} value={acc.name} onChange={move} />
          <button type="button" className="yz-btn" aria-label="次の科目" disabled={idx >= accounts.length - 1} onClick={() => move(accounts[idx + 1].name)}>
            ▶
          </button>
        </div>
        {subs.length > 0 && (
          <label className="yz-sel">
            <span>補助科目</span>
            <select value={sub} onChange={(e) => setSub(e.target.value)}>
              <option value="">すべて</option>
              {subs.map((s) => (
                <option key={s}>{s}</option>
              ))}
              <option value="(なし)">補助科目なし</option>
            </select>
          </label>
        )}
        <FySelect r={r} b={b} />
        <MonthRange r={r} />
        <label className="yz-sel">
          <span>印刷・CSV</span>
          <select value={scope} onChange={(e) => setScope(e.target.value as "one" | "all")}>
            <option value="one">この科目</option>
            <option value="all">全科目</option>
          </select>
        </label>
      </div>
      <div className="yz-scroll">
        <table className="yz-table yz-diary">
          <thead>
            <tr>
              <th>日付</th>
              <th>相手勘定科目</th>
              <th>摘要</th>
              <th className="num">借方</th>
              <th className="num">貸方</th>
              <th className="num">残高</th>
              <th>伝票No</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((x, i) => {
              if (x.kind !== "entry")
                return (
                  <tr key={i} className={x.kind === "month" ? "k-sum" : x.kind === "total" ? "k-profit" : "k-head"}>
                    <td colSpan={3}>{x.label}</td>
                    <td className="num">{x.kind === "carry" ? "" : nf(x.debit)}</td>
                    <td className="num">{x.kind === "carry" ? "" : nf(x.credit)}</td>
                    <td className={`num${x.balance < 0 ? " neg" : ""}`}>{nf(x.balance)}</td>
                    <td />
                  </tr>
                );
              const key = `${x.j.id}:${x.index}`;
              const on = ed?.key === key ? ed : null;
              const amtCell = (s: "debit" | "credit") => {
                if (x.line.side !== s) return <td className="num" />;
                if (on && simple(x))
                  return (
                    <td className="num ye-cell">
                      <input className="ye-in num" inputMode="numeric" aria-label="金額" autoFocus={on.focus === "amt"} value={on.amt ? nf(Number(on.amt)) : ""} onFocus={(e) => e.target.select()} onChange={(e) => setEd({ ...on, err: "", amt: e.target.value.normalize("NFKC").replace(/[^0-9]/g, "") })} />
                    </td>
                  );
                // 複合仕訳の金額は、ほかの行と合わせて直す必要があるため仕訳入力の画面で開く
                return (
                  <td className="num yz-edt" onClick={() => (simple(x) ? start(x, key, "amt") : router.push(`/accounting/entry?id=${x.j.id}`))}>
                    {nf(x.line.amount)}
                  </td>
                );
              };
              return (
                <Fragment key={key}>
                  <tr
                    className="first"
                    onKeyDown={
                      on
                        ? (e) => {
                            if (e.nativeEvent.isComposing) return;
                            if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "BUTTON") {
                              e.preventDefault();
                              save(x);
                            } else if (e.key === "Escape") setEd(null);
                          }
                        : undefined
                    }
                  >
                    <td className={on ? "ye-cell" : "yz-edt"} onClick={() => start(x, key, "date")}>
                      {on ? <input className="ye-in" type="date" aria-label="日付" autoFocus={on.focus === "date"} value={on.date} onChange={(e) => setEd({ ...on, err: "", date: e.target.value })} /> : slash(x.j.date)}
                    </td>
                    <td onClick={(e) => dbl(key, e.timeStamp, () => open(x))}>
                      {x.counter}
                      {x.line.sub && <small>{x.line.sub}</small>}
                    </td>
                    <td className={`memo ${on ? "ye-cell" : "yz-edt"}`} onClick={() => start(x, key, "memo")}>
                      {on ? <input className="ye-in" aria-label="摘要" autoFocus={on.focus === "memo"} value={on.memo} maxLength={200} onChange={(e) => setEd({ ...on, err: "", memo: e.target.value })} /> : x.j.memo}
                    </td>
                    {amtCell("debit")}
                    {amtCell("credit")}
                    <td className={`num strong${x.balance < 0 ? " neg" : ""}`} onClick={(e) => dbl(key, e.timeStamp, () => open(x))}>
                      {nf(x.balance)}
                    </td>
                    <td className="ops">
                      {on ? (
                        <>
                          <button type="button" className="yz-btn on" disabled={on.busy} onClick={() => save(x)}>
                            保存
                          </button>
                          <button type="button" className="yz-btn" onClick={() => setEd(null)}>
                            取消
                          </button>
                        </>
                      ) : (
                        <button type="button" className="yz-jump" aria-label={`伝票No ${x.j.no}を仕訳日記帳で開く`} onClick={() => open(x)}>
                          {x.j.no} ↗
                        </button>
                      )}
                    </td>
                  </tr>
                  {on?.err && (
                    <tr>
                      <td colSpan={7} className="yz-err" role="alert">
                        {on.err}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="yz-hint">日付・摘要・金額は押すとその場で直せます(Enterか「保存」で確定)。伝票Noを押すと仕訳日記帳を開きます。</p>
      {dialog}
      {job && <BookPrint job={job} b={b} onClose={() => setJob(null)} />}
    </div>
  );
}
