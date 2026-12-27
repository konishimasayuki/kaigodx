import { NextRequest, NextResponse } from "next/server";
import { accountStore, settingsStore } from "@/lib/store";
import { fillAccount } from "@/lib/books";
import { SIMPLE } from "@/lib/journalTax";
import { cleanColor, cleanTpl } from "@/lib/templates";
import type { Settings } from "@/lib/types";

// 設定によって必要になる科目(仮払・仮受消費税、法人の資本金など)がなければ足す
async function ensureTaxAccounts(a: Settings["accounting"]) {
  const need: [string, string, "資産" | "負債" | "純資産"][] = [];
  if (a.taxMode !== "exempt" && a.taxMethod === "excluded") need.push(["160", "仮払消費税", "資産"], ["250", "仮受消費税", "負債"]);
  if (a.entity === "法人") need.push(["320", "資本金", "純資産"], ["330", "繰越利益剰余金", "純資産"]);
  const list = await accountStore.list();
  const add = need.filter(([, name]) => !list.some((x) => x.name === name));
  if (!add.length) return;
  const codes = new Set(list.map((x) => x.code));
  for (const [c, name, category] of add) {
    let code = c;
    while (codes.has(code)) code = String(Number(code) + 1);
    codes.add(code);
    list.push(fillAccount({ code, name, category }));
  }
  await accountStore.save(list.sort((x, y) => x.code.localeCompare(y.code)));
}

export async function GET() {
  const s = await settingsStore.get();
  return NextResponse.json({ ok: true, data: s });
}

export async function PUT(req: NextRequest) {
  const body = (await req.json()) as Partial<Settings>;
  const cur = await settingsStore.get();
  const next: Settings = {
    shop: {
      shipping: Math.max(0, Math.min(100000, Math.round(Number(body.shop?.shipping ?? cur.shop.shipping) || 0))),
      showContact: (body.shop?.showContact ?? cur.shop.showContact) === true,
    },
    company: { ...cur.company, ...(body.company ?? {}) },
    docs: {
      ...cur.docs,
      ...(body.docs ?? {}),
      templates: { ...cur.docs.templates, ...(body.docs?.templates ?? {}) },
      colors: { ...cur.docs.colors, ...(body.docs?.colors ?? {}) },
      showSeal: { ...cur.docs.showSeal, ...(body.docs?.showSeal ?? {}) },
    },
    accounting: { ...cur.accounting, ...(body.accounting ?? {}) },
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
  const a = next.accounting;
  a.fiscalStartMonth = m >= 1 && m <= 12 ? m : 1;
  a.entity = a.entity === "法人" ? "法人" : "個人";
  a.firstFy = Number(a.firstFy) >= 1900 && Number(a.firstFy) <= 2200 ? Math.floor(Number(a.firstFy)) : 0;
  if (!["exempt", "simple", "standard"].includes(a.taxMode)) a.taxMode = "exempt";
  a.taxMethod = a.taxMethod === "excluded" ? "excluded" : "included";
  a.simpleType = SIMPLE[Number(a.simpleType)] ? Number(a.simpleType) : 2;
  await ensureTaxAccounts(a);
  await settingsStore.save(next);
  return NextResponse.json({ ok: true, data: next });
}
