"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Modal, Field, Button, inputCls, api } from "@/components/ui";
import { calcDoc, yen, type ItemInput, type Rounding } from "@/lib/tax";
import type { BillingDoc, DocType, TaxRate } from "@/lib/types";

const LABEL: Record<DocType, string> = { quote: "見積書", invoice: "請求書", receipt: "領収書" };
const STATUSES: Record<DocType, string[]> = {
  quote: ["下書き", "提出済み", "受注", "失注"],
  invoice: ["未入金", "一部入金", "入金済み"],
  receipt: ["発行済み"],
};
const METHODS = ["現金", "振込", "クレジットカード", "その他"];

type Props = {
  type: DocType;
  doc?: BillingDoc;
  rounding: Rounding;
  defaultRate: TaxRate;
  onClose: () => void;
  onSaved: () => void;
};

const emptyRow = (rate: TaxRate): ItemInput => ({ name: "", qty: 1, unit: "個", price: 0, rate });

export default function DocEditor({ type, doc, rounding, defaultRate, onClose, onSaved }: Props) {
  const isEdit = Boolean(doc);
  const [customerName, setCustomerName] = useState(doc?.customerName ?? "");
  const [honorific, setHonorific] = useState<"御中" | "様">(doc?.customerHonorific ?? (type === "receipt" ? "様" : "御中"));
  const [customerAddress, setCustomerAddress] = useState(doc?.customerAddress ?? "");
  const [subject, setSubject] = useState(doc?.subject ?? "");
  const [issueDate, setIssueDate] = useState(doc?.issueDate ?? "");
  const [dueDate, setDueDate] = useState(doc?.dueDate ?? "");
  const [status, setStatus] = useState(doc?.status ?? STATUSES[type][0]);
  const [note, setNote] = useState(doc?.note ?? "");
  const [proviso, setProviso] = useState(doc?.proviso ?? "お品代として");
  const [method, setMethod] = useState(doc?.method ?? "現金");
  const [items, setItems] = useState<ItemInput[]>(
    doc?.items?.length ? doc.items.map((i) => ({ name: i.name, qty: i.qty, unit: i.unit, price: i.price, rate: i.rate })) : [emptyRow(defaultRate)]
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const calc = useMemo(() => calcDoc(items, rounding), [items, rounding]);

  function setItem(i: number, patch: Partial<ItemInput>) {
    setItems((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  async function save() {
    setError("");
    if (!customerName.trim()) return setError("宛名を入力してください");
    if (!items.some((i) => i.name.trim())) return setError("明細を1行以上入力してください");
    setSaving(true);
    const payload = {
      customerName,
      customerHonorific: honorific,
      customerAddress,
      subject,
      ...(issueDate ? { issueDate } : {}),
      dueDate,
      status,
      note,
      items,
      ...(type === "receipt" ? { proviso, method } : {}),
    };
    const r = isEdit ? await api("/api/docs", "PUT", { id: doc!.id, ...payload }) : await api("/api/docs", "POST", { type, ...payload });
    setSaving(false);
    if (r.ok) onSaved();
    else setError(r.message || "保存できませんでした");
  }

  return (
    <Modal title={`${LABEL[type]}を${isEdit ? "編集" : "作成"}`} onClose={onClose} wide>
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Field label="宛名 *" className="md:col-span-2">
            <input className={inputCls} value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="例: 株式会社〇〇 / 山田 太郎" />
          </Field>
          <Field label="敬称">
            <select className={inputCls} value={honorific} onChange={(e) => setHonorific(e.target.value as "御中" | "様")}>
              <option value="御中">御中(会社・団体)</option>
              <option value="様">様(個人)</option>
            </select>
          </Field>
        </div>

        {type !== "receipt" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="宛先住所(任意)">
              <input className={inputCls} value={customerAddress} onChange={(e) => setCustomerAddress(e.target.value)} />
            </Field>
            <Field label="件名">
              <input className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="例: 介護用品 納品分" />
            </Field>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Field label="発行日" hint={isEdit ? undefined : "空欄なら今日"}>
            <input type="date" className={inputCls} value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
          </Field>
          {type !== "receipt" && (
            <Field label={type === "quote" ? "有効期限" : "支払期限"} hint={isEdit ? undefined : "空欄なら設定の日数で自動"}>
              <input type="date" className={inputCls} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </Field>
          )}
          {type === "receipt" ? (
            <Field label="お支払方法">
              <select className={inputCls} value={method} onChange={(e) => setMethod(e.target.value)}>
                {METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>
          ) : (
            isEdit && (
              <Field label="状態">
                <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}>
                  {STATUSES[type].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
            )
          )}
        </div>

        {type === "receipt" && (
          <Field label="但し書き">
            <input className={inputCls} value={proviso} onChange={(e) => setProviso(e.target.value)} placeholder="例: お品代として" />
          </Field>
        )}

        <div>
          <p className="text-xs font-medium text-slate-500 mb-1">明細(金額は税抜で入力)</p>
          <div className="space-y-2">
            {items.map((it, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-center bg-slate-50 rounded-lg p-2">
                <input
                  className={`${inputCls} col-span-12 md:col-span-5`}
                  placeholder="品名"
                  value={it.name}
                  onChange={(e) => setItem(i, { name: e.target.value })}
                />
                <input
                  type="number"
                  className={`${inputCls} col-span-3 md:col-span-1`}
                  aria-label="数量"
                  value={it.qty}
                  onChange={(e) => setItem(i, { qty: Number(e.target.value) })}
                />
                <input
                  className={`${inputCls} col-span-2 md:col-span-1`}
                  aria-label="単位"
                  value={it.unit}
                  onChange={(e) => setItem(i, { unit: e.target.value })}
                />
                <input
                  type="number"
                  className={`${inputCls} col-span-4 md:col-span-2`}
                  aria-label="単価(税抜)"
                  placeholder="単価"
                  value={it.price}
                  onChange={(e) => setItem(i, { price: Number(e.target.value) })}
                />
                <select
                  className={`${inputCls} col-span-2 md:col-span-2`}
                  aria-label="税率"
                  value={it.rate}
                  onChange={(e) => setItem(i, { rate: Number(e.target.value) as TaxRate })}
                >
                  <option value={10}>10%</option>
                  <option value={8}>8%(軽減)</option>
                  <option value={0}>非課税</option>
                </select>
                <button
                  type="button"
                  onClick={() => setItems((rows) => (rows.length > 1 ? rows.filter((_, idx) => idx !== i) : rows))}
                  className="col-span-1 flex justify-center text-slate-400 hover:text-red-500"
                  aria-label="この行を削除"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
          <Button variant="ghost" className="mt-2" type="button" onClick={() => setItems((rows) => [...rows, emptyRow(defaultRate)])}>
            <Plus size={16} /> 行を追加
          </Button>
        </div>

        <div className="flex justify-end">
          <table className="text-sm">
            <tbody>
              {calc.groups.map((g) => (
                <tr key={g.rate}>
                  <td className="pr-6 text-slate-500">{g.rate === 0 ? "非課税" : `${g.rate}%対象`}</td>
                  <td className="text-right pr-6">{yen(g.base)}</td>
                  <td className="text-slate-500 pr-3">消費税</td>
                  <td className="text-right">{yen(g.tax)}</td>
                </tr>
              ))}
              <tr className="font-bold text-slate-800">
                <td className="pr-6 pt-2">合計(税込)</td>
                <td colSpan={3} className="text-right pt-2 text-lg">
                  {yen(calc.total)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {type !== "receipt" && (
          <Field label="備考(この帳票だけ)">
            <textarea className={inputCls} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        )}

        {error && <p className="text-sm text-red-500">{error}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" type="button" onClick={onClose}>
            キャンセル
          </Button>
          <Button type="button" onClick={save} disabled={saving}>
            {saving ? "保存中..." : "保存"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
