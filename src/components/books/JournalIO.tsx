"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AccountSelect, TitleBar, useAsk } from "./bits";
import { api } from "@/components/ui";
import { fyMonths, fyOf, nf, slash } from "@/lib/books";
import { parseJournal, type CsvEntry } from "@/lib/journalCsv";
import type { Books } from "@/lib/loadBooks";

// 仕訳の取り込み・書き出し(弥生会計・マネーフォワード・freee)
export default function JournalIO({ b }: { b: Books }) {
  const router = useRouter();
  const [ask, dialog] = useAsk();
  const [format, setFormat] = useState("yayoi");
  const [from, setFrom] = useState(`${fyMonths(fyOf(b.today, b.acct.fiscalStartMonth), b.acct.fiscalStartMonth)[0]}-01`);
  const [to, setTo] = useState(b.today);
  const [account, setAccount] = useState("");
  const [file, setFile] = useState<{ name: string; format: string; entries: CsvEntry[] } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const count = b.journals.filter((j) => j.date >= from && j.date <= to && (!account || j.lines.some((l) => l.account === account))).length;

  async function read(f?: File) {
    if (!f) return;
    setMsg(null);
    const buf = await f.arrayBuffer();
    let text = new TextDecoder("utf-8").decode(buf);
    if (text.includes("\ufffd")) text = new TextDecoder("shift_jis").decode(buf); // 弥生・マネーフォワードはShift_JIS
    const p = parseJournal(text.replace(/^\ufeff/, ""));
    setFile(p.entries.length ? { name: f.name, ...p } : null);
    if (!p.entries.length) setMsg({ ok: false, text: "仕訳を読み取れませんでした。弥生会計・マネーフォワード・freeeの仕訳CSVか確認してください" });
  }
  async function run(flags: { createMissing?: boolean; ackPast?: boolean } = {}): Promise<void> {
    if (!file) return;
    setBusy(true);
    const r = await api<{ created: number; newAccounts: string[] }>("/api/journal/import", "POST", { entries: file.entries, ...flags });
    setBusy(false);
    if (r.error === "missing_accounts") {
      if (await ask(`登録されていない勘定科目があります。\n${r.missing!.join("、")}\n\n新しい科目として登録して取り込みますか?(種別は、あとで会計設定で確認してください)`, "登録して取り込む")) return run({ ...flags, createMissing: true });
      return;
    }
    if (r.error === "past_period") {
      if (await ask(`${r.message}\n続けますか?`)) return run({ ...flags, ackPast: true });
      return;
    }
    if (!r.ok) return setMsg({ ok: false, text: r.message ?? "取り込めませんでした" });
    setMsg({ ok: true, text: `${r.data!.created}件を取り込みました。${r.data!.newAccounts.length ? `追加した科目: ${r.data!.newAccounts.join("、")}` : ""}` });
    setFile(null);
    router.refresh();
  }

  return (
    <div className="yz">
      <TitleBar title="仕訳の取込・書出" />
      <section className="yz-box">
        <h2>書き出す</h2>
        <div className="yz-bar">
          <label className="yz-sel">
            <span>形式</span>
            <select value={format} onChange={(e) => setFormat(e.target.value)}>
              <option value="yayoi">弥生会計</option>
              <option value="mf">マネーフォワード</option>
              <option value="freee">freee</option>
            </select>
          </label>
          <label className="yz-sel">
            <span>開始日</span>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="yz-sel">
            <span>終了日</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <div className="yz-sel">
            <span>科目</span>
            <AccountSelect label="科目" accounts={b.accounts} value={account} onChange={setAccount} all="すべて" />
          </div>
          <a className="yz-btn on" aria-disabled={!count} href={count ? `/api/journal/export?${new URLSearchParams({ format, from, to, ...(account ? { account } : {}) })}` : undefined}>
            {count}件をCSVで保存
          </a>
        </div>
        <p className="yz-hint">はじめて会計ソフトに取り込むときは、まず数件で試してください。</p>
      </section>
      <section className="yz-box">
        <h2>取り込む</h2>
        <p className="yz-hint">弥生会計・マネーフォワード・freeeの仕訳CSVを選ぶと、形式を自動で見分けます。</p>
        <input
          type="file"
          aria-label="仕訳のCSVファイル"
          accept=".csv,.txt,text/csv,text/plain"
          onChange={(e) => {
            read(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {file && (
          <>
            <p>
              <b>
                {file.name}: {file.format}の仕訳 {file.entries.length}件
              </b>
            </p>
            {file.entries.slice(0, 5).map((e, i) => (
              <p key={i} className="yz-hint">
                {slash(e.date)} {e.lines.map((l) => `${l.side === "debit" ? "借" : "貸"} ${l.account} ${nf(l.amount)}`).join(" / ")} {e.memo}
              </p>
            ))}
            <button type="button" className="yz-btn on" disabled={busy} onClick={() => run()}>
              {busy ? "取り込み中..." : `${file.entries.length}件を取り込む`}
            </button>
            <p className="yz-hint">同じファイルを2回取り込むと、仕訳も二重に登録されます。</p>
          </>
        )}
        {msg && (
          <p role="status" className={msg.ok ? "yz-ok" : "yz-err"}>
            {msg.text}
          </p>
        )}
      </section>
      {dialog}
    </div>
  );
}
