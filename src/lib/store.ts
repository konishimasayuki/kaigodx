import { redis, redisEnabled } from "./redis";
import type { Product, JournalEntry, StockMovement, Consultation, Order } from "./types";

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
const memory: Record<string, unknown> = {};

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
