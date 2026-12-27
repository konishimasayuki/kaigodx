import Link from "next/link";
import Photo from "@/components/shop/Photo";
import { CONSULT, loadItems, loadShop, yenJa } from "@/lib/shop";

export default async function Home() {
  const [items, s] = await Promise.all([loadItems(), loadShop()]);
  const made = items.filter((p) => p.madeToOrder);
  const profile: [string, string][] = [
    ["屋号", "KOU+(コウプラス)"],
    ["代表者", s.owner],
    ["事業形態", "個人事業"],
    ["開業日", "2026年11月1日"],
    ["所在地", s.address],
    ...(s.tel ? ([["電話番号", s.tel]] as [string, string][]) : []),
    ...(s.email ? ([["メールアドレス", s.email]] as [string, string][]) : []),
    ["事業内容", "医療的ケア用品・介護用品の製作と販売、オンライン介護相談"],
    ["主なお客さま", "医療的ケアや障がいのある子どもを育てるご家族"],
    ["販売方法", "自社のネットショップ"],
    ["代金の受け取り", "クレジットカード決済(Stripeを利用予定)"],
  ];
  return (
    <>
      <section className="sh-wrap hp-hero">
        <div>
          <h1>
            <span>その子に合う</span>
            <span>ケア用品を、</span>
            <span>一つずつ手づくり。</span>
          </h1>
          <p>KOU+(コウプラス)は、医療的ケアのある子どものための用品を製作し、ネットショップで販売する事業者です。日々の介護の相談も、オンラインでお受けします。</p>
        </div>
        <div className="hp-arch">
          <Photo src="/shop/img/sensor-1.jpg" alt="花柄の布で手づくりした、センサーの固定バンド" eager />
        </div>
      </section>

      <section id="business" className="sh-wrap hp-sec">
        <h2>事業内容</h2>
        <div>
          <article>
            <h3>ケア用品の製作・販売</h3>
            <p>気管切開、人工呼吸器、胃ろうなど、医療的ケアで毎日使う布の用品を製作しています。長さや幅、厚さ、お肌にあたる生地まで、お一人ずつのご希望に合わせてお作りし、自社のネットショップで販売します。</p>
            <Link href="/shop/products">商品と価格を見る</Link>
          </article>
          <article>
            <h3>オンライン介護相談</h3>
            <p>
              食事や着替え、移動、用品の選び方など、日々の介護の困りごとを、ビデオ通話でお聞きします。{CONSULT.minutes}分 {yenJa(CONSULT.price)}(税込)の予約制です。診断や治療についての相談は行いません。
            </p>
            <Link href="/shop/consultation">相談の内容を見る</Link>
          </article>
        </div>
      </section>

      <section id="products" className="hp-band">
        <div className="sh-wrap">
          <h2>製作しているもの</h2>
          <ul className="hp-made">
            {made.slice(0, 4).map((p) => (
              <li key={p.id}>
                <Link href={`/shop/products/${encodeURIComponent(p.id)}`}>
                  <Photo src={p.photos[0]} />
                  <b>{p.name}</b>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="sh-wrap hp-sec">
        <h2>ご注文からお届けまで</h2>
        <ol className="hp-flow">
          <li>
            <b>内容を選ぶ</b>
            ネットショップで、サイズや生地、ご希望の柄を選びます。金額はその場で分かります。
          </li>
          <li>
            <b>お支払い</b>
            クレジットカードでお支払いいただきます。
          </li>
          <li>
            <b>製作</b>
            ご注文の内容に合わせて、一つずつお作りします。
          </li>
          <li>
            <b>お届け</b>
            できあがりしだい、ご自宅へ発送します。
          </li>
        </ol>
      </section>

      <section id="profile" className="sh-wrap hp-sec">
        <h2>事業者概要</h2>
        <dl className="sh-dl">
          {profile.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="contact" className="sh-wrap hp-sec last">
        <h2>お問い合わせ</h2>
        <div>
          {s.tel || s.email ? (
            <p>
              {s.tel && (
                <>
                  電話 <a href={`tel:${s.tel.replace(/[^0-9+]/g, "")}`}>{s.tel}</a>
                  <br />
                </>
              )}
              {s.email && (
                <>
                  メール <a href={`mailto:${s.email}`}>{s.email}</a>
                </>
              )}
            </p>
          ) : (
            <p>お問い合わせの窓口は、ただいま準備中です。</p>
          )}
        </div>
      </section>
    </>
  );
}
