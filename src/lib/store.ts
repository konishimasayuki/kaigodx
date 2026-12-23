import { redis, redisEnabled } from "./redis";
import type { Product, JournalEntry, StockMovement, Consultation, Order, Settings, Account, BillingDoc } from "./types";
import { calcDoc } from "./tax";

const KEYS = {
  products: "kaigodx:products",
  journal: "kaigodx:journal",
  stock: "kaigodx:stock",
  consultations: "kaigodx:consultations",
  orders: "kaigodx:orders",
  seeded: "kaigodx:seeded",
};

// Upstash未設定の開発中でも動くよう、プロセス内メモリにフォールバックする。
// 本番(Vercel)では環境変数を設定し、redisEnabled=true の経路が使われる。
// (画面とAPIで同じデータを見るよう、プロセス全体で1つにする)
const g = globalThis as unknown as { __kaigodxMemory?: Record<string, unknown> };
const memory: Record<string, unknown> = (g.__kaigodxMemory ??= {});

async function getList<T>(key: string): Promise<T[]> {
  if (redisEnabled) {
    const data = await redis.get<T[]>(key);
    return data ?? [];
  }
  return (memory[key] as T[]) ?? [];
}

async function setList<T>(key: string, data: T[]): Promise<void> {
  if (redisEnabled) {
    await redis.set(key, data);
    return;
  }
  memory[key] = data;
}

export const productStore = {
  list: () => getList<Product>(KEYS.products),
  save: (items: Product[]) => setList(KEYS.products, items),
};

export const journalStore = {
  list: () => getList<JournalEntry>(KEYS.journal),
  save: (items: JournalEntry[]) => setList(KEYS.journal, items),
};

export const stockStore = {
  list: () => getList<StockMovement>(KEYS.stock),
  save: (items: StockMovement[]) => setList(KEYS.stock, items),
};

export const consultationStore = {
  list: () => getList<Consultation>(KEYS.consultations),
  save: (items: Consultation[]) => setList(KEYS.consultations, items),
};

export const orderStore = {
  list: () => getList<Order>(KEYS.orders),
  save: (items: Order[]) => setList(KEYS.orders, items),
};

async function getSeeded(): Promise<boolean> {
  if (redisEnabled) {
    return Boolean(await redis.get<boolean>(KEYS.seeded));
  }
  return Boolean(memory[KEYS.seeded]);
}

async function setSeeded(): Promise<void> {
  if (redisEnabled) {
    await redis.set(KEYS.seeded, true);
    return;
  }
  memory[KEYS.seeded] = true;
}

export async function ensureSeeded() {
  const seeded = await getSeeded();
  if (seeded) return;

  const now = new Date().toISOString();

  const products: Product[] = [
    { id: "p1", name: "食事エプロン ポケット付 ジュニア", category: "お食事", price: 3300, stock: 24, sku: "CD-EP-001", description: "防水加工の子供用食事エプロン。ポケット付きでこぼれをキャッチ。", createdAt: now },
    { id: "p2", name: "すべり止めマット", category: "お食事", price: 1200, stock: 40, sku: "CD-MT-002", description: "食器のすべり止め用マット。", createdAt: now },
    { id: "p3", name: "とろみ調整食品 500g", category: "とろみ調整", price: 2093, stock: 60, sku: "TR-FB-003", description: "飲み込みをサポートするとろみ剤。", createdAt: now },
    { id: "p4", name: "胃ろうチューブブラシ ストレート", category: "医療ケア・衛生用品", price: 880, stock: 15, sku: "PI-TB-004", description: "胃ろうチューブ用の洗浄ブラシ。", createdAt: now },
    { id: "p5", name: "抜管防止ミトン", category: "医療ケア・衛生用品", price: 4180, stock: 10, sku: "NA-MT-005", description: "小児用の抜管防止ミトン。消臭・抗菌加工。", createdAt: now },
    { id: "p6", name: "車いすマークホルダー", category: "車いす関連", price: 2100, stock: 18, sku: "CE-WM-006", description: "ベビーカー・バギー用の車いすマークホルダー。", createdAt: now },
    { id: "p7", name: "防水シーツ", category: "トイレ・排泄", price: 1800, stock: 30, sku: "TL-SH-007", description: "洗濯機で洗える防水シーツ。", createdAt: now },
    { id: "p8", name: "保護帽子", category: "衣料品", price: 3960, stock: 12, sku: "KY-HG-008", description: "転倒時の頭部保護用の帽子。", createdAt: now },
    { id: "p9", name: "自助具 スプーン・フォークセット", category: "お食事", price: 1980, stock: 25, sku: "AL-SP-009", description: "握りやすい形状の自助具カトラリー。", createdAt: now },
    { id: "p10", name: "介護食 粥ゼリーの素 2kg", category: "食品・栄養補助", price: 7000, stock: 8, sku: "MY-KZ-010", description: "国産米粉使用のお粥ゼリーの素。", createdAt: now },
  ];

  const stock: StockMovement[] = [
    { id: "s1", productId: "p1", productName: "食事エプロン ポケット付 ジュニア", type: "in", quantity: 30, memo: "初回仕入", createdAt: now },
    { id: "s2", productId: "p1", productName: "食事エプロン ポケット付 ジュニア", type: "out", quantity: 6, memo: "EC販売分", createdAt: now },
    { id: "s3", productId: "p3", productName: "とろみ調整食品 500g", type: "in", quantity: 80, memo: "初回仕入", createdAt: now },
    { id: "s4", productId: "p3", productName: "とろみ調整食品 500g", type: "out", quantity: 20, memo: "EC販売分", createdAt: now },
    { id: "s5", productId: "p10", productName: "介護食 粥ゼリーの素 2kg", type: "adjust", quantity: -2, memo: "棚卸し差異", createdAt: now },
  ];

  const journal: JournalEntry[] = [
    { id: "j1", date: now.slice(0, 10), debitAccount: "現金", creditAccount: "売上高", amount: 16500, memo: "EC売上(食事エプロン他)", createdAt: now },
    { id: "j2", date: now.slice(0, 10), debitAccount: "仕入高", creditAccount: "買掛金", amount: 84000, memo: "とろみ調整食品 仕入", createdAt: now },
    { id: "j3", date: now.slice(0, 10), debitAccount: "支払手数料", creditAccount: "現金", amount: 594, memo: "Stripe決済手数料", createdAt: now },
  ];

  const consultations: Consultation[] = [
    { id: "c1", customerName: "山田様", date: now.slice(0, 10), time: "10:00", status: "予約済", memo: "食事介助についての相談", createdAt: now },
    { id: "c2", customerName: "佐藤様", date: now.slice(0, 10), time: "14:00", status: "完了", memo: "胃ろうケアの相談", createdAt: now },
    { id: "c3", customerName: "鈴木様", date: now.slice(0, 10), time: "16:30", status: "予約済", memo: "車いす選定について", createdAt: now },
  ];

  const orders: Order[] = [
    { id: "o1", orderNo: "ORD-1001", customerName: "田中様", items: "食事エプロン ポケット付 ジュニア ×2", amount: 6600, channel: "自社EC", status: "発送済", createdAt: now },
    { id: "o2", orderNo: "ORD-1002", customerName: "高橋様", items: "とろみ調整食品 500g ×3", amount: 6279, channel: "楽天市場", status: "処理中", createdAt: now },
    { id: "o3", orderNo: "ORD-1003", customerName: "伊藤様", items: "抜管防止ミトン ×1", amount: 4180, channel: "自社EC", status: "完了", createdAt: now },
  ];

  await productStore.save(products);
  await stockStore.save(stock);
  await journalStore.save(journal);
  await consultationStore.save(consultations);
  await orderStore.save(orders);
  await setSeeded();
}

// ===================================================================
// 帳票・設定・勘定科目(v2で追加)
// ===================================================================

const KEYS2 = {
  settings: "kaigodx:settings",
  seal: "kaigodx:seal",
  accounts: "kaigodx:accounts",
  docs: "kaigodx:docs",
  seq: (type: string, year: string) => `kaigodx:seq:${type}:${year}`,
  seededV2: "kaigodx:seeded:v2",
};

async function getObj<T>(key: string): Promise<T | null> {
  if (redisEnabled) return (await redis.get<T>(key)) ?? null;
  return (memory[key] as T) ?? null;
}
async function setObj<T>(key: string, v: T): Promise<void> {
  if (redisEnabled) {
    await redis.set(key, v);
    return;
  }
  memory[key] = v;
}
async function incr(key: string): Promise<number> {
  if (redisEnabled) return await redis.incr(key);
  const n = ((memory[key] as number) ?? 0) + 1;
  memory[key] = n;
  return n;
}

export const DEFAULT_SETTINGS: Settings = {
  company: {
    name: "KOU+(コウプラス)",
    owner: "大藪 千佳",
    zip: "",
    address: "福岡県筑後市尾島442-1",
    tel: "080-3988-0924",
    email: "",
    invoiceNo: "",
    bankInfo: "",
  },
  docs: {
    quotePrefix: "Q",
    invoicePrefix: "INV",
    receiptPrefix: "R",
    quoteValidDays: 30,
    invoiceDueDays: 30,
    rounding: "floor",
    defaultRate: 10,
    noteQuote: "",
    noteInvoice: "お振込手数料はご負担をお願いいたします。",
    noteReceipt: "",
    templates: { quote: 3, invoice: 3, receipt: 3 },
    colors: { quote: "", invoice: "", receipt: "" },
    showSeal: { quote: true, invoice: true, receipt: true },
    autoJournal: true,
  },
  accounting: {
    fiscalStartMonth: 1,
    taxpayer: "免税",
    salesAccount: "売上高",
    receivableAccount: "売掛金",
    depositAccount: "普通預金",
    cashAccount: "現金",
  },
  login: { username: "a", password: "a" },
};

export const DEFAULT_ACCOUNTS: Account[] = [
  { code: "100", name: "現金", category: "資産" },
  { code: "110", name: "普通預金", category: "資産" },
  { code: "120", name: "売掛金", category: "資産" },
  { code: "130", name: "商品", category: "資産" },
  { code: "140", name: "前払金", category: "資産" },
  { code: "150", name: "事業主貸", category: "資産" },
  { code: "200", name: "買掛金", category: "負債" },
  { code: "210", name: "未払金", category: "負債" },
  { code: "220", name: "預り金", category: "負債" },
  { code: "230", name: "借入金", category: "負債" },
  { code: "300", name: "元入金", category: "純資産" },
  { code: "310", name: "事業主借", category: "純資産" },
  { code: "400", name: "売上高", category: "収益" },
  { code: "410", name: "雑収入", category: "収益" },
  { code: "500", name: "仕入高", category: "費用" },
  { code: "510", name: "荷造運賃", category: "費用" },
  { code: "520", name: "支払手数料", category: "費用" },
  { code: "530", name: "広告宣伝費", category: "費用" },
  { code: "540", name: "通信費", category: "費用" },
  { code: "550", name: "消耗品費", category: "費用" },
  { code: "560", name: "地代家賃", category: "費用" },
  { code: "570", name: "水道光熱費", category: "費用" },
  { code: "580", name: "旅費交通費", category: "費用" },
  { code: "590", name: "外注工賃", category: "費用" },
  { code: "600", name: "雑費", category: "費用" },
];

function mergeSettings(saved: Partial<Settings> | null): Settings {
  const s = saved ?? {};
  return {
    company: { ...DEFAULT_SETTINGS.company, ...(s.company ?? {}) },
    docs: mergeDocs(s.docs),
    accounting: { ...DEFAULT_SETTINGS.accounting, ...(s.accounting ?? {}) },
    login: { ...DEFAULT_SETTINGS.login, ...(s.login ?? {}) },
  };
}

// 旧バージョンの「帳票の色」(1色だけ)は、変更されていれば3帳票の色として引き継ぐ
function mergeDocs(d?: Partial<Settings["docs"]> & { color?: string }): Settings["docs"] {
  const { color, ...rest } = d ?? {};
  const old = color && color.toLowerCase() !== "#2563eb" ? color : "";
  return {
    ...DEFAULT_SETTINGS.docs,
    ...rest,
    templates: { ...DEFAULT_SETTINGS.docs.templates, ...(rest.templates ?? {}) },
    colors: { quote: old, invoice: old, receipt: old, ...(rest.colors ?? {}) },
    showSeal: { ...DEFAULT_SETTINGS.docs.showSeal, ...(rest.showSeal ?? {}) },
  };
}

export const settingsStore = {
  get: async () => mergeSettings(await getObj<Partial<Settings>>(KEYS2.settings)),
  save: (v: Settings) => setObj(KEYS2.settings, v),
};

// 社印の画像(背景透明のPNG)。重いので設定とは別に保存し、使う画面だけで読む
export const sealStore = {
  get: async () => (await getObj<string>(KEYS2.seal)) || "",
  save: (dataUrl: string) => setObj(KEYS2.seal, dataUrl),
};

export const accountStore = {
  list: async () => {
    const list = await getList<Account>(KEYS2.accounts);
    return list.length ? list : DEFAULT_ACCOUNTS;
  },
  save: (items: Account[]) => setList(KEYS2.accounts, items),
};

export const docStore = {
  list: () => getList<BillingDoc>(KEYS2.docs),
  save: (items: BillingDoc[]) => setList(KEYS2.docs, items),
  nextNo: async (prefix: string, type: string, issueDate: string) => {
    const year = issueDate.slice(0, 4);
    const seq = await incr(KEYS2.seq(type, year));
    return `${prefix}-${year}-${String(seq).padStart(4, "0")}`;
  },
};

export async function ensureSeededV2() {
  if (await getObj<boolean>(KEYS2.seededV2)) return;
  const settings = await settingsStore.get();
  await settingsStore.save(settings);
  await accountStore.save(DEFAULT_ACCOUNTS);

  const today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  const plus = (d: number) => new Date(Date.now() + (9 * 3600 + d * 86400) * 1000).toISOString().slice(0, 10);
  const now = new Date().toISOString();
  const r = settings.docs.rounding;

  const quoteCalc = calcDoc(
    [
      { name: "食事エプロン ポケット付 ジュニア", qty: 10, unit: "枚", price: 3000, rate: 10 },
      { name: "自助具 スプーン・フォークセット", qty: 10, unit: "組", price: 1800, rate: 10 },
    ],
    r
  );
  const invCalc = calcDoc(
    [
      { name: "抜管防止ミトン", qty: 4, unit: "組", price: 3800, rate: 10 },
      { name: "とろみ調整食品 500g", qty: 6, unit: "袋", price: 1938, rate: 8 },
    ],
    r
  );
  const recCalc = calcDoc([{ name: "オンライン介護相談(20分)", qty: 1, unit: "回", price: 1819, rate: 10 }], r);

  const qNo = await docStore.nextNo(settings.docs.quotePrefix, "quote", today);
  const iNo = await docStore.nextNo(settings.docs.invoicePrefix, "invoice", today);
  const rNo = await docStore.nextNo(settings.docs.receiptPrefix, "receipt", today);

  const docs: BillingDoc[] = [
    {
      id: "d-quote-1", type: "quote", no: qNo, issueDate: today, dueDate: plus(30),
      customerName: "放課後等デイサービス ひまわり", customerHonorific: "御中", customerAddress: "",
      subject: "食事介助用品のご提案", ...quoteCalc, note: "", status: "提出済み", createdAt: now,
    },
    {
      id: "d-inv-1", type: "invoice", no: iNo, issueDate: today, dueDate: plus(30),
      customerName: "医療的ケア児支援センター つばさ", customerHonorific: "御中", customerAddress: "",
      subject: "介護用品 納品分", ...invCalc, note: "", status: "未入金", payments: [], paid: 0, createdAt: now,
    },
    {
      id: "d-rec-1", type: "receipt", no: rNo, issueDate: today, dueDate: "",
      customerName: "山田", customerHonorific: "様", customerAddress: "",
      subject: "", ...recCalc, note: "", status: "発行済み", proviso: "オンライン介護相談料として", method: "現金", createdAt: now,
    },
  ];
  // デモ帳票の売上仕訳(請求書:売掛金/売上高、領収書:現金/売上高)
  const inv = docs[1];
  const rec = docs[2];
  const jInv: JournalEntry = { id: "j-d-inv-1", date: today, debitAccount: "売掛金", creditAccount: "売上高", amount: inv.total, memo: `${inv.customerName} ${inv.no}`, docId: inv.id, createdAt: now };
  const jRec: JournalEntry = { id: "j-d-rec-1", date: today, debitAccount: "現金", creditAccount: "売上高", amount: rec.total, memo: `${rec.customerName} ${rec.no}`, docId: rec.id, createdAt: now };
  inv.journalIds = [jInv.id];
  rec.journalIds = [jRec.id];
  const journals = await journalStore.list();
  await journalStore.save([jInv, jRec, ...journals]);

  await docStore.save(docs);
  await setObj(KEYS2.seededV2, true);
}
