import Link from "next/link";
import Items from "@/components/shop/Items";
import Photo from "@/components/shop/Photo";
import { CONSULT, NEEDS, loadItems, yenJa } from "@/lib/shop";

export default async function ShopTop() {
  const items = await loadItems();
  const needs = NEEDS.map((n) => ({ ...n, list: items.filter((p) => n.cats.includes(p.category)) })).filter((n) => n.list.length);
  return (
    <>
      <section className="sh-hero">
        <svg className="sh-rainbow" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice" aria-hidden>
          <g fill="none" strokeWidth="44">
            <path d="M52 620A548 548 0 0 1 1148 620" stroke="#FF8A80" />
            <path d="M96 620A504 504 0 0 1 1104 620" stroke="#FFD166" />
            <path d="M140 620A460 460 0 0 1 1060 620" stroke="#7DD3C0" />
          </g>
        </svg>
        <div className="sh-herotext">
          <h1>
            手づくりの
            <br />
            ケア用品店
          </h1>
          <p>
            <span>気管切開、人工呼吸器、胃ろう。</span>
            <span>好きな柄と、その子に合うサイズで、</span>
            <span>一つずつお作りします。</span>
          </p>
          <div className="sh-btns">
            <Link className="sh-btn" href="/shop/products">
              商品を見る
            </Link>
            <Link className="sh-btn line" href="/shop/consultation">
              介護の相談をする
            </Link>
          </div>
        </div>
        <div className="sh-stand" aria-hidden>
          {items.slice(0, 4).map((p) => (
            <Photo key={p.id} src={p.photos[0]} eager />
          ))}
        </div>
      </section>

      <section className="sh-wrap sh-sec">
        <h2>使う場面から探す</h2>
        <ul className="sh-needs">
          {needs.map((n) => (
            <li key={n.key}>
              <Link href={`/shop/products?need=${n.key}`} style={{ background: n.color }}>
                <Photo src={n.list[n.list.length - 1].photos[0]} />
                <span>
                  <b>{n.label}</b>
                  <small>{n.list.map((p) => p.name).join("、")}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="sh-wrap sh-sec">
        <div className="sh-headrow">
          <h2>取り扱い商品</h2>
          {items.length > 8 && <Link href="/shop/products">{items.length}点すべて見る</Link>}
        </div>
        <Items items={items.slice(0, 8)} />
      </section>

      <section className="sh-consult">
        <div className="sh-wrap">
          <div>
            <h2>
              うちの子の場合は、
              <br />
              どうすればいい?
            </h2>
            <p>食事の姿勢、着替え、用品の選び方。日々の介護で困っていることを、ビデオ通話で相談できます。自宅からスマホで話せます。</p>
            <Link className="sh-btn" href="/shop/consultation">
              相談の日時を選ぶ
            </Link>
          </div>
          <p className="sh-ticket">
            <span>オンライン相談</span>
            <b>{CONSULT.minutes}分</b>
            <strong>{yenJa(CONSULT.price)}</strong>
            <small>税込・カードで事前払い</small>
          </p>
        </div>
      </section>
    </>
  );
}
