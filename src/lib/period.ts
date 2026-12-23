import { currentFiscalYear, fiscalLabel, fiscalRange } from "./accounting";
import { todayJST } from "./tax";
import type { JournalEntry } from "./types";

// 画面で使う会計年度の一覧と選択中の期間
export function periodFor(fyParam: string | undefined, startMonth: number, entries: JournalEntry[]) {
  const cur = currentFiscalYear(todayJST(), startMonth);
  const set = new Set<number>([cur]);
  for (const e of entries) set.add(currentFiscalYear(e.date, startMonth));
  const years = [...set].sort((a, b) => b - a).map((y) => ({ value: y, label: fiscalLabel(y, startMonth) }));
  const fy = Number(fyParam) || cur;
  return { fy, years, ...fiscalRange(fy, startMonth) };
}
