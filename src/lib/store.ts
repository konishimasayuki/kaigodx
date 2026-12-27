import { redis, redisEnabled } from "./redis";
import type { Product, JournalEntry, StockMovement, Consultation, Order, Settings, Account, BillingDoc } from "./types";
import { calcDoc } from "./tax";
import { CATALOG } from "./catalog";
import { fillAccount, normalizeJournals, simpleLines, type StoredAccount, type StoredJournal } from "./books";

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
  list: async () => normalizeJournals(await getList<StoredJournal>(KEYS.journal)),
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
    { id: "j1", no: 1, date: now.slice(0, 10), lines: simpleLines("現金", "売上高", 16500), memo: "EC売上(食事エプロン他)", createdAt: now },
    { id: "j2", no: 2, date: now.slice(0, 10), lines: simpleLines("仕入高", "買掛金", 84000), memo: "とろみ調整食品 仕入", createdAt: now },
    { id: "j3", no: 3, date: now.slice(0, 10), lines: simpleLines("支払手数料", "現金", 594), memo: "Stripe決済手数料", createdAt: now },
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
  accountsV3: "kaigodx:accounts:v3",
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
  shop: { shipping: 770, showContact: false },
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
    entity: "個人",
    firstFy: 2026,
    taxMode: "exempt",
    taxMethod: "included",
    simpleType: 2,
    salesAccount: "売上高",
    receivableAccount: "売掛金",
    depositAccount: "普通預金",
    cashAccount: "現金",
  },
};

// 標準の勘定科目(青色申告決算書の科目に合わせた個人事業向け)
export const DEFAULT_ACCOUNTS: Account[] = (
  [
    ["100", "現金", "資産"], ["110", "普通預金", "資産"], ["120", "売掛金", "資産"], ["125", "受取手形", "資産"],
    ["130", "商品", "資産"], ["140", "前払金", "資産"], ["145", "前払費用", "資産"], ["147", "未収入金", "資産"],
    ["170", "建物", "資産"], ["172", "車両運搬具", "資産"], ["174", "工具器具備品", "資産"], ["176", "敷金", "資産"],
    ["150", "事業主貸", "資産"],
    ["200", "買掛金", "負債"], ["210", "未払金", "負債"], ["215", "未払費用", "負債"], ["220", "預り金", "負債"], ["225", "前受金", "負債"],
    ["230", "借入金", "負債"], ["240", "長期借入金", "負債"],
    ["300", "元入金", "純資産"], ["310", "事業主借", "純資産"],
    ["400", "売上高", "収益"], ["410", "雑収入", "収益"], ["420", "受取利息", "収益"],
    ["500", "仕入高", "費用"], ["505", "租税公課", "費用"], ["510", "荷造運賃", "費用"], ["520", "支払手数料", "費用"], ["530", "広告宣伝費", "費用"],
    ["535", "接待交際費", "費用"], ["540", "通信費", "費用"], ["545", "損害保険料", "費用"], ["547", "修繕費", "費用"], ["550", "消耗品費", "費用"],
    ["555", "減価償却費", "費用"], ["557", "給料賃金", "費用"], ["558", "福利厚生費", "費用"], ["560", "地代家賃", "費用"], ["570", "水道光熱費", "費用"],
    ["575", "会議費", "費用"], ["580", "旅費交通費", "費用"], ["585", "新聞図書費", "費用"], ["590", "外注工賃", "費用"], ["600", "雑費", "費用"],
    ["610", "利子割引料", "費用"],
  ] as [string, string, Account["category"]][]
).map(([code, name, category]) => fillAccount({ code, name, category }));

function mergeSettings(saved: Partial<Settings> | null): Settings {
  const s = saved ?? {};
  return {
    shop: { ...DEFAULT_SETTINGS.shop, ...(s.shop ?? {}) },
    company: { ...DEFAULT_SETTINGS.company, ...(s.company ?? {}) },
    docs: mergeDocs(s.docs),
    accounting: mergeAccounting(s.accounting),
  };
}

// 旧バージョンの課税区分(免税/課税)は、消費税の計算方法に置き換える
function mergeAccounting(a?: Partial<Settings["accounting"]> & { taxpayer?: string }): Settings["accounting"] {
  const { taxpayer, ...rest } = a ?? {};
  return { ...DEFAULT_SETTINGS.accounting, ...(taxpayer === "課税" ? { taxMode: "standard" as const } : {}), ...rest };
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
    const list = await getList<StoredAccount>(KEYS2.accounts);
    return list.length ? list.map(fillAccount) : DEFAULT_ACCOUNTS;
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
  const journals = await journalStore.list();
  const maxNo = Math.max(0, ...journals.map((j) => j.no));
  const inv = docs[1];
  const rec = docs[2];
  const jInv: JournalEntry = { id: "j-d-inv-1", date: today, no: maxNo + 1, lines: simpleLines("売掛金", "売上高", inv.total), memo: `${inv.customerName} ${inv.no}`, docId: inv.id, createdAt: now };
  const jRec: JournalEntry = { id: "j-d-rec-1", date: today, no: maxNo + 2, lines: simpleLines("現金", "売上高", rec.total), memo: `${rec.customerName} ${rec.no}`, docId: rec.id, createdAt: now };
  inv.journalIds = [jInv.id];
  rec.journalIds = [jRec.id];
  await journalStore.save([jInv, jRec, ...journals]);

  await docStore.save(docs);
  await setObj(KEYS2.seededV2, true);
}

// 会計を弥生式にしたときに増えた標準の科目を、足りない分だけ1回追加する
export async function ensureAccountsV3() {
  if (await getObj<boolean>(KEYS2.accountsV3)) return;
  const list = await accountStore.list();
  const names = new Set(list.map((a) => a.name));
  const codes = new Set(list.map((a) => a.code));
  const add = DEFAULT_ACCOUNTS.filter((a) => !names.has(a.name)).map((a) => {
    let code = a.code;
    while (codes.has(code)) code = String(Number(code) + 1);
    codes.add(code);
    return { ...a, code };
  });
  await accountStore.save([...list, ...add].sort((a, b) => a.code.localeCompare(b.code)));
  await setObj(KEYS2.accountsV3, true);
}

// ===== ログイン情報(設定とは別に保存し、画面やほかのAPIには渡さない) =====
export type Auth = { username: string; salt: string; hash: string; secret: string };
const AUTH = { user: "kaigodx:auth", tries: (ip: string) => `kaigodx:auth:tries:${ip}` };

export const authStore = {
  get: () => getObj<Auth>(AUTH.user),
  save: (a: Auth) => setObj(AUTH.user, a),
  // 同時にアクセスがあっても、最初の1つだけを保存する
  create: async (a: Auth) => {
    if (redisEnabled) await redis.set(AUTH.user, a, { nx: true });
    else memory[AUTH.user] ??= a;
  },
  // 以前は設定の中にパスワードをそのまま保存していた。新しい形で保存し終えてから、設定の中の分を消す
  getLegacy: async () => {
    const login = (await getObj<{ login?: { username?: string; password?: string } }>(KEYS2.settings))?.login;
    return login?.username && login.password ? { username: login.username, password: login.password } : null;
  },
  dropLegacy: async () => {
    const s = await getObj<Partial<Settings> & { login?: unknown }>(KEYS2.settings);
    if (!s || !("login" in s)) return;
    const { login, ...rest } = s;
    void login;
    await setObj(KEYS2.settings, rest);
  },
  countTry: async (ip: string, seconds: number) => {
    const key = AUTH.tries(ip);
    if (redisEnabled) {
      const n = await redis.incr(key);
      if (n === 1) await redis.expire(key, seconds);
      return n;
    }
    const cur = memory[key] as { n: number; until: number } | undefined;
    const next = cur && cur.until > Date.now() ? { ...cur, n: cur.n + 1 } : { n: 1, until: Date.now() + seconds * 1000 };
    memory[key] = next;
    return next.n;
  },
  clearTry: async (ip: string) => {
    if (redisEnabled) await redis.del(AUTH.tries(ip));
    else delete memory[AUTH.tries(ip)];
  },
};

// お店のオーダー商品を1回だけ登録する(あとで消した商品が戻らないように、登録済みの印を残す)
export async function ensureCatalog() {
  if (await getObj<boolean>("kaigodx:catalog:v1")) return;
  const list = await productStore.list();
  const now = new Date().toISOString();
  const add = CATALOG.filter((c) => !list.some((p) => p.id === c.id)).map((c) => ({ ...c, createdAt: now }));
  if (add.length) await productStore.save([...add, ...list]);
  await setObj("kaigodx:catalog:v1", true);
}

// 管理画面から登録した商品写真
export const photoStore = {
  get: (id: string) => getObj<string>(`kaigodx:photo:${id}`),
  save: (id: string, base64: string) => setObj(`kaigodx:photo:${id}`, base64),
};
