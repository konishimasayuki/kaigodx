"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

type Props = { years: { value: number; label: string }[]; current: number; extra?: React.ReactNode };

// 会計年度の切り替え(?fy=2026)
export default function PeriodSelect({ years, current, extra }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      <label className="text-xs font-medium text-slate-500">会計年度</label>
      <select
        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
        value={current}
        onChange={(e) => {
          const q = new URLSearchParams(params.toString());
          q.set("fy", e.target.value);
          router.push(`${pathname}?${q.toString()}`);
        }}
      >
        {years.map((y) => (
          <option key={y.value} value={y.value}>
            {y.label}
          </option>
        ))}
      </select>
      {extra}
    </div>
  );
}
