"use client";

import { useState } from "react";
import BookPrint, { type PrintJob, type PrintRow } from "./BookPrint";
import { FySelect, TitleBar, useRange } from "./bits";
import { bsTree, fyLabel, fyMonths, nf, plTree, slash, trialRows, type TreeRow } from "@/lib/books";
import type { Books, Nav } from "@/lib/loadBooks";

const ctx = { collapsed: new Set<string>(), summary: false };

// 決算書(1年分の損益計算書と、期末の貸借対照表)
export default function Statements({ b, nav }: { b: Books; nav: Nav }) {
  const r = useRange(b, nav);
  const [job, setJob] = useState<PrintJob | null>(null);
  const rows = trialRows(b.journals, b.accounts, r.fy, 12, "all", b.acct).filter((x) => x.virtual || x.vals.balance || x.vals.debit);
  const pl = plTree(rows, ctx, b.acct).out;
  const bs = bsTree(rows, ctx).out;
  const end = slash(fyMonths(r.fy, b.acct.fiscalStartMonth)[11]);
  const lines = (t: TreeRow[]): PrintRow[] => t.map((x) => ({ kind: x.kind === "acct" ? undefined : x.kind === "profit" ? "total" : x.kind, level: x.level, c: [x.label, x.vals ? x.vals.balance : ""] }));
  const table = (title: string, period: string, t: TreeRow[]) => (
    <section>
      <div className="yz-dhead">
        <h2>{title}</h2>
        <span>{period}</span>
        <button type="button" className="yz-btn" onClick={() => setJob({ title, period, columns: [{ label: "勘定科目" }, { label: "金額(円)", num: true, w: "50mm" }], rows: lines(t) })}>
          印刷
        </button>
      </div>
      <div className="yz-scroll full">
        <table className="yz-table" style={{ minWidth: 0 }}>
          <tbody>
            {t.map((x) => (
              <tr key={x.key} className={`k-${x.kind}`}>
                <td style={{ paddingLeft: 10 + x.level * 16 }}>{x.label}</td>
                <td className={`num${(x.vals?.balance ?? 0) < 0 ? " neg" : ""}`}>{x.vals ? nf(x.vals.balance) : ""}</td>
              </tr>
            ))}
            {t.length === 0 && (
              <tr>
                <td className="yz-none">この期の仕訳はありません</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
  return (
    <div className="yz">
      <TitleBar title="決算書" />
      <div className="yz-bar">
        <FySelect r={r} b={b} />
      </div>
      <div className="yz-two">
        {table("損益計算書", fyLabel(r.fy, b.acct), pl)}
        {table("貸借対照表", `${end} 末時点`, bs)}
      </div>
      {job && <BookPrint job={job} b={b} onClose={() => setJob(null)} />}
    </div>
  );
}
