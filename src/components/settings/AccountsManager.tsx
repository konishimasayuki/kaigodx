"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Plus } from "lucide-react";
import { Card, Table, Button, Modal, Field, inputCls, api } from "@/components/ui";
import type { Account } from "@/lib/types";

const CATS: Account["category"][] = ["資産", "負債", "純資産", "収益", "費用"];

export default function AccountsManager({ accounts }: { accounts: Account[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Account | null | undefined>(undefined);
  const [msg, setMsg] = useState("");

  async function remove(a: Account) {
    setMsg("");
    const r = await api("/api/accounts", "DELETE", { name: a.name });
    if (!r.ok) setMsg(r.message || "削除できませんでした");
    router.refresh();
  }

  return (
    <Card className="mb-6">
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <div>
          <h2 className="text-sm font-bold text-slate-700">勘定科目</h2>
          <p className="text-xs text-slate-400">仕訳入力で選べる科目です。名前を変えると過去の仕訳も変わります</p>
        </div>
        <Button onClick={() => setEditing(null)}>
          <Plus size={16} /> 科目を追加
        </Button>
      </div>
      {msg && <p className="mx-5 mb-3 rounded-lg bg-red-50 text-red-600 text-sm px-3 py-2">{msg}</p>}
      <Table headers={["コード", "科目名", "区分", ""]}>
        {accounts.map((a) => (
          <tr key={a.name} className="hover:bg-slate-50">
            <td className="px-4 py-2 text-slate-500">{a.code}</td>
            <td className="px-4 py-2">{a.name}</td>
            <td className="px-4 py-2 text-slate-500">{a.category}</td>
            <td className="px-4 py-2 whitespace-nowrap text-right">
              <button onClick={() => setEditing(a)} className="p-1 text-slate-500 hover:text-brand" aria-label="編集">
                <Pencil size={15} />
              </button>
              <button onClick={() => remove(a)} className="p-1 text-slate-500 hover:text-red-500" aria-label="削除">
                <Trash2 size={15} />
              </button>
            </td>
          </tr>
        ))}
      </Table>
      {editing !== undefined && (
        <AccountModal
          account={editing ?? undefined}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            router.refresh();
          }}
        />
      )}
    </Card>
  );
}

function AccountModal({ account, onClose, onSaved }: { account?: Account; onClose: () => void; onSaved: () => void }) {
  const [code, setCode] = useState(account?.code ?? "");
  const [name, setName] = useState(account?.name ?? "");
  const [category, setCategory] = useState<Account["category"]>(account?.category ?? "費用");
  const [error, setError] = useState("");

  async function save() {
    const r = account
      ? await api("/api/accounts", "PUT", { originalName: account.name, code, name, category })
      : await api("/api/accounts", "POST", { code, name, category });
    if (r.ok) onSaved();
    else setError(r.message || "保存できませんでした");
  }

  return (
    <Modal title={account ? "勘定科目を編集" : "勘定科目を追加"} onClose={onClose}>
      <div className="grid grid-cols-3 gap-3">
        <Field label="コード">
          <input className={inputCls} value={code} onChange={(e) => setCode(e.target.value)} placeholder="例: 610" />
        </Field>
        <Field label="科目名" className="col-span-2">
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="例: 研修費" />
        </Field>
        <Field label="区分" className="col-span-3">
          <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as Account["category"])}>
            {CATS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
      </div>
      {error && <p className="text-sm text-red-500 mt-2">{error}</p>}
      <div className="flex justify-end gap-2 mt-4">
        <Button variant="secondary" onClick={onClose}>
          キャンセル
        </Button>
        <Button onClick={save}>保存</Button>
      </div>
    </Modal>
  );
}
