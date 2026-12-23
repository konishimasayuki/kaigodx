import { Suspense } from "react";
import { journalStore, accountStore, settingsStore } from "@/lib/store";
import { PageTitle, Card, Table } from "@/components/ui";
import PeriodSelect from "@/components/accounting/PeriodSelect";
import AccountPicker from "@/components/accounting/AccountPicker";
import { ledger } from "@/lib/accounting";
import { periodFor } from "@/lib/period";
import { yen } from "@/lib/tax";

export default async function LedgerPage({ searchParams }: { searchParams: Promise<{ fy?: string; account?: string }> }) {
  const { fy: fyParam, account: accParam } = await searchParams;
  const [entries, accounts, s] = await Promise.all([journalStore.list(), accountStore.list(), settingsStore.get()]);
  const p = periodFor(fyParam, s.accounting.fiscalStartMonth, entries);
  const account = accounts.find((a) => a.name === accParam) ?? accounts.find((a) => a.name === s.accounting.cashAccount) ?? accounts[0];
  const { opening, lines } = ledger(entries, account, p.from, p.to);
  const dr = lines.reduce((t, l) => t + (l.side === "借方" ? l.amount : 0), 0);
  const cr = lines.reduce((t, l) => t + (l.side === "貸方" ? l.amount : 0), 0);
  const closing = lines.at(-1)?.balance ?? opening;

  return (
    <div>
      <PageTitle title="総勘定元帳" subtitle="勘定科目ごとの動きと残高" />
      <Suspense>
        <PeriodSelect years={p.years} current={p.fy} extra={<AccountPicker accounts={accounts} current={account.name} />} />
      </Suspense>
      <Card>
        <div className="px-4 pt-4 pb-2 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-700">
            {account.code} {account.name}({account.category})
          </h2>
          <p className="text-xs text-slate-500">
            期首残高 {yen(opening)} / 期末残高 <span className="font-bold text-slate-800">{yen(closing)}</span>
          </p>
        </div>
        <Table headers={["日付", "相手科目", "摘要", "借方", "貸方", "残高"]}>
          <tr className="bg-slate-50/60">
            <td className="px-4 py-2 text-slate-400" colSpan={5}>
              前期より繰越
            </td>
            <td className="px-4 py-2 text-right">{yen(opening)}</td>
          </tr>
          {lines.map((l) => (
            <tr key={l.id}>
              <td className="px-4 py-2.5 whitespace-nowrap">{l.date}</td>
              <td className="px-4 py-2.5">{l.counter}</td>
              <td className="px-4 py-2.5 text-slate-500">{l.memo}</td>
              <td className="px-4 py-2.5 text-right whitespace-nowrap">{l.side === "借方" ? yen(l.amount) : ""}</td>
              <td className="px-4 py-2.5 text-right whitespace-nowrap">{l.side === "貸方" ? yen(l.amount) : ""}</td>
              <td className="px-4 py-2.5 text-right whitespace-nowrap font-medium">{yen(l.balance)}</td>
            </tr>
          ))}
          <tr className="font-bold border-t-2 border-slate-200">
            <td className="px-4 py-2.5" colSpan={3}>
              合計
            </td>
            <td className="px-4 py-2.5 text-right">{yen(dr)}</td>
            <td className="px-4 py-2.5 text-right">{yen(cr)}</td>
            <td className="px-4 py-2.5 text-right">{yen(closing)}</td>
          </tr>
        </Table>
      </Card>
    </div>
  );
}
