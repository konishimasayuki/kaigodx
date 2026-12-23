import { docStore, journalStore, settingsStore } from "./store";
import { calcDoc, todayJST, addDays, type ItemInput } from "./tax";
import type { BillingDoc, DocType, JournalEntry, Settings } from "./types";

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

function newJournal(date: string, debit: string, credit: string, amount: number, memo: string, docId: string): JournalEntry {
  return {
    id: `j${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
    date,
    debitAccount: debit,
    creditAccount: credit,
    amount,
    memo,
    docId,
    createdAt: new Date().toISOString(),
  };
}

export async function addJournals(entries: JournalEntry[]) {
  if (!entries.length) return;
  const list = await journalStore.list();
  await journalStore.save([...entries, ...list]);
}

export async function removeJournals(ids: string[]) {
  if (!ids.length) return;
  const set = new Set(ids);
  const list = await journalStore.list();
  await journalStore.save(list.filter((j) => !set.has(j.id)));
}

// 帳票の売上仕訳を作成(請求書:売掛金/売上高、単独の領収書:現金or普通預金/売上高)
export function salesJournalFor(doc: BillingDoc, s: Settings): JournalEntry | null {
  if (!s.docs.autoJournal || doc.total <= 0) return null;
  const a = s.accounting;
  if (doc.type === "invoice") return newJournal(doc.issueDate, a.receivableAccount, a.salesAccount, doc.total, `${doc.customerName} ${doc.no}`, doc.id);
  if (doc.type === "receipt" && !doc.fromId) {
    const debit = doc.method === "現金" ? a.cashAccount : a.depositAccount;
    return newJournal(doc.issueDate, debit, a.salesAccount, doc.total, `${doc.customerName} ${doc.no}`, doc.id);
  }
  return null;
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
