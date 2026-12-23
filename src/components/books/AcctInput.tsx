"use client";

import { useMemo, useState } from "react";
import type { Account } from "@/lib/types";

export const acctLabel = (a: Account) => `${a.code} ${a.name}`;
const norm = (t: string) => t.normalize("NFKC").trim();

// 入力した文字 → 勘定科目(コード・名前の一致 → 前方一致か部分一致で1つに決まるとき)
export function resolveAcct(accounts: Account[], text: string): Account | undefined {
  const t = norm(text);
  if (!t) return undefined;
  const exact = accounts.find((a) => norm(acctLabel(a)) === t || a.code === t || norm(a.name) === t);
  if (exact) return exact;
  const pre = accounts.filter((a) => norm(a.name).startsWith(t) || a.code.startsWith(t));
  if (pre.length === 1) return pre[0];
  const inc = accounts.filter((a) => norm(a.name).includes(t));
  return inc.length === 1 ? inc[0] : undefined;
}

type Props = { accounts: Account[]; value: string; onChange: (text: string, picked?: Account) => void; label: string; placeholder?: string; autoFocus?: boolean; id?: string };

// 勘定科目の入力欄。コードや名前の一部を打つと候補が出る(↑↓とEnter、またはタップで選ぶ)
export default function AcctInput({ accounts, value, onChange, label, placeholder, autoFocus, id }: Props) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false);
  const [act, setAct] = useState(0);
  const items = useMemo(() => {
    const usable = accounts.filter((a) => !a.hidden);
    const t = typed ? norm(value) : "";
    if (!t) return usable;
    const code = usable.filter((a) => a.code.startsWith(t));
    return [...code, ...usable.filter((a) => !code.includes(a) && norm(a.name).includes(t))];
  }, [accounts, value, typed]);
  const pick = (a: Account) => {
    onChange(acctLabel(a), a);
    setOpen(false);
    setTyped(false);
  };
  const bad = Boolean(value.trim()) && !open && !resolveAcct(accounts, value);
  return (
    <div className="ye-ac">
      <input
        id={id}
        className={`ye-in${bad ? " bad" : ""}`}
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={`${id ?? label}-list`}
        aria-invalid={bad}
        autoComplete="off"
        autoFocus={autoFocus}
        placeholder={placeholder}
        value={value}
        onFocus={(e) => {
          e.target.select();
          setTyped(false);
          setOpen(true);
        }}
        onBlur={() => {
          setOpen(false);
          const a = resolveAcct(accounts, value);
          if (a && value !== acctLabel(a)) onChange(acctLabel(a), a);
        }}
        onChange={(e) => {
          setTyped(true);
          setOpen(true);
          setAct(0);
          onChange(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || !open) return;
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setTyped(true);
            setAct((x) => Math.max(0, Math.min(items.length - 1, x + (e.key === "ArrowDown" ? 1 : -1))));
          } else if (e.key === "Enter" && typed && items[act]) {
            e.preventDefault();
            e.stopPropagation();
            pick(items[act]);
          } else if (e.key === "Escape") setOpen(false);
        }}
      />
      {open && items.length > 0 && (
        <ul className="ye-sg" role="listbox" id={`${id ?? label}-list`}>
          {items.map((a, i) => (
            <li
              key={a.name}
              role="option"
              aria-selected={typed && i === act}
              ref={typed && i === act ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(a);
              }}
            >
              <b>{a.code}</b> {a.name}
              <small>{a.section}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
