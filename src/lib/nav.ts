export type NavItem = {
  label: string;
  href: string;
};

export type NavSection = {
  label: string;
  icon: "home" | "shopping-cart" | "book" | "megaphone" | "users" | "calendar" | "file-text" | "settings";
  items: NavItem[];
};

export const NAV_SECTIONS: NavSection[] = [
  {
    label: "ダッシュボード",
    icon: "home",
    items: [{ label: "サマリー", href: "/" }],
  },
  {
    label: "EC管理",
    icon: "shopping-cart",
    items: [
      { label: "商品一覧", href: "/ec/products" },
      { label: "注文管理", href: "/ec/orders" },
      { label: "棚卸し・在庫", href: "/ec/stock" },
    ],
  },
  {
    label: "相談予約",
    icon: "calendar",
    items: [{ label: "予約一覧", href: "/consultations" }],
  },
  {
    label: "請求・帳票",
    icon: "file-text",
    items: [
      { label: "見積書", href: "/billing/quotes" },
      { label: "請求書", href: "/billing/invoices" },
      { label: "領収書", href: "/billing/receipts" },
    ],
  },
  {
    label: "会計",
    icon: "book",
    items: [
      { label: "仕訳入力", href: "/accounting/entry" },
      { label: "仕訳日記帳", href: "/accounting/journal" },
      { label: "総勘定元帳", href: "/accounting/ledger" },
      { label: "残高試算表", href: "/accounting/trial" },
      { label: "月次推移表", href: "/accounting/trend" },
      { label: "消費税集計表", href: "/accounting/tax" },
      { label: "決算書", href: "/accounting/statements" },
      { label: "取込・書出", href: "/accounting/io" },
    ],
  },
  {
    label: "SNSサポート",
    icon: "megaphone",
    items: [{ label: "投稿ネタ・下書き", href: "/sns" }],
  },
  {
    label: "顧客管理",
    icon: "users",
    items: [{ label: "顧客一覧", href: "/crm" }],
  },
  {
    label: "設定",
    icon: "settings",
    items: [
      { label: "事業者情報", href: "/settings/company" },
      { label: "帳票設定", href: "/settings/documents" },
      { label: "会計設定・勘定科目", href: "/settings/accounting" },
      { label: "ショップ設定", href: "/settings/shop" },
      { label: "ログイン設定", href: "/settings/login" },
    ],
  },
];
