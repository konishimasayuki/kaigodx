export type NavItem = {
  label: string;
  href: string;
};

export type NavSection = {
  label: string;
  icon: "home" | "shopping-cart" | "book" | "megaphone" | "users" | "calendar";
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
    label: "経理",
    icon: "book",
    items: [
      { label: "仕訳入力", href: "/accounting/journal" },
      { label: "月次収支", href: "/accounting/summary" },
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
];
