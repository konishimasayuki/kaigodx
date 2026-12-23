"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import BookPrint, { type PrintJob } from "./BookPrint";
import { FySelect, TitleBar, TreeLabel, UNITS, downloadCsv, useDouble, useFold, useRange } from "./bits";
import { MONTH_KEYS, bsTree, fyLabel, plTree, trendRows, type TreeRow } from "@/lib/books";
import type { Books, Nav } from "@/lib/loadBooks";

// 月次推移表
export default function Trend({ b, nav }: { b: Books; nav: Nav }) {
  const router = useRouter();
  const r = useRange(b, nav);
  const [stmt, setStmt] = useState<"bs" | "pl">("pl");
  const [cum, setCum] = useState(false);
  const [unit, setUnit] = useState(1);
  const [opt, setOpt] = useState({ summary: false, zero: false });
  const { collapsed, toggle } = useFold();
  const [job, setJob] = useState<PrintJob | null>(null);
  const dbl = useDouble();

  const cols = stmt === "bs" ? ["open", ...MONTH_KEYS] : [...MONTH_KEYS, "total"];
  const head = (k: string) => (k === "open" ? "期首繰越" : k === "total" ? "合計" : `${Number(r.months[Number(k.slice(1)) - 1].slice(5))}月`);
  const rows = trendRows(b.journals, b.accounts, r.fy, cum, b.acct).filter((x) => opt.zero || x.virtual || cols.some((k) => x.vals[k]));
  const ctx = { collapsed, summary: opt.summary };
  const { out } = stmt === "bs" ? bsTree(rows, ctx) : plTree(rows, ctx, b.acct);
  const val = (x: TreeRow, k: string, div = 1) => (x.vals ? Math.round(x.vals[k] / div) : "");
  const label = (x: TreeRow) => (x.kind === "head" ? `[${x.label}]` : x.label);
  const open = (account: string, from = 1, to = 12) => router.push(`/accounting/ledger?account=${encodeURIComponent(account)}&fy=${r.fy}&from=${from}&to=${to}`);
  const name = stmt === "bs" ? "貸借対照表" : "損益計算書";

  return (
    <div className="yz">
      <TitleBar title="月次推移表">
        <button type="button" className="yz-btn" onClick={() => downloadCsv(`月次推移表_${r.fy}年度_${name}`, [["勘定科目", ...cols.map(head)], ...out.map((x) => ["　".repeat(x.level) + label(x), ...cols.map((k) => val(x, k))])])}>
          CSV
        </button>
        <button
          type="button"
          className="yz-btn"
          onClick={() =>
            setJob({
              title: "月次推移表",
              landscape: true,
              period: `${fyLabel(r.fy, b.acct)} ${name}${stmt === "pl" && cum ? "(累計)" : ""}`,
              note: unit === 1 ? "" : `単位: ${UNITS.find((u) => u[1] === unit)![0]}`,
              columns: [{ label: "勘定科目", w: "38mm" }, ...cols.map((k) => ({ label: head(k), num: true }))],
              rows: out.map((x) => ({ kind: x.kind === "acct" ? undefined : x.kind === "profit" ? "total" : x.kind, level: x.level, c: [label(x), ...cols.map((k) => val(x, k, unit))] })),
            })
          }
        >
          印刷
        </button>
      </TitleBar>
      <div className="yz-bar">
        <FySelect r={r} b={b} />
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
        {stmt === "pl" && (
          <label className="yz-sel">
            <span>表示</span>
            <select value={cum ? "cum" : "month"} onChange={(e) => setCum(e.target.value === "cum")}>
              <option value="month">月ごとの発生額</option>
              <option value="cum">期首からの累計</option>
            </select>
          </label>
        )}
        {([["summary", "要約表示"], ["zero", "残高0も表示"]] as const).map(([k, l]) => (
          <label className="yz-chk" key={k}>
            <input type="checkbox" checked={opt[k]} onChange={() => setOpt((o) => ({ ...o, [k]: !o[k] }))} />
            {l}
          </label>
        ))}
      </div>
      <div className="yz-tabs">
        {(["bs", "pl"] as const).map((s) => (
          <button type="button" key={s} aria-pressed={stmt === s} onClick={() => setStmt(s)}>
            {s === "bs" ? "貸借対照表" : "損益計算書"}
          </button>
        ))}
      </div>
      <div className="yz-scroll">
        <table className="yz-table" style={{ minWidth: 1400 }}>
          <thead>
            <tr>
              <th className="lbl">勘定科目</th>
              {cols.map((k) => (
                <th key={k} className="num">
                  {head(k)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {out.map((x) => (
              <tr key={x.key} className={`k-${x.kind}`}>
                <TreeLabel row={x} onToggle={toggle} onOpen={open} />
                {cols.map((k) => {
                  const v = val(x, k, unit);
                  const p = Number(k.slice(1));
                  return (
                    <td key={k} className={`num${typeof v === "number" && v < 0 ? " neg" : ""}`} onClick={x.account ? (e) => dbl(x.key + k, e.timeStamp, () => (p ? open(x.account!, p, p) : open(x.account!))) : undefined}>
                      {typeof v === "number" ? v.toLocaleString() : ""}
                    </td>
                  );
                })}
              </tr>
            ))}
            {out.length === 0 && (
              <tr>
                <td colSpan={cols.length + 1} className="yz-none">
                  この期に動いた科目はありません
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="yz-hint">{stmt === "bs" ? "各月末の残高です。" : cum ? "期首からの累計です。" : "各月の発生額です。"}月の数字をダブルクリックすると、その月の総勘定元帳を開きます。</p>
      {job && <BookPrint job={job} b={b} onClose={() => setJob(null)} />}
    </div>
  );
}
