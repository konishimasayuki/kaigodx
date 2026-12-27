import { connection } from "next/server";
import { ensureCatalog, ensureSeeded, productStore, settingsStore } from "./store";
import type { ProductOption } from "./options";
import type { Product } from "./types";

// お客さんに見せてよい項目だけ(在庫数や管理用の番号は渡さない)
export type ShopItem = { id: string; name: string; category: string; price: number; description: string; notes: string[]; photos: string[]; options: ProductOption[]; madeToOrder: boolean; soldOut: boolean };
const pub = (p: Product): ShopItem => ({
  id: p.id,
  name: p.name,
  category: p.category,
  price: p.price,
  description: p.description,
  notes: (p.notes ?? "").split("\n").map((x) => x.trim()).filter(Boolean),
  photos: p.photos ?? [],
  options: p.options ?? [],
  madeToOrder: Boolean(p.madeToOrder),
  soldOut: !p.madeToOrder && p.stock <= 0,
});

// 困りごとから探す入口。cats は管理画面の商品カテゴリ。商品がある分だけ表示する
export const NEEDS = [
  { key: "breath", label: "気管切開・呼吸器", cats: ["気管切開・呼吸器"], color: "#E6E2FA" },
  { key: "peg", label: "胃ろう", cats: ["胃ろう"], color: "#DDF1E3" },
  { key: "monitor", label: "モニター", cats: ["モニター用品"], color: "#FFE3DC" },
  { key: "eat", label: "食べる・飲みこむ", cats: ["お食事", "とろみ調整", "食品・栄養補助", "はみがき・口腔ケア"], color: "#FFF0C7" },
  { key: "care", label: "毎日のケア", cats: ["医療ケア・衛生用品", "お風呂"], color: "#D9F1EB" },
  { key: "sleep", label: "寝る・トイレ", cats: ["トイレ・排泄"], color: "#DDEBFA" },
  { key: "go", label: "着る・出かける", cats: ["衣料品", "車いす関連", "杖・杖関連"], color: "#EEE5FA" },
];
export const needOf = (category: string) => NEEDS.find((n) => n.cats.includes(category));

export async function loadItems() {
  await connection();
  await ensureSeeded();
  await ensureCatalog();
  // 写真のない商品は出さない
  return (await productStore.list()).map(pub).filter((p) => p.photos.length > 0);
}

export async function loadShop() {
  await connection();
  const { company: c, shop } = await settingsStore.get();
  // 自宅が事業所のため、番地と電話番号は設定でオンにしたときだけ出す
  const city = /^.+?[都道府県].+?[市区町村]/.exec(c.address)?.[0] ?? "";
  return {
    owner: c.owner,
    address: shop.showContact ? c.address : city,
    tel: shop.showContact ? c.tel : "",
    email: c.email,
    full: shop.showContact,
    shipping: shop.shipping,
  };
}
export const yenJa = (n: number) => `${n.toLocaleString("ja-JP")}円`;
// 一覧に出す価格。選択肢で変わる商品は「〜円から」
export const priceLabel = (p: ShopItem) => (p.price > 0 ? `${yenJa(p.price)}${p.options.length ? "から" : ""}` : "価格は準備中");
export const CONSULT = { minutes: 20, price: 2000 };
