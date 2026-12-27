"use client";

import { useState } from "react";
import Link from "next/link";
import Photo from "./Photo";
import { clearCart, lineKey, setQty, useCart, useReady } from "./cart";
import { quote } from "@/lib/options";
import type { ShopItem } from "@/lib/shop";

const yen = (n: number) => `${n.toLocaleString("ja-JP")}円`;
type Props = { items: ShopItem[]; shipping: number };

function useLines(items: ShopItem[]) {
  const cart = useCart();
  // 販売をやめた商品・在庫切れ・選択肢が変わって作れなくなった内容は数えない。金額は毎回、今の価格で計算する
  const lines = cart.flatMap((l) => {
    const p = items.find((x) => x.id === l.id);
    if (!p || p.soldOut || p.price <= 0) return [];
    const q = quote(p.price, p.options, l.v);
    return q.ok ? [{ key: lineKey(l), p, n: l.n, price: q.price, detail: q.lines.map((x) => `${x.label}: ${x.value}`) }] : [];
  });
  return { lines, sum: lines.reduce((t, l) => t + l.price * l.n, 0) };
}
function Total({ sum, shipping }: { sum: number; shipping: number }) {
  return (
    <dl className="sh-total">
      <div>
        <dt>商品の合計</dt>
        <dd>{yen(sum)}</dd>
      </div>
      <div>
        <dt>送料(全国一律)</dt>
        <dd>{yen(shipping)}</dd>
      </div>
      <div className="all">
        <dt>お支払い合計(税込)</dt>
        <dd>{yen(sum + shipping)}</dd>
      </div>
    </dl>
  );
}
const Empty = () => (
  <div className="sh-empty">
    <p>カートに商品が入っていません。</p>
    <Link className="sh-btn" href="/shop/products">
      商品を見る
    </Link>
  </div>
);

export function CartView({ items, shipping }: Props) {
  const ready = useReady();
  const { lines, sum } = useLines(items);
  if (!ready) return <p>カートを読み込んでいます。</p>;
  if (!lines.length) return <Empty />;
  return (
    <div className="sh-cols">
      <ul className="sh-lines">
        {lines.map(({ key, p, n, price, detail }) => (
          <li key={key}>
            <span className="sh-thumb">
              <Photo src={p.photos[0]} />
            </span>
            <div>
              <Link href={`/shop/products/${encodeURIComponent(p.id)}`}>{p.name}</Link>
              {detail.length > 0 && <p className="sh-hint">{detail.join(" / ")}</p>}
              <p>{yen(price)}</p>
              <div className="sh-qty">
                <button type="button" aria-label={`${p.name}を1つ減らす`} onClick={() => setQty(key, n - 1)}>
                  −
                </button>
                <span aria-live="polite">{n}</span>
                <button type="button" aria-label={`${p.name}を1つ増やす`} onClick={() => setQty(key, n + 1)}>
                  +
                </button>
                <button type="button" className="sh-text" onClick={() => setQty(key, 0)}>
                  削除
                </button>
              </div>
            </div>
            <b>{yen(price * n)}</b>
          </li>
        ))}
      </ul>
      <aside className="sh-side">
        <Total sum={sum} shipping={shipping} />
        <Link className="sh-btn wide" href="/shop/checkout">
          ご購入手続きへ
        </Link>
      </aside>
    </div>
  );
}

export function Checkout({ items, shipping }: Props) {
  const ready = useReady();
  const { lines, sum } = useLines(items);
  const [done, setDone] = useState(false);
  if (!ready) return <p>読み込んでいます。</p>;
  if (done)
    return (
      <div className="sh-done" role="status">
        <h2>ここからカード決済の画面に進みます</h2>
        <p>開店後は、Stripe(ストライプ)の安全な決済画面でカード情報を入力していただきます。</p>
        <p>今はサンプルのため、注文も決済も行われていません。入力した内容は、どこにも送られていません。</p>
        <Link className="sh-btn" href="/shop">
          トップへ戻る
        </Link>
      </div>
    );
  if (!lines.length) return <Empty />;
  return (
    <form
      className="sh-cols"
      onSubmit={(e) => {
        e.preventDefault();
        clearCart();
        setDone(true);
        scrollTo(0, 0);
      }}
    >
      <div className="sh-form">
        <h2>お届け先</h2>
        <label>
          お名前
          <input required autoComplete="name" />
        </label>
        <label>
          メールアドレス
          <input required type="email" autoComplete="email" />
        </label>
        <label>
          電話番号
          <input required type="tel" autoComplete="tel" />
        </label>
        <label>
          郵便番号
          <input required inputMode="numeric" autoComplete="postal-code" pattern="[0-9]{3}-?[0-9]{4}" title="例: 833-0000" placeholder="833-0000" className="short" />
        </label>
        <label>
          住所
          <input required autoComplete="street-address" />
        </label>
        <h2>お支払い方法</h2>
        <p className="sh-pay">クレジットカード(Stripeの決済画面で入力します)</p>
      </div>
      <aside className="sh-side">
        <ul className="sh-mini">
          {lines.map(({ key, p, n, price }) => (
            <li key={key}>
              <span>
                {p.name} × {n}
              </span>
              <span>{yen(price * n)}</span>
            </li>
          ))}
        </ul>
        <Total sum={sum} shipping={shipping} />
        <button className="sh-btn wide">お支払いへ進む</button>
        <p className="sh-note">サンプルのため、注文は確定しません。入力内容は送信も保存もされません。</p>
      </aside>
    </form>
  );
}
