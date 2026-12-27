// お店のオーダー商品(チラシの内容どおり)。最初の1回だけ登録し、その後は管理画面で直したものを使う
import type { ProductOption } from "./options";
import type { Product } from "./types";

const pick = (key: string, label: string, choices: (string | [string, number])[], more: Partial<ProductOption> = {}): ProductOption => ({
  key,
  label,
  kind: "select",
  choices: choices.map((c) => (typeof c === "string" ? { label: c } : { label: c[0], add: c[1] })),
  ...more,
});
const pattern: ProductOption = { key: "pattern", label: "ご希望の柄・色", kind: "text", optional: true, hint: "例: 花柄、青系、くまの柄。空欄ならおまかせになります" };
const memo: ProductOption = { key: "memo", label: "そのほかのご希望", kind: "text", optional: true };
const quilt = pick("quilt", "キルト芯(厚さ)", ["なし", "1枚", ["2枚", 50]]);
const ASK = "取り付け方や使い方は、主治医や訪問看護師などに確認してからお使いください";

export const CATALOG: Omit<Product, "createdAt">[] = [
  {
    id: "o-cannula",
    name: "カニューレホルダー・カニューレバンド",
    category: "気管切開・呼吸器",
    price: 0,
    stock: 0,
    sku: "OD-CB-001",
    description: "気管切開をして人工呼吸器を使っている方の、首元につける固定ベルトです。表の生地とお肌にあたる側の生地を、それぞれ選べます。",
    notes: `ご使用前に、必ずサイズをご確認ください\n皮膚に異常がある場合は、ご使用をお控えください\n定期的に洗濯し、清潔にしてお使いください\nハンドメイドのため、多少の誤差が出ることがあります\n${ASK}`,
    photos: ["/shop/img/cannula-1.jpg", "/shop/img/cannula-2.jpg"],
    madeToOrder: true,
    options: [
      { key: "length", label: "長さ(首まわりのサイズ)", kind: "number", unit: "cm", min: 10, max: 60, hint: "両端の1cmずつを除いた長さです" },
      pick("width", "ベルトの幅", ["2cm", "2.5cm", "3cm"]),
      pick("front", "外側の生地", ["ダブルガーゼ", "コットン", "スムースニット", "吸汗速乾"]),
      pick("back", "お肌にあたる側の生地", ["ダブルガーゼ", "コットン", "スムースニット", "吸汗速乾"]),
      pattern,
      memo,
    ],
  },
  {
    id: "o-sensor",
    name: "サチュレーションプローブ固定バンド",
    category: "モニター用品",
    price: 700,
    stock: 0,
    sku: "OD-SP-002",
    description: "血中酸素のセンサーをやさしく固定する、ハンドメイドのバンドです。長さも幅も、お子さまに合わせてお作りします。",
    notes: `強く巻きすぎないようにし、お肌の様子をこまめに確認してください\nハンドメイドのため、多少の誤差が出ることがあります\n${ASK}`,
    photos: ["/shop/img/sensor-1.jpg", "/shop/img/sensor-2.jpg", "/shop/img/sensor-3.jpg"],
    madeToOrder: true,
    options: [
      { key: "length", label: "巻きたい部分の周囲", kind: "number", unit: "cm", min: 4, max: 60, plus: 10, over: { than: 20, add: 300 }, hint: "周囲に10cmを足した長さで仕上げます。仕上がり20cmまで700円、それ以上は1,000円です" },
      { key: "width", label: "バンドの幅", kind: "number", unit: "cm", min: 1, max: 15, from: { n: 4, add: 100 }, hint: "4cm以上は100円を加算します" },
      pick("front", "外側の生地", ["ダブルガーゼ", "コットン", "スムースニット"]),
      pattern,
      pick("back", "お肌にあたる側の生地", ["ダブルガーゼ", "コットン", "スムースニット", "吸汗速乾・接触冷感"]),
      quilt,
      pick("tape", "マジックテープ", ["一般的なもの(白)", "一般的なもの(黒)", "ソフト(白)"]),
      memo,
    ],
  },
  {
    id: "o-peg",
    name: "胃ろうカバー・ペグカバー",
    category: "胃ろう",
    price: 300,
    stock: 0,
    sku: "OD-PG-003",
    description: "お肌にやさしく、かわいいカバーをハンドメイドでお作りします。サイズ、厚さ、留め具を選べます。",
    notes: `ダブルガーゼはお選びいただけません\n留め具と、お肌にあたる側の生地の色はおまかせになります\nマジックテープの場合は、縫い目が出ます\nプラスナップは、お肌にあたる側の生地には付きません\n${ASK}`,
    photos: ["/shop/img/peg-1.jpg", "/shop/img/peg-2.jpg", "/shop/img/peg-3.jpg"],
    madeToOrder: true,
    options: [
      pick("size", "サイズ(直径)", ["S 5.5〜6.5cm", "M 6.5〜7.5cm", ["L 7.5〜8.5cm", 30], ["それ以上", 50]]),
      { key: "diameter", label: "ご希望の直径", kind: "number", unit: "cm", min: 8.5, max: 20, showIf: { key: "size", value: "それ以上" } },
      quilt,
      pick("clasp", "留め具", ["プラスナップ", "マジックテープ"]),
      pick("front", "外側の生地", ["コットン", "スムースニット"]),
      pattern,
      pick("back", "お肌にあたる側の生地", ["コットン", "スムースニット", "吸汗速乾・接触冷感"]),
      memo,
    ],
  },
  {
    id: "o-circuit",
    name: "人工呼吸器 回路カバー",
    category: "気管切開・呼吸器",
    price: 2500,
    stock: 0,
    sku: "OD-CC-004",
    description: "人工呼吸器の回路をかわいくカバーします。内側にアルミの保温保冷シートを縫い付け、外の空気で冷えにくくして、結露をおさえることを目指しています。プラスナップで留めるので、付け外しも簡単です。",
    notes: `長くなる場合は、布を縫い合わせてお作りします\n内側のシートは、在庫により種類や色が変わることがあります\n取り付けてよいかを、主治医や医療機器の担当者に確認してからお使いください`,
    photos: ["/shop/img/circuit-1.jpg", "/shop/img/circuit-2.jpg", "/shop/img/circuit-3.jpg"],
    madeToOrder: true,
    options: [
      { key: "length", label: "カバーする部分の長さ", kind: "number", unit: "cm", min: 10, max: 400, step: { than: 100, every: 10, add: 150 }, hint: "100cmまで2,500円。それより長いときは、10cmごとに150円を加算します" },
      { key: "around", label: "回路の周囲(太さ)", kind: "number", unit: "cm", min: 2, max: 30 },
      pick("type", "タイプ", ["B すっきり(表布+アルミ素材)", ["A しっかり(中にキルティング入り)", 300]]),
      pick("flex", "フレックスチューブのカバー", ["付けない", ["付ける", 600]]),
      { key: "flexLength", label: "フレックスチューブの長さ", kind: "number", unit: "cm", min: 2, max: 60, showIf: { key: "flex", value: "付ける" } },
      { key: "flexAround", label: "フレックスチューブの周囲", kind: "number", unit: "cm", min: 2, max: 30, showIf: { key: "flex", value: "付ける" } },
      pattern,
      memo,
    ],
  },
];
