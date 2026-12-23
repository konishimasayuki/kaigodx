import { Suspense } from "react";
import Link from "next/link";
import { journalStore, accountStore, settingsStore } from "@/lib/store";
import { PageTitle, Card, Table } from "@/components/ui";
import PeriodSelect from "@/components/accounting/PeriodSelect";
import { CATEGORIES, trialBalance } from "@/lib/accounting";
import { periodFor } from "@/lib/period";
import { yen } from "@/lib/tax";

export default async function TrialPage({ searchParams }: { searchParams: Promise<{ fy?: string }> }) {
  const { fy: fyParam } = await searchParams;
  const [entries, accounts, s] = await Promise.all([journalStore.list(), accountStore.list(), settingsStore.get()]);
  const p = periodFor(fyParam, s.accounting.fiscalStartMonth, entries);
  // 貸借科目は期首からの累計、損益科目は期中のみ
  const bs = trialBalance(entries, accounts, undefined, p.to).filter((r) => ["資産", "負債", "純資産"].includes(r.account.category));
  const pl = trialBalance(entries, accounts, p.from, p.to).filter((r) => ["収益", "費用"].includes(r.account.category));
  const rows = [...bs, ...pl];
  const dr = rows.reduce((t, r) => t + r.debit, 0);
  const cr = rows.reduce((t, r) => t + r.credit, 0);

  return (
    <div>
      <PageTitle title="試算表" subtitle="勘定科目ごとの借方・貸方の合計と残高" />
      <Suspense>
        <PeriodSelect years={p.years} current={p.fy} />
      </Suspense>
      <Card>
        <Table headers={["区分", "コード", "勘定科目", "借方合計", "貸方合計", "残高"]}>
          {CATEGORIES.flatMap((c) =>
            rows
              .filter((r) => r.account.category === c)
              .map((r) => (
                <tr key={r.account.name}>
                  <td className="px-4 py-2.5 text-slate-400">{c}</td>
                  <td className="px-4 py-2.5 text-slate-400">{r.account.code}</td>
                  <td className="px-4 py-2.5">
                    <Link className="text-brand hover:underline" href={`/accounting/ledger?fy=${p.fy}&account=${encodeURIComponent(r.account.name)}`}>
                      {r.account.name}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5 text-right">{yen(r.debit)}</td>
                  <td className="px-4 py-2.5 text-right">{yen(r.credit)}</td>
                  <td className="px-4 py-2.5 text-right font-medium">{yen(r.balance)}</td>
                </tr>
              ))
          )}
          <tr className="font-bold border-t-2 border-slate-200">
            <td className="px-4 py-2.5" colSpan={3}>
              合計
            </td>
            <td className="px-4 py-2.5 text-right">{yen(dr)}</td>
            <td className="px-4 py-2.5 text-right">{yen(cr)}</td>
            <td className="px-4 py-2.5 text-right text-xs font-normal">{dr === cr ? "貸借一致" : "貸借不一致"}</td>
          </tr>
        </Table>
      </Card>
    </div>
  );
}
