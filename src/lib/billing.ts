import { docStore, journalStore, settingsStore } from "./store";
import { calcDoc, todayJST, addDays, type ItemInput } from "./tax";
import { buildLines, taxOn } from "./journalTax";
import type { BillingDoc, DocType, JournalEntry, JournalLine, Settings } from "./types";

export const DOC_LABEL: Record<DocType, string> = { quote: "見積書", invoice: "請求書", receipt: "領収書" };
export const STATUSES: Record<DocType, string[]> = {
  quote: ["下書き", "提出済み", "受注", "失注"],
  invoice: ["未入金", "一部入金", "入金済み"],
  receipt: ["発行済み"],
};

export type DocInput = Partial<Omit<BillingDoc, "items">> & { items?: ItemInput[] };

const TEXT_FIELDS = ["customerName", "customerAddress", "subject", "issueDate", "dueDate", "note", "status", "proviso", "method"] as const;

export function applyInput(cur: BillingDoc, body: DocInput, settings: Settings): BillingDoc {
  const doc: BillingDoc = { ...cur };
  for (const f of TEXT_FIELDS) {
    const v = body[f];
    if (v !== undefined) (doc as Record<string, unknown>)[f] = String(v).slice(0, 1000);
  }
  if (body.customerHonorific === "様" || body.customerHonorific === "御中") doc.customerHonorific = body.customerHonorific;
  if (body.items) {
    const c = calcDoc(body.items, settings.docs.rounding);
    Object.assign(doc, c);
  }
  return doc;
}

// 帳票から作る仕訳。伝票Noは addJournals で振る
export type NewJournal = Omit<JournalEntry, "no">;
export function newJournal(date: string, lines: JournalLine[], memo: string, docId: string): NewJournal {
  return { id: `j${Date.now()}${Math.random().toString(36).slice(2, 6)}`, date, lines, memo, docId, createdAt: new Date().toISOString() };
}

export async function addJournals(entries: NewJournal[]) {
  if (!entries.length) return;
  const list = await journalStore.list();
  let no = Math.max(0, ...list.map((j) => j.no));
  await journalStore.save([...entries.map((e) => ({ ...e, no: ++no })), ...list]);
}

export async function removeJournals(ids: string[]) {
  if (!ids.length) return;
  const set = new Set(ids);
  const list = await journalStore.list();
  await journalStore.save(list.filter((j) => !set.has(j.id)));
}

// 売上仕訳の行(請求書:売掛金/売上高、単独の領収書:現金or普通預金/売上高)。課税事業者は税率ごとに売上を分ける
export function salesLines(doc: BillingDoc, s: Settings): JournalLine[] {
  const a = s.accounting;
  const debit = doc.type === "invoice" ? a.receivableAccount : doc.method === "現金" ? a.cashAccount : a.depositAccount;
  const sales = taxOn(a)
    ? doc.groups.filter((g) => g.base + g.tax > 0).map((g) => ({ side: "credit" as const, account: a.salesAccount, amount: g.base + g.tax, tax: g.rate === 0 ? ("SN" as const) : (`S${g.rate}` as "S10" | "S8"), taxAmount: g.tax }))
    : [{ side: "credit" as const, account: a.salesAccount, amount: doc.total }];
  return [{ side: "debit", account: debit, amount: doc.total }, ...buildLines(sales, a)];
}

export function salesJournalFor(doc: BillingDoc, s: Settings): NewJournal | null {
  if (!s.docs.autoJournal || doc.total <= 0) return null;
  if (doc.type !== "invoice" && !(doc.type === "receipt" && !doc.fromId)) return null;
  return newJournal(doc.issueDate, salesLines(doc, s), `${doc.customerName} ${doc.no}`, doc.id);
}

export async function createDoc(type: DocType, body: DocInput, extra: Partial<BillingDoc> = {}) {
  const s = await settingsStore.get();
  const issueDate = body.issueDate || todayJST();
  const prefix = type === "quote" ? s.docs.quotePrefix : type === "invoice" ? s.docs.invoicePrefix : s.docs.receiptPrefix;
  const days = type === "quote" ? s.docs.quoteValidDays : type === "invoice" ? s.docs.invoiceDueDays : 0;
  const base: BillingDoc = {
    id: `d${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
    type,
    no: await docStore.nextNo(prefix, type, issueDate),
    issueDate,
    dueDate: days ? addDays(issueDate, days) : "",
    customerName: "",
    customerHonorific: "御中",
    customerAddress: "",
    subject: "",
    items: [],
    groups: [],
    subtotal: 0,
    tax: 0,
    total: 0,
    note: "",
    status: STATUSES[type][0],
    ...(type === "invoice" ? { payments: [], paid: 0 } : {}),
    ...(type === "receipt" ? { proviso: "お品代として", method: "現金" } : {}),
    createdAt: new Date().toISOString(),
    ...extra,
  };
  const doc = applyInput(base, { ...body, issueDate }, s);
  const j = salesJournalFor(doc, s);
  if (j) {
    doc.journalIds = [j.id];
    await addJournals([j]);
  }
  const list = await docStore.list();
  await docStore.save([doc, ...list]);
  return doc;
}

export async function findDoc(id: string) {
  const list = await docStore.list();
  return { list, doc: list.find((d) => d.id === id) };
}
