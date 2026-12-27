"use client";

import { useState } from "react";
import Link from "next/link";
import Art from "./Art";
import { clearCart, setQty, useCart, useReady } from "./cart";
import type { ShopItem } from "@/lib/shop";

const yen = (n: number) => `${n.toLocaleString("ja-JP")}円`;
type Props = { items: ShopItem[]; shipping: number };

function useLines(items: ShopItem[]) {
  const cart = useCart();
  // 販売をやめた商品・在庫切れの商品は数えない
  const lines = items.filter((p) => cart[p.id] && !p.soldOut).map((p) => ({ p, n: cart[p.id] }));
  return { lines, sum: lines.reduce((t, l) => t + l.p.price * l.n, 0) };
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
        {lines.map(({ p, n }) => (
          <li key={p.id}>
            <span className="sh-thumb">
              <Art id={p.id} category={p.category} />
            </span>
            <div>
              <Link href={`/shop/products/${encodeURIComponent(p.id)}`}>{p.name}</Link>
              <p>{yen(p.price)}</p>
              <div className="sh-qty">
                <button type="button" aria-label={`${p.name}を1つ減らす`} onClick={() => setQty(p.id, n - 1)}>
                  −
                </button>
                <span aria-live="polite">{n}</span>
                <button type="button" aria-label={`${p.name}を1つ増やす`} onClick={() => setQty(p.id, n + 1)}>
                  +
                </button>
                <button type="button" className="sh-text" onClick={() => setQty(p.id, 0)}>
                  削除
                </button>
              </div>
            </div>
            <b>{yen(p.price * n)}</b>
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
          {lines.map(({ p, n }) => (
            <li key={p.id}>
              <span>
                {p.name} × {n}
              </span>
              <span>{yen(p.price * n)}</span>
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
