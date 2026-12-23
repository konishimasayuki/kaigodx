"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import BookPrint, { type PrintJob } from "./BookPrint";
import { FySelect, TitleBar, TreeLabel, UNITS, downloadCsv, useDouble, useFold, useRange } from "./bits";
import { bsTree, plTree, periodOf, slash, termOf, trialRows, type TreeRow } from "@/lib/books";
import type { Books, Nav } from "@/lib/loadBooks";

// 残高試算表(月次・期間)
export default function Trial({ b, nav }: { b: Books; nav: Nav }) {
  const router = useRouter();
  const r = useRange(b, nav);
  const [period, setPeriod] = useState(nav.to ?? periodOf(b.today, b.acct.fiscalStartMonth));
  const [mode, setMode] = useState<"month" | "all">("month");
  const [stmt, setStmt] = useState<"bs" | "pl">("bs");
  const [unit, setUnit] = useState(1);
  const [opt, setOpt] = useState({ summary: false, compare: false, zero: false });
  const { collapsed, toggle } = useFold();
  const [sel, setSel] = useState("");
  const [job, setJob] = useState<PrintJob | null>(null);
  const dbl = useDouble();

  const all = trialRows(b.journals, b.accounts, r.fy, period, mode, b.acct);
  const rows = all.filter((x) => opt.zero || x.virtual || Object.entries(x.vals).some(([k, v]) => v && (k !== "prev" || opt.compare)));
  const ctx = { collapsed, summary: opt.summary };
  const { out, base } = stmt === "bs" ? bsTree(rows, ctx) : plTree(rows, ctx, b.acct);

  const L = mode === "month" ? ["前月繰越", "当月借方", "当月貸方", "当月残高"] : ["前期繰越", "当期借方", "当期貸方", "当期残高"];
  const pct = (v: number) => (base.balance ? ((v / base.balance) * 100).toFixed(2) : "0.00");
  const heads = [...L, "構成比(%)", ...(opt.compare ? ["前年同期残高", "増減"] : [])];
  // 利益の行は借方・貸方を出さない
  const vals = (x: TreeRow, div = 1): (number | string)[] => {
    if (!x.vals) return heads.map(() => "");
    const v = x.vals;
    const n = (k: number) => Math.round(k / div);
    const pl = x.kind === "profit" && stmt === "pl";
    return [n(v.carry), pl ? "" : n(v.debit), pl ? "" : n(v.credit), n(v.balance), pct(v.balance), ...(opt.compare ? [n(v.prev), n(v.balance - v.prev)] : [])];
  };
  const months = r.months;
  const term = `${termOf(r.fy, b.acct)} ${mode === "all" && period > 1 ? `${slash(months[0])}〜` : ""}${slash(months[period - 1])}`.trim();
  const name = stmt === "bs" ? "貸借対照表" : "損益計算書";
  const open = (account: string) => router.push(`/accounting/ledger?account=${encodeURIComponent(account)}&fy=${r.fy}&from=${mode === "all" ? 1 : period}&to=${period}`);
  const label = (x: TreeRow) => (x.kind === "head" ? `[${x.label}]` : x.label);

  return (
    <div className="yz">
      <TitleBar title="残高試算表(月次・期間)">
        <button type="button" className="yz-btn" onClick={() => downloadCsv(`残高試算表_${months[period - 1]}_${name}`, [["勘定科目", ...heads], ...out.map((x) => ["　".repeat(x.level) + label(x), ...vals(x)])])}>
          CSV
        </button>
        <button
          type="button"
          className="yz-btn"
          onClick={() =>
            setJob({
              title: "残高試算表",
              period: `${term} ${name}`,
              landscape: opt.compare,
              note: unit === 1 ? "" : `単位: ${UNITS.find((u) => u[1] === unit)![0]}`,
              columns: [{ label: "勘定科目" }, ...heads.map((h) => ({ label: h, num: true, w: h === "構成比(%)" ? "20mm" : "26mm" }))],
              rows: out.map((x) => ({ kind: x.kind === "acct" ? undefined : x.kind === "profit" ? "total" : x.kind, level: x.level, c: [label(x), ...vals(x, unit)] })),
            })
          }
        >
          印刷
        </button>
      </TitleBar>
      <div className="yz-bar">
        <FySelect r={r} b={b} />
        <div className="yz-periods" role="group" aria-label="月">
          {months.map((m, i) => (
            <button type="button" key={m} aria-pressed={mode === "all" ? i < period : i + 1 === period} onClick={() => setPeriod(i + 1)}>
              {Number(m.slice(5))}月
            </button>
          ))}
        </div>
        <button type="button" className={`yz-btn${mode === "all" ? " on" : ""}`} aria-pressed={mode === "all"} onClick={() => setMode(mode === "all" ? "month" : "all")}>
          期首から累計
        </button>
        <label className="yz-sel">
          <span>単位</span>
          <select value={unit} onChange={(e) => setUnit(Number(e.target.value))}>
            {UNITS.map(([n, v]) => (
              <option key={n} value={v}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="yz-bar">
        {([["summary", "要約表示"], ["compare", "前期比較"], ["zero", "残高0も表示"]] as const).map(([k, l]) => (
          <label className="yz-chk" key={k}>
            <input type="checkbox" checked={opt[k]} onChange={() => setOpt((o) => ({ ...o, [k]: !o[k] }))} />
            {l}
          </label>
        ))}
        <b className="yz-term">{term}</b>
      </div>
      <div className="yz-tabs">
        {(["bs", "pl"] as const).map((s) => (
          <button type="button" key={s} aria-pressed={stmt === s} onClick={() => setStmt(s)}>
            {s === "bs" ? "貸借対照表" : "損益計算書"}
          </button>
        ))}
      </div>
      <div className="yz-scroll">
        <table className="yz-table">
          <thead>
            <tr>
              <th className="lbl">勘定科目</th>
              {heads.map((h) => (
                <th key={h} className="num">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {out.map((x) => (
              <tr
                key={x.key}
                className={`k-${x.kind}${x.account && sel === x.account ? " sel" : ""}`}
                onClick={
                  x.account
                    ? (e) => {
                        setSel(x.account!);
                        dbl(x.key, e.timeStamp, () => open(x.account!));
                      }
                    : undefined
                }
              >
                <TreeLabel row={x} onToggle={toggle} onOpen={open} />
                {vals(x, unit).map((v, i) => (
                  <td key={i} className={`num${typeof v === "number" && v < 0 ? " neg" : ""}`}>
                    {typeof v === "number" ? v.toLocaleString() : v}
                  </td>
                ))}
              </tr>
            ))}
            {out.length === 0 && (
              <tr>
                <td colSpan={heads.length + 1} className="yz-none">
                  この期間に動いた科目はありません
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="yz-hint">科目名を押すか、行をダブルクリックすると総勘定元帳を開きます。</p>
      {job && <BookPrint job={job} b={b} onClose={() => setJob(null)} />}
    </div>
  );
}
