import { notFound } from "next/navigation";
import { docStore, settingsStore } from "@/lib/store";
import { yen } from "@/lib/tax";
import type { BillingDoc, Settings } from "@/lib/types";
import PrintBar from "./PrintBar";

const TITLE = { quote: "御 見 積 書", invoice: "請 求 書", receipt: "領 収 書" } as const;
const LABEL = { quote: "見積書", invoice: "請求書", receipt: "領収書" } as const;

const fmt = (d: string) => (d ? `${d.slice(0, 4)}年${Number(d.slice(5, 7))}月${Number(d.slice(8, 10))}日` : "");

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const doc = (await docStore.list()).find((d) => d.id === id);
  return { title: doc ? `${LABEL[doc.type]}_${doc.no}_${doc.customerName}` : "帳票" };
}

export default async function PrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [docs, s] = await Promise.all([docStore.list(), settingsStore.get()]);
  const doc = docs.find((d) => d.id === id);
  if (!doc) notFound();

  return (
    <div className="min-h-screen bg-slate-200 print:bg-white">
      <style>{`@page { size: A4; margin: 12mm; } @media print { html, body { background: #fff; } }`}</style>
      <PrintBar title={`${LABEL[doc.type]} ${doc.no} ${doc.customerName}`} />
      <div className="py-6 print:py-0">
        <article
          className="mx-auto bg-white w-[210mm] max-w-full min-h-[297mm] print:min-h-0 p-[14mm] print:p-0 shadow print:shadow-none text-slate-900 text-[13px] leading-relaxed"
          style={{ ["--doc" as string]: s.docs.color }}
        >
          <Sheet doc={doc} s={s} />
        </article>
      </div>
    </div>
  );
}

function Sheet({ doc, s }: { doc: BillingDoc; s: Settings }) {
  const c = s.docs.color;
  const note = doc.type === "quote" ? s.docs.noteQuote : doc.type === "invoice" ? s.docs.noteInvoice : s.docs.noteReceipt;
  const hasReduced = doc.items.some((i) => i.rate === 8);

  return (
    <>
      <h1 className="text-center text-[26px] font-bold tracking-[0.3em] pb-2 mb-6 border-b-4" style={{ color: c, borderColor: c }}>
        {TITLE[doc.type]}
      </h1>

      <div className="flex justify-between gap-6 mb-6">
        <div className="flex-1 min-w-0">
          <p className="text-[18px] font-bold border-b-2 border-slate-800 pb-1 inline-block min-w-[60%]">
            {doc.customerName} {doc.customerHonorific}
          </p>
          {doc.customerAddress && <p className="mt-1 text-slate-600">{doc.customerAddress}</p>}
          {doc.type === "quote" && <p className="mt-3">下記のとおりお見積り申し上げます。</p>}
          {doc.type === "invoice" && <p className="mt-3">下記のとおりご請求申し上げます。</p>}
        </div>
        <div className="text-right text-[12px] shrink-0 w-[42%]">
          <table className="ml-auto mb-3">
            <tbody>
              <tr>
                <td className="pr-3 text-slate-500">番号</td>
                <td>{doc.no}</td>
              </tr>
              <tr>
                <td className="pr-3 text-slate-500">発行日</td>
                <td>{fmt(doc.issueDate)}</td>
              </tr>
              {doc.dueDate && doc.type !== "receipt" && (
                <tr>
                  <td className="pr-3 text-slate-500">{doc.type === "quote" ? "有効期限" : "お支払期限"}</td>
                  <td>{fmt(doc.dueDate)}</td>
                </tr>
              )}
            </tbody>
          </table>
          <p className="text-[14px] font-bold">{s.company.name}</p>
          {s.company.owner && <p>{s.company.owner}</p>}
          {(s.company.zip || s.company.address) && (
            <p>
              {s.company.zip && `〒${s.company.zip} `}
              {s.company.address}
            </p>
          )}
          {s.company.tel && <p>TEL {s.company.tel}</p>}
          {s.company.email && <p>{s.company.email}</p>}
          {s.company.invoiceNo && <p>登録番号 {s.company.invoiceNo}</p>}
        </div>
      </div>

      {doc.type === "receipt" ? (
        <Receipt doc={doc} c={c} note={note} />
      ) : (
        <>
          {doc.subject && <p className="mb-2">件名:{doc.subject}</p>}
          <div className="flex items-stretch border-2 mb-5 w-[70%]" style={{ borderColor: c }}>
            <div className="px-4 py-2.5 text-white font-bold text-[13px] flex items-center" style={{ background: c }}>
              {doc.type === "quote" ? "お見積金額(税込)" : "ご請求金額(税込)"}
            </div>
            <div className="flex-1 px-4 py-2 text-right text-[22px] font-bold">{yen(doc.total)}-</div>
          </div>

          <table className="w-full border-collapse mb-3 text-[12px]">
            <thead>
              <tr style={{ background: c }} className="text-white">
                <th className="text-left font-semibold px-2 py-1.5">品名</th>
                <th className="text-right font-semibold px-2 py-1.5 w-[12%]">数量</th>
                <th className="text-right font-semibold px-2 py-1.5 w-[16%]">単価</th>
                <th className="text-right font-semibold px-2 py-1.5 w-[10%]">税率</th>
                <th className="text-right font-semibold px-2 py-1.5 w-[18%]">金額(税抜)</th>
              </tr>
            </thead>
            <tbody>
              {doc.items.map((it, i) => (
                <tr key={i} className="border-b border-slate-200">
                  <td className="px-2 py-1.5">
                    {it.name}
                    {it.rate === 8 ? " ※" : ""}
                  </td>
                  <td className="px-2 py-1.5 text-right">
                    {it.qty}
                    {it.unit}
                  </td>
                  <td className="px-2 py-1.5 text-right">{yen(it.price)}</td>
                  <td className="px-2 py-1.5 text-right">{it.rate === 0 ? "非課税" : `${it.rate}%`}</td>
                  <td className="px-2 py-1.5 text-right">{yen(it.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end mb-4">
            <table className="text-[12px] min-w-[55%]">
              <tbody>
                {doc.groups.map((g) => (
                  <tr key={g.rate} className="border-b border-slate-200">
                    <td className="px-2 py-1 text-slate-600">{g.rate === 0 ? "非課税対象" : `${g.rate}%対象(税抜)`}</td>
                    <td className="px-2 py-1 text-right">{yen(g.base)}</td>
                    <td className="px-2 py-1 text-slate-600">消費税</td>
                    <td className="px-2 py-1 text-right">{yen(g.tax)}</td>
                  </tr>
                ))}
                <tr className="font-bold text-[14px]">
                  <td className="px-2 pt-2" colSpan={2}>
                    合計(税込)
                  </td>
                  <td className="px-2 pt-2 text-right" colSpan={2}>
                    {yen(doc.total)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          {hasReduced && <p className="text-[11px] text-slate-500 mb-3">※は軽減税率(8%)対象品目です。</p>}

          {doc.type === "invoice" && s.company.bankInfo && (
            <div className="border border-slate-300 rounded p-3 mb-3 whitespace-pre-wrap text-[12px]">
              <p className="font-bold mb-1">お振込先</p>
              {s.company.bankInfo}
            </div>
          )}
          {(note || doc.note) && (
            <div className="border border-slate-300 rounded p-3 whitespace-pre-wrap text-[12px]">
              <p className="font-bold mb-1">備考</p>
              {[doc.note, note].filter(Boolean).join("\n")}
            </div>
          )}
        </>
      )}
    </>
  );
}

function Receipt({ doc, c, note }: { doc: BillingDoc; c: string; note: string }) {
  return (
    <div>
      <div className="flex items-stretch border-2 mb-5" style={{ borderColor: c }}>
        <div className="px-5 py-3 text-white font-bold flex items-center" style={{ background: c }}>
          金額(税込)
        </div>
        <div className="flex-1 px-4 py-2 text-center text-[28px] font-bold">{yen(doc.total)}-</div>
      </div>
      <table className="w-full border-collapse text-[13px] mb-4">
        <tbody>
          <tr className="border border-slate-300">
            <td className="bg-slate-50 px-3 py-2 w-[25%] font-semibold">但し書き</td>
            <td className="px-3 py-2">{doc.proviso || "お品代として"}</td>
          </tr>
          {doc.method && (
            <tr className="border border-slate-300">
              <td className="bg-slate-50 px-3 py-2 font-semibold">お支払方法</td>
              <td className="px-3 py-2">{doc.method}</td>
            </tr>
          )}
          {doc.groups.map((g) => (
            <tr key={g.rate} className="border border-slate-300">
              <td className="bg-slate-50 px-3 py-2 font-semibold">{g.rate === 0 ? "非課税" : `内訳 ${g.rate}%対象`}</td>
              <td className="px-3 py-2">
                税抜 {yen(g.base)} / 消費税 {yen(g.tax)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mb-3">上記金額、正に領収いたしました。</p>
      {note && <p className="text-[12px] whitespace-pre-wrap text-slate-600">{note}</p>}
    </div>
  );
}
