import type { CSSProperties } from "react";
import { yen } from "@/lib/tax";
import type { BillingDoc, Settings } from "@/lib/types";

const TITLE = { quote: "見積書", invoice: "請求書", receipt: "領収書" } as const;
const GRAND = { quote: "お見積金額(税込)", invoice: "ご請求金額(税込)", receipt: "領収金額(税込)" } as const;

const fmt = (d: string) => (d ? `${d.slice(0, 4)}年${Number(d.slice(5, 7))}月${Number(d.slice(8, 10))}日` : "");

type Props = {
  doc: BillingDoc;
  company: Settings["company"];
  note: string;
  tpl: number;
  color: string;
  seal?: string; // 社印の画像。入れないときは空
};

// 帳票の用紙(A4・幅794px固定)。印刷画面にも、テンプレート選択の見本にも使う
export default function DocSheet({ doc, company: c, note, tpl, color, seal }: Props) {
  const receipt = doc.type === "receipt";
  const notes = [doc.note, note].filter(Boolean).join("\n");
  return (
    <div className={`pd-paper pd-t${tpl}`} style={{ "--pd-c": color } as CSSProperties}>
      <div className="pd-top">
        <h1 className="pd-title">{TITLE[doc.type]}</h1>
        <dl className="pd-meta">
          <div>
            <dt>No.</dt>
            <dd>{doc.no}</dd>
          </div>
          <div>
            <dt>発行日</dt>
            <dd>{fmt(doc.issueDate)}</dd>
          </div>
          {doc.dueDate && !receipt && (
            <div>
              <dt>{doc.type === "quote" ? "有効期限" : "お支払期限"}</dt>
              <dd>{fmt(doc.dueDate)}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="pd-parties">
        <div className="pd-to">
          <p className="pd-to-name">
            {doc.customerName} <span>{doc.customerHonorific}</span>
          </p>
          {doc.customerAddress && <p className="pd-to-addr">{doc.customerAddress}</p>}
          {!receipt && <p className="pd-lead">下記のとおり{doc.type === "quote" ? "お見積り" : "ご請求"}申し上げます。</p>}
        </div>
        <div className="pd-from">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {seal && <img className="pd-seal" src={seal} alt="社印" />}
          <p className="pd-from-name">{c.name}</p>
          {c.owner && <p>{c.owner}</p>}
          {c.zip && <p>〒{c.zip}</p>}
          {c.address && <p>{c.address}</p>}
          {c.tel && <p>TEL {c.tel}</p>}
          {c.email && <p>{c.email}</p>}
          {c.invoiceNo && <p>登録番号 {c.invoiceNo}</p>}
        </div>
      </div>

      {!receipt && doc.subject && <p className="pd-subject">件名: {doc.subject}</p>}
      <div className={`pd-grand${receipt ? " wide" : ""}`}>
        <span>{GRAND[doc.type]}</span>
        <b>{yen(doc.total)}</b>
      </div>

      {receipt ? <ReceiptBody doc={doc} /> : <Items doc={doc} />}

      {doc.type === "invoice" && c.bankInfo && (
        <div className="pd-box">
          <b>お振込先</b>
          <p>{c.bankInfo}</p>
        </div>
      )}
      {notes && (
        <div className="pd-box">
          <b>備考</b>
          <p>{notes}</p>
        </div>
      )}
    </div>
  );
}

function TaxRows({ doc }: { doc: BillingDoc }) {
  return doc.groups.map((g) => (
    <tr key={g.rate}>
      <td>{g.rate === 0 ? "非課税対象" : `${g.rate}%対象(税抜)`}</td>
      <td className="num">{yen(g.base)}</td>
      <td>消費税</td>
      <td className="num">{yen(g.tax)}</td>
    </tr>
  ));
}

function Items({ doc }: { doc: BillingDoc }) {
  return (
    <>
      <table className="pd-table">
        <colgroup>
          <col />
          <col style={{ width: 76 }} />
          <col style={{ width: 104 }} />
          <col style={{ width: 64 }} />
          <col style={{ width: 118 }} />
        </colgroup>
        <thead>
          <tr>
            <th>品名</th>
            <th className="num">数量</th>
            <th className="num">単価</th>
            <th className="num">税率</th>
            <th className="num">金額(税抜)</th>
          </tr>
        </thead>
        <tbody>
          {doc.items.map((it, i) => (
            <tr key={i}>
              <td className="name">
                {it.name}
                {it.rate === 8 ? " ※" : ""}
              </td>
              <td className="num">
                {it.qty}
                {it.unit}
              </td>
              <td className="num">{yen(it.price)}</td>
              <td className="num">{it.rate === 0 ? "非課税" : `${it.rate}%`}</td>
              <td className="num">{yen(it.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <table className="pd-sum">
        <tbody>
          <TaxRows doc={doc} />
          <tr className="sum">
            <td colSpan={2}>合計(税込)</td>
            <td colSpan={2} className="num">
              {yen(doc.total)}
            </td>
          </tr>
        </tbody>
      </table>
      {doc.items.some((i) => i.rate === 8) && <p className="pd-small">※は軽減税率(8%)対象品目です。</p>}
    </>
  );
}

function ReceiptBody({ doc }: { doc: BillingDoc }) {
  return (
    <>
      <p className="pd-proviso">
        <span>但し</span>
        {doc.proviso || "お品代として"}
      </p>
      <p className="pd-received">上記正に領収いたしました。</p>
      <table className="pd-sum left">
        <tbody>
          <TaxRows doc={doc} />
        </tbody>
      </table>
      {doc.method && <p className="pd-small">お支払方法: {doc.method}</p>}
    </>
  );
}
