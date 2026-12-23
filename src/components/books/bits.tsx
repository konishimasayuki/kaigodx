"use client";

import { useRef, useState, type ReactNode } from "react";
import { Modal, Button, api } from "@/components/ui";
import { CATEGORIES, fyLabel, fyMonths, fyOf, fyList, slash, termOf, type TreeRow } from "@/lib/books";
import type { Books, Nav } from "@/lib/loadBooks";
import type { Account, JournalEntry } from "@/lib/types";

export const UNITS: [string, number][] = [["円", 1], ["千円", 1000], ["百万円", 1000000]];

// 画面の中で確認を出す。const [ask, dialog] = useAsk(); if (await ask("…")) …
export function useAsk() {
  const [q, setQ] = useState<{ text: string; ok: string; done: (v: boolean) => void } | null>(null);
  const ask = (text: string, ok = "続ける") => new Promise<boolean>((done) => setQ({ text, ok, done }));
  const close = (v: boolean) => {
    q?.done(v);
    setQ(null);
  };
  const dialog = q && (
    <Modal title="確認" onClose={() => close(false)}>
      <p className="text-sm text-slate-700 whitespace-pre-wrap mb-4">{q.text}</p>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={() => close(false)}>
          やめる
        </Button>
        <Button type="button" autoFocus onClick={() => close(true)}>
          {q.ok}
        </Button>
      </div>
    </Modal>
  );
  return [ask, dialog] as const;
}
export type Ask = ReturnType<typeof useAsk>[0];

export type SaveResult = { ok: boolean; cancelled?: boolean; message?: string; data?: JournalEntry };
// 仕訳の保存・削除。前の期の仕訳なら、確認してからやり直す
export async function sendJournal(method: "POST" | "PUT" | "DELETE", body: object, ask: Ask): Promise<SaveResult> {
  const r = await api<JournalEntry>("/api/journal", method, body);
  if (r.error !== "past_period") return r;
  if (!(await ask(`${r.message}\n続けますか?`))) return { ok: false, cancelled: true };
  return api<JournalEntry>("/api/journal", method, { ...body, ackPast: true });
}

export function useRange(b: Books, nav: Nav) {
  const fys = fyList(b.journals, b.acct, b.today);
  const [fy, setFy] = useState(nav.fy ?? fyOf(b.today, b.acct.fiscalStartMonth));
  const [from, setFrom] = useState(nav.from ?? 1);
  const [to, setTo] = useState(nav.to ?? 12);
  const months = fyMonths(fy, b.acct.fiscalStartMonth);
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  const period = `${termOf(fy, b.acct)} ${slash(months[lo - 1])}〜${slash(months[hi - 1])}`.trim();
  return { fys: fys.includes(fy) ? fys : [fy, ...fys], fy, setFy, from, to, setFrom, setTo, months, lo, hi, period };
}
type Range = ReturnType<typeof useRange>;

export function FySelect({ r, b }: { r: Pick<Range, "fys" | "fy" | "setFy">; b: Books }) {
  return (
    <label className="yz-sel">
      <span>期</span>
      <select value={r.fy} onChange={(e) => r.setFy(Number(e.target.value))}>
        {r.fys.map((y) => (
          <option key={y} value={y}>
            {fyLabel(y, b.acct)}
          </option>
        ))}
      </select>
    </label>
  );
}
export function MonthRange({ r }: { r: Range }) {
  const opts = r.months.map((m, i) => (
    <option key={m} value={i + 1}>
      {slash(m)}
    </option>
  ));
  return (
    <div className="yz-sel">
      <span>期間</span>
      <select aria-label="開始月" value={r.from} onChange={(e) => r.setFrom(Number(e.target.value))}>
        {opts}
      </select>
      <span>〜</span>
      <select aria-label="終了月" value={r.to} onChange={(e) => r.setTo(Number(e.target.value))}>
        {opts}
      </select>
      <button
        type="button"
        className="yz-btn"
        onClick={() => {
          r.setFrom(1);
          r.setTo(12);
        }}
      >
        全期間
      </button>
    </div>
  );
}

export function AccountSelect({ accounts, value, onChange, all, label }: { accounts: Account[]; value: string; onChange: (v: string) => void; all?: string; label: string }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {all && <option value="">{all}</option>}
      {CATEGORIES.map((c) => (
        <optgroup key={c} label={c}>
          {accounts
            .filter((a) => a.category === c)
            .map((a) => (
              <option key={a.name} value={a.name}>
                {a.code} {a.name}
              </option>
            ))}
        </optgroup>
      ))}
    </select>
  );
}

export function TitleBar({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="yz-title">
      <h1>{title}</h1>
      <div>{children}</div>
    </div>
  );
}

// ダブルクリック・ダブルタップ(スマホでは dblclick が来ないため、押した間隔で見る)
export function useDouble() {
  const last = useRef<{ key: string; t: number }>({ key: "", t: 0 });
  return (key: string, t: number, fn: () => void) => {
    if (last.current.key === key && t - last.current.t < 450) {
      last.current = { key: "", t: 0 };
      fn();
    } else last.current = { key, t };
  };
}

export function useFold() {
  const [collapsed, set] = useState(() => new Set<string>());
  const toggle = (k: string) =>
    set((p) => {
      const n = new Set(p);
      if (!n.delete(k)) n.add(k);
      return n;
    });
  return { collapsed, toggle };
}
export function TreeLabel({ row, onToggle, onOpen }: { row: TreeRow; onToggle: (k: string) => void; onOpen: (account: string) => void }) {
  const style = { "--lv": row.level } as React.CSSProperties;
  return (
    <td className="lbl" style={style}>
      {row.kind === "head" ? (
        <button type="button" className="yz-fold" aria-expanded={!row.folded} onClick={() => onToggle(row.key)}>
          <span aria-hidden>{row.folded ? "⊞" : "⊟"}</span> [{row.label}]
        </button>
      ) : row.account ? (
        <button type="button" className="yz-link" onClick={() => onOpen(row.account!)}>
          {row.label}
        </button>
      ) : (
        row.label
      )}
    </td>
  );
}

export function downloadCsv(name: string, rows: unknown[][]) {
  const text = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff", text], { type: "text/csv" }));
  a.download = `${name.replace(/[\\/:*?"<>|]/g, "-")}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
