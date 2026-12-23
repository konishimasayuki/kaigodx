import { NextRequest, NextResponse } from "next/server";
import { settingsStore } from "@/lib/store";
import { cleanColor, cleanTpl } from "@/lib/templates";
import type { Settings } from "@/lib/types";

// パスワードは返さない
export async function GET() {
  const s = await settingsStore.get();
  return NextResponse.json({ ok: true, data: { ...s, login: { username: s.login.username, password: "" } } });
}

export async function PUT(req: NextRequest) {
  const body = (await req.json()) as Partial<Settings>;
  const cur = await settingsStore.get();
  const next: Settings = {
    company: { ...cur.company, ...(body.company ?? {}) },
    docs: {
      ...cur.docs,
      ...(body.docs ?? {}),
      templates: { ...cur.docs.templates, ...(body.docs?.templates ?? {}) },
      colors: { ...cur.docs.colors, ...(body.docs?.colors ?? {}) },
      showSeal: { ...cur.docs.showSeal, ...(body.docs?.showSeal ?? {}) },
    },
    accounting: { ...cur.accounting, ...(body.accounting ?? {}) },
    login: cur.login,
  };
  next.docs.quoteValidDays = Math.max(0, Math.min(365, Number(next.docs.quoteValidDays) || 0));
  next.docs.invoiceDueDays = Math.max(0, Math.min(365, Number(next.docs.invoiceDueDays) || 0));
  if (!["floor", "round", "ceil"].includes(next.docs.rounding)) next.docs.rounding = "floor";
  if (![10, 8, 0].includes(Number(next.docs.defaultRate))) next.docs.defaultRate = 10;
  next.docs.defaultRate = Number(next.docs.defaultRate) as 10 | 8 | 0;
  for (const t of ["quote", "invoice", "receipt"] as const) {
    next.docs.templates[t] = cleanTpl(next.docs.templates[t]) ?? 3;
    next.docs.colors[t] = cleanColor(next.docs.colors[t]);
    next.docs.showSeal[t] = next.docs.showSeal[t] !== false;
  }
  const m = Number(next.accounting.fiscalStartMonth);
  next.accounting.fiscalStartMonth = m >= 1 && m <= 12 ? m : 1;
  await settingsStore.save(next);
  return NextResponse.json({ ok: true, data: { ...next, login: { username: next.login.username, password: "" } } });
}
