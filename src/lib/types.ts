import type { ProductOption } from "./options";

export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  sku: string;
  description: string;
  notes?: string; // 使うときの注意(1行に1つ)
  photos?: string[]; // 写真のURL。1枚もない商品はネットショップに出さない
  madeToOrder?: boolean; // 注文を受けてから作る(在庫を数えない)
  options?: ProductOption[]; // オーダーのときに選ぶ項目
  createdAt: string;
};

// 税区分: S=売上 P=仕入・経費 / 10・8(軽減)・N(非課税)
export type TaxCat = "S10" | "S8" | "SN" | "P10" | "P8" | "PN";
export type Side = "debit" | "credit";

export type JournalLine = {
  side: Side;
  account: string; // 勘定科目名
  sub?: string; // 補助科目
  amount: number;
  tax?: TaxCat;
  taxAmount?: number;
  split?: boolean; // 税抜経理で、税額を仮払・仮受消費税の行に分けた(amountは税抜)
  taxLine?: boolean; // 分けた税額の行(仮払・仮受消費税)
};

// 仕訳(1件に借方・貸方が何行あってもよい)
export type JournalEntry = {
  id: string;
  no: number; // 伝票No
  date: string; // YYYY-MM-DD
  memo: string;
  lines: JournalLine[];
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
  sent?: boolean; // 送付済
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
  section: string; // 決算書の見出し(流動資産・販売管理費など)
  kana?: string; // よみがな(仕訳入力の候補をかな・ローマ字で探すため)
  hidden?: boolean; // 使用しない(仕訳入力の候補に出さない)
  subs?: string[]; // 補助科目
};

export type Settings = {
  shop: {
    shipping: number; // 送料(全国一律・税込)
    showContact: boolean; // 番地と電話番号をネットショップに載せるか
  };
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
    entity: "個人" | "法人"; // 個人は年が変わると事業主貸・事業主借・所得を元入金にまとめる
    firstFy: number; // 第1期の年度(0なら「第◯期」を表示しない)
    taxMode: "exempt" | "simple" | "standard"; // 免税・簡易課税・本則課税
    taxMethod: "included" | "excluded"; // 税込経理・税抜経理
    simpleType: number; // 簡易課税の事業区分 1〜6
    salesAccount: string;
    receivableAccount: string;
    depositAccount: string;
    cashAccount: string;
  };
};
