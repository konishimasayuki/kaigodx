import { Suspense } from "react";
import { journalStore, accountStore, settingsStore } from "@/lib/store";
import { PageTitle, Card, StatCard } from "@/components/ui";
import PeriodSelect from "@/components/accounting/PeriodSelect";
import { trialBalance, type BalanceRow } from "@/lib/accounting";
import { periodFor } from "@/lib/period";
import { yen } from "@/lib/tax";

function Section({ title, rows, total, totalLabel }: { title: string; rows: BalanceRow[]; total: number; totalLabel: string }) {
  return (
    <div className="mb-4">
      <p className="text-xs font-bold text-slate-500 px-4 py-1.5 bg-slate-50">{title}</p>
      {rows.map((r) => (
        <div key={r.account.name} className="flex justify-between px-4 py-1.5 text-sm border-b border-slate-100">
          <span>{r.account.name}</span>
          <span>{yen(r.balance)}</span>
        </div>
      ))}
      {rows.length === 0 && <p className="px-4 py-1.5 text-sm text-slate-400">なし</p>}
      <div className="flex justify-between px-4 py-1.5 text-sm font-bold">
        <span>{totalLabel}</span>
        <span>{yen(total)}</span>
      </div>
    </div>
  );
}

export default async function StatementsPage({ searchParams }: { searchParams: Promise<{ fy?: string }> }) {
  const { fy: fyParam } = await searchParams;
  const [entries, accounts, s] = await Promise.all([journalStore.list(), accountStore.list(), settingsStore.get()]);
  const p = periodFor(fyParam, s.accounting.fiscalStartMonth, entries);

  const pl = trialBalance(entries, accounts, p.from, p.to);
  const revenue = pl.filter((r) => r.account.category === "収益");
  const expense = pl.filter((r) => r.account.category === "費用");
  const revTotal = revenue.reduce((t, r) => t + r.balance, 0);
  const expTotal = expense.reduce((t, r) => t + r.balance, 0);
  const profit = revTotal - expTotal;

  // 貸借対照表: 期末時点の累計。前期までの利益は「繰越利益」として純資産に含める
  const all = trialBalance(entries, accounts, undefined, p.to);
  const assets = all.filter((r) => r.account.category === "資産");
  const liabilities = all.filter((r) => r.account.category === "負債");
  const equity = all.filter((r) => r.account.category === "純資産");
  const prior = trialBalance(entries, accounts, undefined, (() => {
    const d = new Date(`${p.from}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().slice(0, 10);
  })());
  const priorProfit = prior.filter((r) => r.account.category === "収益").reduce((t, r) => t + r.balance, 0) - prior.filter((r) => r.account.category === "費用").reduce((t, r) => t + r.balance, 0);
  const aTotal = assets.reduce((t, r) => t + r.balance, 0);
  const lTotal = liabilities.reduce((t, r) => t + r.balance, 0);
  const eTotal = equity.reduce((t, r) => t + r.balance, 0) + priorProfit + profit;

  return (
    <div>
      <PageTitle title="決算書(損益計算書・貸借対照表)" subtitle="仕訳から自動で集計します" />
      <Suspense>
        <PeriodSelect years={p.years} current={p.fy} />
      </Suspense>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard label="売上・収益" value={yen(revTotal)} />
        <StatCard label="費用" value={yen(expTotal)} />
        <StatCard label={profit >= 0 ? "当期利益" : "当期損失"} value={yen(profit)} />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="pb-2">
          <h2 className="text-sm font-bold text-slate-700 px-4 pt-4 pb-3">損益計算書</h2>
          <Section title="収益" rows={revenue} total={revTotal} totalLabel="収益合計" />
          <Section title="費用" rows={expense} total={expTotal} totalLabel="費用合計" />
          <div className="flex justify-between px-4 py-2 text-base font-bold border-t-2 border-slate-200 mx-0">
            <span>{profit >= 0 ? "当期利益" : "当期損失"}</span>
            <span>{yen(profit)}</span>
          </div>
        </Card>

        <Card className="pb-2">
          <h2 className="text-sm font-bold text-slate-700 px-4 pt-4 pb-3">貸借対照表({p.to.replace(/-/g, "/")}時点)</h2>
          <Section title="資産" rows={assets} total={aTotal} totalLabel="資産合計" />
          <Section title="負債" rows={liabilities} total={lTotal} totalLabel="負債合計" />
          <div className="mb-2">
            <p className="text-xs font-bold text-slate-500 px-4 py-1.5 bg-slate-50">純資産</p>
            {equity.map((r) => (
              <div key={r.account.name} className="flex justify-between px-4 py-1.5 text-sm border-b border-slate-100">
                <span>{r.account.name}</span>
                <span>{yen(r.balance)}</span>
              </div>
            ))}
            {priorProfit !== 0 && (
              <div className="flex justify-between px-4 py-1.5 text-sm border-b border-slate-100">
                <span>繰越利益(前期まで)</span>
                <span>{yen(priorProfit)}</span>
              </div>
            )}
            <div className="flex justify-between px-4 py-1.5 text-sm border-b border-slate-100">
              <span>当期利益</span>
              <span>{yen(profit)}</span>
            </div>
            <div className="flex justify-between px-4 py-1.5 text-sm font-bold">
              <span>純資産合計</span>
              <span>{yen(eTotal)}</span>
            </div>
          </div>
          <div className="flex justify-between px-4 py-2 text-sm font-bold border-t-2 border-slate-200">
            <span>負債・純資産合計</span>
            <span>{yen(lTotal + eTotal)}</span>
          </div>
          <p className="px-4 text-xs text-slate-400">{aTotal === lTotal + eTotal ? "資産合計と一致しています" : "資産合計と一致していません(仕訳を確認してください)"}</p>
        </Card>
      </div>
    </div>
  );
}
