"use client";

import { useState } from "react";
import Link from "next/link";
import BookPrint, { type PrintJob, type PrintRow } from "./BookPrint";
import { FySelect, MonthRange, TitleBar, useRange } from "./bits";
import { nf } from "@/lib/books";
import { SIMPLE, TAX, TAX_CATS, taxOn, taxTotals } from "@/lib/journalTax";
import type { Books, Nav } from "@/lib/loadBooks";

// 消費税集計表(仕訳の税区分から集計。納付税額は目安)
export default function TaxSummary({ b, nav }: { b: Books; nav: Nav }) {
  const r = useRange(b, nav);
  const [job, setJob] = useState<PrintJob | null>(null);
  if (!taxOn(b.acct))
    return (
      <div className="yz">
        <TitleBar title="消費税集計表" />
        <p className="yz-box">
          免税事業者の設定なので、消費税の集計はありません。課税事業者になったら{" "}
          <Link className="yz-jump" href="/settings/accounting">
            会計設定
          </Link>{" "}
          で「簡易課税」か「本則課税」に切り替えてください。
        </p>
      </div>
    );
  const simple = b.acct.taxMode === "simple";
  const g = taxTotals(b.journals, r.months[r.lo - 1], r.months[r.hi - 1]);
  const sale = g.S10.tax + g.S8.tax;
  const [kind, rate] = SIMPLE[b.acct.simpleType];
  const deduct = simple ? Math.floor((sale * rate) / 100) : g.P10.tax + g.P8.tax;
  const pay = sale - deduct;
  const nat = Math.trunc((pay * 78) / 100);
  const title = `${simple ? `簡易課税 ${kind}` : "本則課税"}・${b.acct.taxMethod === "excluded" ? "税抜経理" : "税込経理"}`;
  const rows: PrintRow[] = [
    ...TAX_CATS.filter((k) => !simple || k.startsWith("S")).map((k) => ({ c: [TAX[k].label, g[k].net, g[k].tax] })),
    { kind: "sum", c: ["売上にかかる消費税額", "", sale] },
    { c: [simple ? `控除税額(みなし仕入率 ${rate}%)` : "仕入にかかる消費税額(控除)", "", deduct] },
    { kind: "total", c: [pay < 0 ? "還付税額の目安" : "納付税額の目安", "", pay] },
    { level: 1, c: ["うち 消費税(国税)", "", nat] },
    { level: 1, c: ["うち 地方消費税", "", pay - nat] },
  ];
  const note = "税区分を付けた仕訳だけの集計で、納付税額は目安です。インボイスのない仕入の控除制限や経過措置は計算に入れていません。申告は申告書か税理士でご確認ください。";
  return (
    <div className="yz">
      <TitleBar title="消費税集計表">
        <button type="button" className="yz-btn" onClick={() => setJob({ title: "消費税集計表", period: `${r.period} ${title}`, note, columns: [{ label: "区分" }, { label: "税抜金額", num: true, w: "42mm" }, { label: "消費税額", num: true, w: "42mm" }], rows })}>
          印刷
        </button>
      </TitleBar>
      <div className="yz-bar">
        <FySelect r={r} b={b} />
        <MonthRange r={r} />
        <b className="yz-term">{title}</b>
      </div>
      <div className="yz-scroll">
        <table className="yz-table" style={{ minWidth: 0 }}>
          <thead>
            <tr>
              <th>区分</th>
              <th className="num">税抜金額</th>
              <th className="num">消費税額</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((x) => (
              <tr key={String(x.c[0])} className={x.kind === "sum" ? "k-sum" : x.kind === "total" ? "k-profit" : ""}>
                <td style={{ whiteSpace: "normal", paddingLeft: x.level ? 26 : undefined }}>{x.c[0]}</td>
                {x.c.slice(1).map((v, i) => (
                  <td key={i} className={`num${typeof v === "number" && v < 0 ? " neg" : ""}`}>
                    {typeof v === "number" ? nf(v) : ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="yz-hint">{note}</p>
      {job && <BookPrint job={job} b={b} onClose={() => setJob(null)} />}
    </div>
  );
}
