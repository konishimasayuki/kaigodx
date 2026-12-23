import { Suspense } from "react";
import { journalStore, accountStore, settingsStore } from "@/lib/store";
import { PageTitle, Card } from "@/components/ui";
import JournalForm from "@/components/JournalForm";
import JournalBook from "@/components/accounting/JournalBook";
import PeriodSelect from "@/components/accounting/PeriodSelect";
import { inRange } from "@/lib/accounting";
import { periodFor } from "@/lib/period";

export default async function JournalPage({ searchParams }: { searchParams: Promise<{ fy?: string }> }) {
  const { fy: fyParam } = await searchParams;
  const [entries, accounts, s] = await Promise.all([journalStore.list(), accountStore.list(), settingsStore.get()]);
  const p = periodFor(fyParam, s.accounting.fiscalStartMonth, entries);
  const shown = entries
    .filter((e) => inRange(e, p.from, p.to))
    .sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)));

  return (
    <div>
      <PageTitle title="仕訳入力・仕訳帳" subtitle="日々の取引を記帳します。請求書・領収書の仕訳は自動で入ります" />
      <Card className="p-4 mb-6">
        <h2 className="text-sm font-bold text-slate-700 mb-3">新規仕訳</h2>
        <JournalForm accounts={accounts} />
      </Card>
      <Suspense>
        <PeriodSelect years={p.years} current={p.fy} />
      </Suspense>
      <JournalBook entries={shown} accounts={accounts} />
    </div>
  );
}
