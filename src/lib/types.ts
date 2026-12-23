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
  docId?: string; // 帳票から自動作成した仕訳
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

// ===== 帳票(見積書・請求書・領収書) =====
export type DocType = "quote" | "invoice" | "receipt";
export type TaxRate = 10 | 8 | 0;

export type DocItem = {
  name: string;
  qty: number;
  unit: string;
  price: number; // 単価(税抜)
  rate: TaxRate;
  amount: number; // 金額(税抜) = qty * price
};

export type TaxGroup = { rate: TaxRate; base: number; tax: number };

export type Payment = { date: string; amount: number; method: string };

export type BillingDoc = {
  id: string;
  type: DocType;
  no: string;
  issueDate: string;
  dueDate: string; // 見積:有効期限 / 請求:支払期限
  customerName: string;
  customerHonorific: "御中" | "様";
  customerAddress: string;
  subject: string;
  items: DocItem[];
  groups: TaxGroup[];
  subtotal: number;
  tax: number;
  total: number;
  note: string;
  status: string;
  // 請求書
  payments?: Payment[];
  paid?: number;
  // 領収書
  proviso?: string;
  method?: string;
  // 関連
  fromId?: string;
  journalIds?: string[];
  // この帳票だけのデザイン(未設定なら帳票設定に従う)
  tpl?: number;
  color?: string;
  showSeal?: boolean;
  createdAt: string;
};

// ===== 設定 =====
export type Account = {
  code: string;
  name: string;
  category: "資産" | "負債" | "純資産" | "収益" | "費用";
};

export type Settings = {
  company: {
    name: string;
    owner: string;
    zip: string;
    address: string;
    tel: string;
    email: string;
    invoiceNo: string; // 適格請求書発行事業者の登録番号(任意)
    bankInfo: string;
  };
  docs: {
    quotePrefix: string;
    invoicePrefix: string;
    receiptPrefix: string;
    quoteValidDays: number;
    invoiceDueDays: number;
    rounding: "floor" | "round" | "ceil";
    defaultRate: TaxRate;
    noteQuote: string;
    noteInvoice: string;
    noteReceipt: string;
    templates: Record<DocType, number>; // 帳票テンプレート(1〜10)
    colors: Record<DocType, string>; // 空なら、テンプレートの標準の色
    showSeal: Record<DocType, boolean>; // 社印を入れるか
    autoJournal: boolean;
  };
  accounting: {
    fiscalStartMonth: number; // 1〜12
    taxpayer: "免税" | "課税";
    salesAccount: string;
    receivableAccount: string;
    depositAccount: string;
    cashAccount: string;
  };
  login: {
    username: string;
    password: string;
  };
};
