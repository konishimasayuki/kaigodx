"use client";

import { useState } from "react";
import Link from "next/link";
import { addLine, useReady } from "./cart";
import { initialValues, quote, shownOptions } from "@/lib/options";
import type { ShopItem } from "@/lib/shop";

const yen = (n: number) => `${n.toLocaleString("ja-JP")}円`;

// オーダー内容を選ぶと、金額がその場で変わる
export default function OrderForm({ item }: { item: ShopItem }) {
  const ready = useReady();
  const [v, setV] = useState(() => initialValues(item.options));
  const [n, setN] = useState(1);
  const [tried, setTried] = useState(false);
  const [added, setAdded] = useState(false);
  const shown = shownOptions(item.options, v);
  const q = quote(item.price, item.options, v);
  const extras = q.lines.filter((l) => l.add > 0);
  const set = (k: string, x: string) => {
    setAdded(false);
    setV({ ...v, [k]: x });
  };

  if (item.soldOut) return <p className="sh-soldout">ただいま在庫切れです。入荷までお待ちください。</p>;
  return (
    <form
      className="sh-form sh-order"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!q.ok) {
          setTried(true);
          const first = shown.find((o) => q.errors[o.key]);
          document.getElementById(`opt-${first?.key}`)?.focus();
          return;
        }
        // 表示していない項目(使わない選択肢)は入れない
        addLine(item.id, Object.fromEntries(shown.filter((o) => v[o.key]?.trim()).map((o) => [o.key, v[o.key].normalize("NFKC").trim()])), n);
        setAdded(true);
        setTried(false);
      }}
    >
      <fieldset disabled={!ready}>
        {shown.length > 0 && <h2>オーダー内容を選ぶ</h2>}
        {shown.map((o) => {
          const err = tried && q.errors[o.key];
          const id = `opt-${o.key}`;
          const describe = [o.hint && `${id}-h`, err && `${id}-e`].filter(Boolean).join(" ") || undefined;
          return (
            <div className="sh-opt" key={o.key}>
              <label htmlFor={id}>
                {o.label}
                {o.optional && <small>任意</small>}
              </label>
              {o.kind === "select" ? (
                <select id={id} value={v[o.key]} aria-describedby={describe} onChange={(e) => set(o.key, e.target.value)}>
                  {o.choices!.map((c) => (
                    <option key={c.label} value={c.label}>
                      {c.label}
                      {c.add ? `(+${yen(c.add)})` : ""}
                    </option>
                  ))}
                </select>
              ) : o.kind === "number" ? (
                <span className="sh-num">
                  <input id={id} inputMode="decimal" autoComplete="off" value={v[o.key]} aria-invalid={Boolean(err)} aria-describedby={describe} onChange={(e) => set(o.key, e.target.value)} />
                  {o.unit}
                </span>
              ) : (
                <input id={id} maxLength={100} value={v[o.key]} aria-describedby={describe} onChange={(e) => set(o.key, e.target.value)} />
              )}
              {o.hint && (
                <p id={`${id}-h`} className="sh-hint">
                  {o.hint}
                </p>
              )}
              {err && (
                <p id={`${id}-e`} className="sh-err">
                  {err}
                </p>
              )}
            </div>
          );
        })}
        {item.price > 0 ? (
          <div className="sh-buy">
            <p className="sh-sum" aria-live="polite">
              {item.options.length > 0 && <span>{q.ok ? "この内容で" : "選んだ分まで"}</span>}
              <b>{yen(q.price * n)}</b>
              <small>税込</small>
            </p>
            {extras.length > 0 && (
              <p className="sh-hint">
                基本 {yen(item.price)}
                {extras.map((l) => `、${l.label} +${yen(l.add)}`)}
                {n > 1 && ` × ${n}点`}
              </p>
            )}
            <div className="sh-add">
              <label>
                数量
                <select value={n} onChange={(e) => setN(Number(e.target.value))}>
                  {Array.from({ length: 10 }, (_, i) => (
                    <option key={i}>{i + 1}</option>
                  ))}
                </select>
              </label>
              <button className="sh-btn">カートに入れる</button>
            </div>
            <p role="status" className="sh-added">
              {added && (
                <>
                  {n}点をカートに入れました。<Link href="/shop/cart">カートを見る</Link>
                </>
              )}
            </p>
          </div>
        ) : (
          <p className="sh-pay">価格は準備中です。決まりしだい、ここからご注文いただけるようになります。</p>
        )}
      </fieldset>
    </form>
  );
}
