"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Printer, Pencil, Trash2, FileOutput, Wallet, Receipt } from "lucide-react";
import { Card, Table, Badge, Button, Modal, Field, inputCls, api } from "@/components/ui";
import DocEditor from "./DocEditor";
import { yen, todayJST, type Rounding } from "@/lib/tax";
import type { BillingDoc, DocType, TaxRate } from "@/lib/types";

const STATUS_COLOR: Record<string, "blue" | "green" | "gray" | "red"> = {
  下書き: "gray",
  提出済み: "blue",
  受注: "green",
  失注: "gray",
  未入金: "red",
  一部入金: "blue",
  入金済み: "green",
  発行済み: "green",
};

type Props = {
  type: DocType;
  docs: BillingDoc[];
  rounding: Rounding;
  defaultRate: TaxRate;
};

export default function DocsPage({ type, docs, rounding, defaultRate }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState<BillingDoc | null | undefined>(undefined); // undefined=閉, null=新規
  const [paying, setPaying] = useState<BillingDoc | null>(null);
  const [filter, setFilter] = useState("すべて");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [confirmDel, setConfirmDel] = useState<BillingDoc | null>(null);

  const [sentNow, setSentNow] = useState<Record<string, boolean>>({}); // 押した直後の表示(保存を待たない)
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  function toggleSent(d: BillingDoc, sent: boolean) {
    setSentNow((x) => ({ ...x, [d.id]: sent }));
    // 続けて押しても前の保存を上書きしないよう、1件ずつ順番に保存する
    queue.current = queue.current.then(async () => {
      const r = await api("/api/docs/sent", "PUT", { id: d.id, sent }).catch(() => ({ ok: false, message: "通信できませんでした" }));
      if (r.ok) return router.refresh();
      setSentNow((x) => ({ ...x, [d.id]: !sent }));
      alertMsg(r.message || "保存できませんでした");
    });
  }

  const statuses = useMemo(() => ["すべて", ...new Set(docs.map((d) => d.status))], [docs]);
  const shown = filter === "すべて" ? docs : docs.filter((d) => d.status === filter);
  const total = shown.reduce((s, d) => s + d.total, 0);
  const unpaid = type === "invoice" ? docs.reduce((s, d) => s + Math.max(0, d.total - (d.paid ?? 0)), 0) : 0;

  async function run(fn: () => Promise<{ ok: boolean; message?: string }>, done?: string) {
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (!r.ok) alertMsg(r.message || "処理できませんでした");
    else {
      if (done) router.push(done);
      router.refresh();
    }
  }
  function alertMsg(m: string) {
    // ダイアログを使わずに画面上部に出す
    setMsg(m);
    setTimeout(() => setMsg(""), 4000);
  }

  const status = (d: BillingDoc) => (
    <div className="flex items-center gap-3">
      <Badge color={STATUS_COLOR[d.status] ?? "gray"}>{d.status}</Badge>
      {type === "invoice" && (
        <label className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap py-1 text-xs text-slate-600">
          <input type="checkbox" className="h-5 w-5 md:h-4 md:w-4" checked={sentNow[d.id] ?? Boolean(d.sent)} onChange={(e) => toggleSent(d, e.target.checked)} />
          送付済
        </label>
      )}
    </div>
  );

  const actions = (d: BillingDoc) => (
    <>
                  <a
                    href={`/print/${d.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-brand hover:bg-brand-light"
                  >
                    <Printer size={14} /> 印刷・PDF
                  </a>
                  <button onClick={() => setEditing(d)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100">
                    <Pencil size={14} /> 編集
                  </button>
                  {type === "quote" && d.status !== "受注" && (
                    <button
                      disabled={busy}
                      onClick={() => run(() => api("/api/docs/convert", "POST", { id: d.id }), "/billing/invoices")}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                    >
                      <FileOutput size={14} /> 請求書にする
                    </button>
                  )}
                  {type === "invoice" && d.status !== "入金済み" && (
                    <button onClick={() => setPaying(d)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50">
                      <Wallet size={14} /> 入金登録
                    </button>
                  )}
                  {type === "invoice" && d.status === "入金済み" && (
                    <button
                      disabled={busy}
                      onClick={() => run(() => api("/api/docs/receipt", "POST", { id: d.id }), "/billing/receipts")}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      <Receipt size={14} /> 領収書を作る
                    </button>
                  )}
                  <button onClick={() => setConfirmDel(d)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-500 hover:bg-red-50">
                    <Trash2 size={14} /> 削除
                  </button>
    </>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="flex flex-wrap gap-1">
          {statuses.map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`rounded-full px-3 py-1 text-xs font-medium border ${filter === s ? "bg-brand text-white border-brand" : "bg-white text-slate-600 border-slate-200"}`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="ml-auto">
          <Button onClick={() => setEditing(null)}>
            <Plus size={16} /> 新規作成
          </Button>
        </div>
      </div>

      {msg && <p className="mb-3 rounded-lg bg-red-50 text-red-600 text-sm px-3 py-2">{msg}</p>}

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
        <Card className="p-4">
          <p className="text-xs text-slate-400">件数</p>
          <p className="text-xl font-bold text-slate-800">{shown.length}件</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-400">合計金額(税込)</p>
          <p className="text-xl font-bold text-slate-800">{yen(total)}</p>
        </Card>
        {type === "invoice" && (
          <Card className="p-4">
            <p className="text-xs text-slate-400">未入金残高</p>
            <p className="text-xl font-bold text-red-600">{yen(unpaid)}</p>
          </Card>
        )}
      </div>

      <div className="md:hidden space-y-3">
        {shown.map((d) => (
          <Card key={d.id} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs text-slate-400">
                  {d.no} ・ {d.issueDate}
                </p>
                <p className="font-semibold text-slate-800 truncate">
                  {d.customerName} {d.customerHonorific}
                </p>
                <p className="text-xs text-slate-500 truncate">{type === "receipt" ? d.proviso : d.subject}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-bold text-slate-800">{yen(d.total)}</p>
              </div>
            </div>
            <div className="mt-2">{status(d)}</div>
            <div className="flex flex-wrap gap-1 mt-3 pt-3 border-t border-slate-100">{actions(d)}</div>
          </Card>
        ))}
        {shown.length === 0 && <p className="text-center text-sm text-slate-400 py-8">まだありません。「新規作成」から作れます</p>}
      </div>

      <Card className="hidden md:block">
        <Table headers={["番号", "発行日", "宛名", type === "receipt" ? "但し書き" : "件名", "金額(税込)", "状態", "操作"]}>
          {shown.map((d) => (
            <tr key={d.id} className="hover:bg-slate-50">
              <td className="px-4 py-2.5 whitespace-nowrap text-slate-500">{d.no}</td>
              <td className="px-4 py-2.5 whitespace-nowrap">{d.issueDate}</td>
              <td className="px-4 py-2.5 font-medium text-slate-700">
                {d.customerName} {d.customerHonorific}
              </td>
              <td className="px-4 py-2.5 text-slate-500">{type === "receipt" ? d.proviso : d.subject}</td>
              <td className="px-4 py-2.5 whitespace-nowrap text-right">
                {yen(d.total)}
                {type === "invoice" && (d.paid ?? 0) > 0 && d.paid! < d.total && (
                  <span className="block text-[11px] text-slate-400">入金 {yen(d.paid!)}</span>
                )}
              </td>
              <td className="px-4 py-2.5">
                {status(d)}
              </td>
              <td className="px-4 py-2.5">
                <div className="flex flex-wrap gap-1">{actions(d)}</div>
              </td>
            </tr>
          ))}
          {shown.length === 0 && (
            <tr>
              <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400">
                まだありません。「新規作成」から作れます
              </td>
            </tr>
          )}
        </Table>
      </Card>

      {editing !== undefined && (
        <DocEditor
          type={type}
          doc={editing ?? undefined}
          rounding={rounding}
          defaultRate={defaultRate}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            router.refresh();
          }}
        />
      )}

      {paying && (
        <PaymentModal
          doc={paying}
          onClose={() => setPaying(null)}
          onSaved={() => {
            setPaying(null);
            router.refresh();
          }}
        />
      )}

      {confirmDel && (
        <Modal title="削除の確認" onClose={() => setConfirmDel(null)}>
          <p className="text-sm text-slate-600 mb-1">
            「{confirmDel.no} {confirmDel.customerName}」を削除します。
          </p>
          <p className="text-xs text-slate-400 mb-4">この帳票から自動で作った仕訳もいっしょに削除されます。</p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmDel(null)}>
              やめる
            </Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={async () => {
                const id = confirmDel.id;
                setConfirmDel(null);
                await run(() => api("/api/docs", "DELETE", { id }));
              }}
            >
              削除する
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function PaymentModal({ doc, onClose, onSaved }: { doc: BillingDoc; onClose: () => void; onSaved: () => void }) {
  const remaining = Math.max(0, doc.total - (doc.paid ?? 0));
  const [date, setDate] = useState(todayJST());
  const [amount, setAmount] = useState<number>(remaining);
  const [method, setMethod] = useState("振込");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setSaving(true);
    const r = await api("/api/docs/payment", "POST", { id: doc.id, date, amount, method });
    setSaving(false);
    if (r.ok) onSaved();
    else setError(r.message || "登録できませんでした");
  }

  return (
    <Modal title="入金を登録" onClose={onClose}>
      <p className="text-sm text-slate-600 mb-3">
        {doc.no} {doc.customerName}(請求額 {yen(doc.total)} / 残り {yen(remaining)})
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="入金日">
          <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="入金額">
          <input type="number" className={inputCls} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        </Field>
        <Field label="入金方法" className="col-span-2">
          <select className={inputCls} value={method} onChange={(e) => setMethod(e.target.value)}>
            <option>振込</option>
            <option>現金</option>
            <option>クレジットカード</option>
            <option>その他</option>
          </select>
        </Field>
      </div>
      <p className="text-xs text-slate-400 mt-3">帳票設定で自動仕訳がオンなら、入金の仕訳(預金または現金 / 売掛金)が作られます。</p>
      {error && <p className="text-sm text-red-500 mt-2">{error}</p>}
      <div className="flex justify-end gap-2 mt-4">
        <Button variant="secondary" onClick={onClose}>
          キャンセル
        </Button>
        <Button onClick={save} disabled={saving}>
          {saving ? "登録中..." : "登録"}
        </Button>
      </div>
    </Modal>
  );
}
