export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  sku: string;
  description: string;
  createdAt: string;
};

export type JournalEntry = {
  id: string;
  date: string; // YYYY-MM-DD
  debitAccount: string;
  creditAccount: string;
  amount: number;
  memo: string;
  createdAt: string;
};

export type StockMovement = {
  id: string;
  productId: string;
  productName: string;
  type: "in" | "out" | "adjust";
  quantity: number;
  memo: string;
  createdAt: string;
};

export type Order = {
  id: string;
  orderNo: string;
  customerName: string;
  items: string;
  amount: number;
  channel: "自社EC" | "楽天市場";
  status: "処理中" | "発送済" | "完了";
  createdAt: string;
};

export type Consultation = {
  id: string;
  customerName: string;
  date: string;
  time: string;
  status: "予約済" | "完了" | "キャンセル";
  memo: string;
  createdAt: string;
};
