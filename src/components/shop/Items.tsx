import Link from "next/link";
import Photo from "./Photo";
import { priceLabel, type ShopItem } from "@/lib/shop";

export default function Items({ items }: { items: ShopItem[] }) {
  return (
    <ul className="sh-items">
      {items.map((p) => (
        <li key={p.id}>
          <Link href={`/shop/products/${encodeURIComponent(p.id)}`}>
            <span className="sh-pic">
              <Photo src={p.photos[0]} />
            </span>
            <span className="sh-name">{p.name}</span>
            <span className="sh-price">
              {priceLabel(p)}
              {p.price > 0 && <small>税込</small>}
              {p.soldOut && <em>在庫切れ</em>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
