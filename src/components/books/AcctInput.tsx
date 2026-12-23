"use client";

import { useMemo, useRef, useState } from "react";
import { searchKeys, toRomaji } from "@/lib/kana";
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
  if (inc.length) return inc.length === 1 ? inc[0] : undefined;
  // よみがな(ひらがな・カタカナ・ローマ字)。使用しない科目は選ばない
  const r = toRomaji(t);
  const usable = accounts.filter((a) => r && !a.hidden && a.kana);
  const same = usable.filter((a) => toRomaji(a.kana!) === r);
  const hit = same.length ? same : usable.filter((a) => searchKeys(t).some((k) => toRomaji(a.kana!).startsWith(k)));
  return hit.length === 1 ? hit[0] : undefined;
}

// 候補の並び: コードの頭 → よみ・名前の頭 → 名前の途中 → よみの途中(2文字以上のとき)
export function searchAccts(accounts: Account[], text: string): Account[] {
  const t = norm(text);
  if (!t) return accounts;
  const keys = searchKeys(t);
  const rank = (a: Account) => {
    const name = norm(a.name);
    const yomi = [toRomaji(a.kana ?? ""), toRomaji(a.name)];
    if (a.code.startsWith(t)) return 0;
    if (name.startsWith(t) || yomi.some((y) => keys.some((k) => y.startsWith(k)))) return 1;
    if (name.includes(t)) return 2;
    return keys[0]?.length >= 2 && yomi.some((y) => y.includes(keys[0])) ? 3 : -1;
  };
  return accounts
    .map((a) => ({ a, k: rank(a) }))
    .filter((x) => x.k >= 0)
    .sort((x, y) => x.k - y.k)
    .map((x) => x.a);
}

type Props = { accounts: Account[]; value: string; onChange: (text: string, picked?: Account) => void; label: string; placeholder?: string; autoFocus?: boolean; id?: string };

// 勘定科目の入力欄。コード・名前・よみがな・ローマ字の一部を打つと候補が出る(↑↓とEnter、またはタップで選ぶ)
export default function AcctInput({ accounts, value, onChange, label, placeholder, autoFocus, id }: Props) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false);
  const [act, setAct] = useState(0);
  const items = useMemo(() => {
    const usable = accounts.filter((a) => !a.hidden);
    return typed ? searchAccts(usable, value) : usable;
  }, [accounts, value, typed]);
  const input = useRef<HTMLInputElement>(null);
  const composing = useRef(false);
  const pick = (a: Account) => {
    // 変換を確定する前に候補を選んだときは、打ちかけの文字が残らないように変換を終わらせる
    if (composing.current && input.current) {
      input.current.blur();
      input.current.focus();
    }
    onChange(acctLabel(a), a);
    setOpen(false);
    setTyped(false);
  };
  const bad = Boolean(value.trim()) && !open && !resolveAcct(accounts, value);
  return (
    <div className="ye-ac">
      <input
        id={id}
        ref={input}
        onCompositionStart={() => (composing.current = true)}
        onCompositionEnd={() => (composing.current = false)}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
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
