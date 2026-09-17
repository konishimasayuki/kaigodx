"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const ACCOUNTS = [
  "現金",
  "普通預金",
  "売上高",
  "仕入高",
  "買掛金",
  "売掛金",
  "支払手数料",
  "広告宣伝費",
  "消耗品費",
  "地代家賃",
];

export default function JournalForm() {
  const router = useRouter();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [debitAccount, setDebitAccount] = useState("現金");
  const [creditAccount, setCreditAccount] = useState("売上高");
  const [amount, setAmount] = useState<number | "">("");
  const [memo, setMemo] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!amount) return;
    setLoading(true);
    await fetch("/api/journal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, debitAccount, creditAccount, amount, memo }),
    });
    setLoading(false);
    setAmount("");
    setMemo("");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-2 md:grid-cols-6 gap-3 items-end">
      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">日付</label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">借方科目</label>
        <select
          value={debitAccount}
          onChange={(e) => setDebitAccount(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
        >
          {ACCOUNTS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">貸方科目</label>
        <select
          value={creditAccount}
          onChange={(e) => setCreditAccount(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
        >
          {ACCOUNTS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">金額</label>
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value ? Number(e.target.value) : "")}
          className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
        />
      </div>

      <div className="col-span-2 md:col-span-1">
        <label className="block text-xs font-medium text-slate-500 mb-1">摘要(自由入力)</label>
        <input
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          placeholder="例: EC売上"
          className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="bg-brand hover:bg-brand-dark text-white rounded-lg px-4 py-1.5 text-sm font-semibold disabled:opacity-60"
      >
        {loading ? "登録中..." : "仕訳登録"}
      </button>
    </form>
  );
}
