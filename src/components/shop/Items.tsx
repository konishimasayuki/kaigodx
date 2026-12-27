import Link from "next/link";
import Art from "./Art";
import { needOf, yenJa, type ShopItem } from "@/lib/shop";

export default function Items({ items }: { items: ShopItem[] }) {
  return (
    <ul className="sh-items">
      {items.map((p) => (
        <li key={p.id}>
          <Link href={`/shop/products/${encodeURIComponent(p.id)}`}>
            <span className="sh-pic" style={{ background: needOf(p.category)?.color ?? "#EDF1F5" }}>
              <Art id={p.id} category={p.category} />
            </span>
            <span className="sh-name">{p.name}</span>
            <span className="sh-price">
              {yenJa(p.price)}
              <small>税込</small>
              {p.soldOut && <em>在庫切れ</em>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
