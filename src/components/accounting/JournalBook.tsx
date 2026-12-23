"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { Card, Table, Badge, Modal, Button, api } from "@/components/ui";
import JournalForm from "@/components/JournalForm";
import { yen } from "@/lib/tax";
import type { Account, JournalEntry } from "@/lib/types";

export default function JournalBook({ entries, accounts }: { entries: JournalEntry[]; accounts: Account[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [deleting, setDeleting] = useState<JournalEntry | null>(null);
  const total = entries.reduce((s, e) => s + e.amount, 0);

  return (
    <Card>
      <div className="px-4 pt-4 pb-2 flex items-baseline justify-between">
        <h2 className="text-sm font-bold text-slate-700">仕訳帳</h2>
        <p className="text-xs text-slate-400">
          {entries.length}件 / 合計 {yen(total)}
        </p>
      </div>
      <Table headers={["日付", "借方", "貸方", "金額", "摘要", ""]}>
        {entries.map((j) => (
          <tr key={j.id} className="hover:bg-slate-50">
            <td className="px-4 py-2.5 whitespace-nowrap">{j.date}</td>
            <td className="px-4 py-2.5">{j.debitAccount}</td>
            <td className="px-4 py-2.5">{j.creditAccount}</td>
            <td className="px-4 py-2.5 whitespace-nowrap text-right">{yen(j.amount)}</td>
            <td className="px-4 py-2.5 text-slate-500">
              {j.memo}
              {j.docId && (
                <span className="ml-2">
                  <Badge color="blue">帳票から自動</Badge>
                </span>
              )}
            </td>
            <td className="px-4 py-2.5 whitespace-nowrap">
              <button onClick={() => setEditing(j)} className="p-1 text-slate-500 hover:text-brand" aria-label="編集">
                <Pencil size={15} />
              </button>
              <button onClick={() => setDeleting(j)} className="p-1 text-slate-500 hover:text-red-500" aria-label="削除">
                <Trash2 size={15} />
              </button>
            </td>
          </tr>
        ))}
        {entries.length === 0 && (
          <tr>
            <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400">
              この期間の仕訳はありません
            </td>
          </tr>
        )}
      </Table>

      {editing && (
        <Modal title="仕訳を編集" onClose={() => setEditing(null)} wide>
          {editing.docId && <p className="text-xs text-amber-600 mb-3">帳票から自動で作った仕訳です。帳票側を編集すると金額が上書きされることがあります。</p>}
          <JournalForm accounts={accounts} entry={editing} onDone={() => setEditing(null)} />
        </Modal>
      )}

      {deleting && (
        <Modal title="仕訳の削除" onClose={() => setDeleting(null)}>
          <p className="text-sm text-slate-600 mb-4">
            {deleting.date} {deleting.debitAccount} / {deleting.creditAccount} {yen(deleting.amount)} を削除します。
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleting(null)}>
              やめる
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                await api("/api/journal", "DELETE", { id: deleting.id });
                setDeleting(null);
                router.refresh();
              }}
            >
              削除する
            </Button>
          </div>
        </Modal>
      )}
    </Card>
  );
}
