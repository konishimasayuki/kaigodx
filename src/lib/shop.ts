import { connection } from "next/server";
import { ensureSeeded, productStore, settingsStore } from "./store";
import type { Product } from "./types";

// お客さんに見せてよい項目だけ(在庫数や管理用の番号は渡さない)
export type ShopItem = { id: string; name: string; category: string; price: number; description: string; soldOut: boolean };
const pub = (p: Product): ShopItem => ({ id: p.id, name: p.name, category: p.category, price: p.price, description: p.description, soldOut: p.stock <= 0 });

// 困りごとから探す入口。cats は管理画面の商品カテゴリ
export const NEEDS = [
  { key: "eat", label: "食べる", note: "エプロン、自助具、すべり止め", cats: ["お食事"], art: "p9", color: "#FFE3DC" },
  { key: "swallow", label: "飲みこむ", note: "とろみ、ゼリー食", cats: ["とろみ調整", "食品・栄養補助"], art: "p10", color: "#FFF0C7" },
  { key: "care", label: "毎日のケア", note: "胃ろう、衛生用品", cats: ["医療ケア・衛生用品"], art: "p4", color: "#D9F1EB" },
  { key: "sleep", label: "寝る・トイレ", note: "防水シーツ", cats: ["トイレ・排泄"], art: "p7", color: "#DDEBFA" },
  { key: "go", label: "着る・出かける", note: "保護帽子、車いす用品", cats: ["衣料品", "車いす関連"], art: "p8", color: "#EEE5FA" },
];
export const needOf = (category: string) => NEEDS.find((n) => n.cats.includes(category));

export async function loadItems() {
  await connection();
  await ensureSeeded();
  return (await productStore.list()).map(pub);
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
export const CONSULT = { minutes: 20, price: 2000 };
