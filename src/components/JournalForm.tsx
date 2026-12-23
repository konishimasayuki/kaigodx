"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, inputCls, api } from "@/components/ui";
import { todayJST } from "@/lib/tax";
import type { Account, JournalEntry } from "@/lib/types";

type Props = {
  accounts: Account[];
  entry?: JournalEntry;
  onDone?: () => void;
};

function AccountSelect({ accounts, value, onChange, label }: { accounts: Account[]; value: string; onChange: (v: string) => void; label: string }) {
  const groups = ["資産", "負債", "純資産", "収益", "費用"] as const;
  const known = accounts.some((a) => a.name === value);
  return (
    <Field label={label}>
      <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
        {!known && value && <option value={value}>{value}</option>}
        {groups.map((g) => (
          <optgroup key={g} label={g}>
            {accounts
              .filter((a) => a.category === g)
              .map((a) => (
                <option key={a.name} value={a.name}>
                  {a.name}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
    </Field>
  );
}

export default function JournalForm({ accounts, entry, onDone }: Props) {
  const router = useRouter();
  const [date, setDate] = useState(entry?.date ?? todayJST());
  const [debitAccount, setDebitAccount] = useState(entry?.debitAccount ?? "現金");
  const [creditAccount, setCreditAccount] = useState(entry?.creditAccount ?? "売上高");
  const [amount, setAmount] = useState<number | "">(entry?.amount ?? "");
  const [memo, setMemo] = useState(entry?.memo ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const body = { id: entry?.id, date, debitAccount, creditAccount, amount, memo };
    const r = await api("/api/journal", entry ? "PUT" : "POST", body);
    setLoading(false);
    if (!r.ok) return setError(r.message || "登録できませんでした");
    if (!entry) {
      setAmount("");
      setMemo("");
    }
    router.refresh();
    onDone?.();
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3 items-end">
        <Field label="日付">
          <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <AccountSelect accounts={accounts} label="借方科目" value={debitAccount} onChange={setDebitAccount} />
        <AccountSelect accounts={accounts} label="貸方科目" value={creditAccount} onChange={setCreditAccount} />
        <Field label="金額">
          <input type="number" className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value ? Number(e.target.value) : "")} />
        </Field>
        <Field label="摘要(自由入力)">
          <input className={inputCls} value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="例: EC売上" />
        </Field>
        <Button type="submit" disabled={loading}>
          {loading ? "保存中..." : entry ? "更新" : "仕訳登録"}
        </Button>
      </div>
      {error && <p className="text-sm text-red-500 mt-2">{error}</p>}
    </form>
  );
}
