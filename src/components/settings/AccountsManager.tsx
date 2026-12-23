"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Plus } from "lucide-react";
import { Card, Table, Button, Modal, Field, inputCls, api } from "@/components/ui";
import { CATEGORIES, FIXED, SECTIONS } from "@/lib/books";
import { defaultKana } from "@/lib/kana";
import type { Account } from "@/lib/types";

export default function AccountsManager({ accounts }: { accounts: Account[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Account | null | undefined>(undefined);
  const [msg, setMsg] = useState("");
  const [subsOf, setSubsOf] = useState("");
  const subsAccount = accounts.find((a) => a.name === subsOf);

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
      <Table headers={["コード", "科目名", "種別", "区分", "補助科目", ""]}>
        {accounts.map((a) => (
          <tr key={a.name} className="hover:bg-slate-50">
            <td className="px-4 py-2 text-slate-500">{a.code}</td>
            <td className="px-4 py-2 whitespace-nowrap">
              {a.name}
              {a.hidden && <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 text-[11px] text-slate-600">使用しない</span>}
            </td>
            <td className="px-4 py-2 text-slate-500 whitespace-nowrap">{a.category}</td>
            <td className="px-4 py-2 text-slate-500 whitespace-nowrap">{a.section}</td>
            <td className="px-4 py-2">
              <button onClick={() => setSubsOf(a.name)} className="text-brand text-sm whitespace-nowrap hover:underline">
                {a.subs?.length ? `${a.subs.length}件` : "追加"}
              </button>
            </td>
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
      {subsAccount && <SubsModal account={subsAccount} onClose={() => setSubsOf("")} />}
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
  const [kana, setKana] = useState(account?.kana ?? "");
  const [category, setCategory] = useState<Account["category"]>(account?.category ?? "費用");
  const [section, setSection] = useState(account?.section ?? "販売管理費");
  const [hidden, setHidden] = useState(Boolean(account?.hidden));
  const [error, setError] = useState("");
  const fixed = Boolean(account && FIXED.includes(account.name));

  // 科目名だけ変えて、よみがなを直していないときは、前の名前のよみがなを使い回さない
  const yomi = account && name !== account.name && kana === account.kana ? defaultKana(name) : kana;
  async function save() {
    const r = account
      ? await api("/api/accounts", "PUT", { originalName: account.name, code, name, kana: yomi, category, section, hidden })
      : await api("/api/accounts", "POST", { code, name, kana: yomi, category, section, hidden });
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
          <input className={inputCls} value={name} disabled={fixed} onChange={(e) => setName(e.target.value)} placeholder="例: 研修費" />
        </Field>
        <Field label="よみがな" className="col-span-3" hint="仕訳入力で、ひらがな・カタカナ・ローマ字から探すときに使います">
          <input className={inputCls} value={yomi} onChange={(e) => setKana(e.target.value)} placeholder={defaultKana(name) || "例: けんしゅうひ"} />
        </Field>
        <Field label="種別">
          <select
            className={inputCls}
            value={category}
            disabled={fixed}
            onChange={(e) => {
              const c = e.target.value as Account["category"];
              setCategory(c);
              setSection(c === "費用" ? "販売管理費" : SECTIONS[c][0]);
            }}
          >
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="区分(決算書の見出し)" className="col-span-2">
          <select className={inputCls} value={section} disabled={fixed} onChange={(e) => setSection(e.target.value)}>
            {SECTIONS[category].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <label className="col-span-3 flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4" checked={hidden} onChange={(e) => setHidden(e.target.checked)} />
          使用しない(仕訳入力の候補に出さない)
        </label>
        {fixed && <p className="col-span-3 text-xs text-slate-500">この科目は繰越や消費税の計算で使うため、名前と種別は変えられません。</p>}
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

// 補助科目(例: 普通預金 → 銀行名、売掛金 → 取引先名)
function SubsModal({ account, onClose }: { account: Account; onClose: () => void }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [from, setFrom] = useState(""); // 名前を変えている補助科目
  const [error, setError] = useState("");
  async function send(body: { from?: string; to?: string }) {
    setError("");
    const r = await api("/api/accounts", "PATCH", { account: account.name, ...body });
    if (!r.ok) return setError(r.message || "保存できませんでした");
    setName("");
    setFrom("");
    router.refresh();
  }
  return (
    <Modal title={`${account.name}の補助科目`} onClose={onClose}>
      <p className="text-xs text-slate-500 mb-3">例: 普通預金なら銀行名、売掛金なら取引先名。仕訳入力で選べるようになり、総勘定元帳で補助科目ごとに見られます。</p>
      <ul className="mb-3 divide-y divide-slate-100">
        {account.subs?.map((s) => (
          <li key={s} className="flex items-center gap-1 py-1.5 text-sm">
            <span className="flex-1">{s}</span>
            <button
              className="p-2 text-slate-500 hover:text-brand"
              aria-label={`${s}の名前を変える`}
              onClick={() => {
                setFrom(s);
                setName(s);
              }}
            >
              <Pencil size={15} />
            </button>
            <button className="p-2 text-slate-500 hover:text-red-500" aria-label={`${s}を削除`} onClick={() => send({ from: s })}>
              <Trash2 size={15} />
            </button>
          </li>
        ))}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send({ from: from || undefined, to: name });
        }}
      >
        <input className={inputCls} aria-label="補助科目の名前" placeholder="補助科目の名前" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} />
        <Button type="submit" className="shrink-0" disabled={!name.trim()}>
          {from ? "名前を変更" : "追加"}
        </Button>
      </form>
      {error && <p className="text-sm text-red-500 mt-2">{error}</p>}
    </Modal>
  );
}
