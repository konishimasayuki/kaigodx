"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { slash } from "@/lib/books";
import type { Books } from "@/lib/loadBooks";

export type PrintRow = { kind?: "head" | "sum" | "total"; level?: number; c: (string | number)[] };
export type PrintJob = { title: string; period: string; note?: string; columns: { label: string; num?: boolean; w?: string }[]; rows: PrintRow[]; landscape?: boolean };

const onResize = (f: () => void) => {
  window.addEventListener("resize", f);
  return () => window.removeEventListener("resize", f);
};

// 会計帳票の印刷(弥生会計のレイアウトに合わせ、左上に事業所名、中央に帳票名と期間、右上に頁と処理日)
export default function BookPrint({ job, b, onClose }: { job: PrintJob; b: Books; onClose: () => void }) {
  const [land, setLand] = useState(Boolean(job.landscape));
  const [minus, setMinus] = useState("△");
  const [show, setShow] = useState({ company: true, page: true, date: true });
  const vw = useSyncExternalStore(onResize, () => document.documentElement.clientWidth, () => 1200);
  const zoom = Math.min(1, (vw - 16) / (land ? 1123 : 794));

  useEffect(() => {
    const prev = document.title;
    document.title = `${job.title}_${slash(job.period).replace(/[/\s]/g, "")}`;
    document.body.classList.add("book-printing");
    return () => {
      document.title = prev;
      document.body.classList.remove("book-printing");
    };
  }, [job]);
  useEffect(() => {
    const st = document.createElement("style");
    st.textContent = `@media print{@page{size:A4 ${land ? "landscape" : "portrait"};margin:10mm}}`;
    document.head.appendChild(st);
    return () => st.remove();
  }, [land]);

  const per = land ? 27 : 42;
  const pages = useMemo(() => {
    const out: PrintRow[][] = [];
    for (let i = 0; i < job.rows.length; i += per) out.push(job.rows.slice(i, i + per));
    return out.length ? out : [[]];
  }, [job, per]);
  const cell = (v: string | number | undefined, num?: boolean) => {
    if (!num || typeof v !== "number") return v ?? "";
    const r = Math.round(v);
    return r < 0 ? `${minus}${(-r).toLocaleString()}` : r.toLocaleString();
  };
  const toggle = (k: keyof typeof show, label: string) => (
    <label>
      <input type="checkbox" checked={show[k]} onChange={() => setShow((s) => ({ ...s, [k]: !s[k] }))} />
      {label}
    </label>
  );

  return createPortal(
    <div className="bp-root" role="dialog" aria-label={`${job.title}の印刷`}>
      <div className="bp-bar">
        <label>
          用紙
          <select value={land ? "l" : "p"} onChange={(e) => setLand(e.target.value === "l")}>
            <option value="p">A4 縦</option>
            <option value="l">A4 横</option>
          </select>
        </label>
        <label>
          マイナス
          <select value={minus} onChange={(e) => setMinus(e.target.value)}>
            {["△", "▲", "-"].map((m) => (
              <option key={m} value={m}>
                {m}9,999
              </option>
            ))}
          </select>
        </label>
        {toggle("company", "事業所名")}
        {toggle("page", "頁")}
        {toggle("date", "処理日")}
        <span className="bp-btns">
          <button type="button" className="yz-btn" onClick={onClose}>
            閉じる
          </button>
          <button type="button" className="yz-btn on" onClick={() => window.print()}>
            印刷・PDF保存
          </button>
        </span>
      </div>
      <div className={`bp-sheet${land ? " land" : ""}`} style={{ zoom }}>
        {pages.map((pg, i) => (
          <section className="bp-page" key={i}>
            <header>
              <div>{show.company && b.company}</div>
              <div className="bp-title">
                <h2>{job.title}</h2>
                <p>{job.period}</p>
              </div>
              <div className="bp-pg">
                {show.page && (
                  <p>
                    頁 {i + 1} / {pages.length}
                  </p>
                )}
                {show.date && <p>{slash(b.today)}</p>}
              </div>
            </header>
            <table className={job.columns.length > 12 ? "xs" : ""}>
              <colgroup>
                {job.columns.map((c, k) => (
                  <col key={k} style={c.w ? { width: c.w } : undefined} />
                ))}
              </colgroup>
              <thead>
                <tr>
                  {job.columns.map((c, k) => (
                    <th key={k} className={c.num ? "n" : ""}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pg.map((r, k) => (
                  <tr key={k} className={r.kind ?? ""}>
                    {job.columns.map((c, x) => (
                      <td key={x} className={c.num ? "n" : ""} style={x === 0 && r.level ? { paddingLeft: `${r.level * 3 + 1.5}mm` } : undefined}>
                        {cell(r.c[x], c.num)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {i === pages.length - 1 && job.note && <p className="bp-note">{job.note}</p>}
          </section>
        ))}
      </div>
    </div>,
    document.body
  );
}
