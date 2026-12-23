// 会計の計算(画面・APIの両方で使う。保存や通信はしない)
import { defaultKana } from "./kana";
import type { Account, JournalEntry, JournalLine, Settings, Side } from "./types";

export type Acct = Settings["accounting"];
export const CATEGORIES: Account["category"][] = ["資産", "負債", "純資産", "収益", "費用"];
export const SECTIONS: Record<Account["category"], string[]> = {
  資産: ["流動資産", "固定資産", "繰延資産", "事業主貸"],
  負債: ["流動負債", "固定負債"],
  純資産: ["純資産"],
  収益: ["売上高", "営業外収益", "特別利益"],
  費用: ["売上原価", "販売管理費", "営業外費用", "特別損失"],
};
// 計算の中で名前を決め打ちしている科目(名前の変更・削除はできない)
export const FIXED = ["元入金", "事業主貸", "事業主借", "繰越利益剰余金", "仮払消費税", "仮受消費税"];

const SECTION_OF: Record<string, string> = {
  事業主貸: "事業主貸", 建物: "固定資産", 車両運搬具: "固定資産", 工具器具備品: "固定資産", 敷金: "固定資産", 長期借入金: "固定負債",
  雑収入: "営業外収益", 受取利息: "営業外収益", 仕入高: "売上原価", 利子割引料: "営業外費用",
};
const FIRST: Record<Account["category"], string> = { 資産: "流動資産", 負債: "流動負債", 純資産: "純資産", 収益: "売上高", 費用: "販売管理費" };
// 貸借対照表の中分類
const GROUP_OF: Record<string, string> = {
  現金: "現金・預金", 普通預金: "現金・預金", 売掛金: "売上債権", 受取手形: "売上債権", 商品: "棚卸資産", 買掛金: "仕入債務",
  建物: "有形固定資産", 車両運搬具: "有形固定資産", 工具器具備品: "有形固定資産", 敷金: "投資その他の資産",
};
export const groupOf = (a: Account) => GROUP_OF[a.name] ?? (a.section === "流動資産" ? "その他流動資産" : a.section === "流動負債" ? "その他流動負債" : a.section);

export type StoredAccount = Omit<Account, "section"> & { section?: string };
export function fillAccount(a: StoredAccount): Account {
  const ok = a.section && SECTIONS[a.category].includes(a.section);
  return { ...a, kana: a.kana || defaultKana(a.name), section: ok ? a.section! : SECTIONS[a.category].includes(SECTION_OF[a.name]) ? SECTION_OF[a.name] : FIRST[a.category] };
}

export const isPl = (a: Account) => a.category === "収益" || a.category === "費用";
export const sideOf = (a: Account): Side => (a.category === "資産" || a.category === "費用" ? "debit" : "credit");
export const signed = (a: Account, l: Pick<JournalLine, "side" | "amount">) => (l.side === sideOf(a) ? l.amount : -l.amount);

export const simpleLines = (debit: string, credit: string, amount: number): JournalLine[] => [
  { side: "debit", account: debit, amount },
  { side: "credit", account: credit, amount },
];

// 旧形式(借方1科目・貸方1科目)の仕訳も、そのまま新しい形で読む。伝票Noが無いものは登録順に振る
export type StoredJournal = Omit<JournalEntry, "no" | "lines"> & { no?: number; lines?: JournalLine[]; debitAccount?: string; creditAccount?: string; amount?: number };
export function normalizeJournals(list: StoredJournal[]): JournalEntry[] {
  let max = Math.max(0, ...list.map((j) => j.no ?? 0));
  const nos = new Map<string, number>();
  list
    .filter((j) => !j.no)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
    .forEach((j) => nos.set(j.id, ++max));
  return list.map((j) => {
    const { debitAccount, creditAccount, amount, ...rest } = j;
    return { ...rest, no: j.no ?? nos.get(j.id)!, lines: j.lines ?? simpleLines(debitAccount ?? "", creditAccount ?? "", amount ?? 0) };
  });
}

export const byDate = (a: JournalEntry, b: JournalEntry) => a.date.localeCompare(b.date) || a.no - b.no;
export const nf = (n: number) => Math.round(n || 0).toLocaleString("ja-JP");
export const totalOf = (j: Pick<JournalEntry, "lines">) => j.lines.reduce((s, l) => s + (l.side === "debit" ? l.amount : 0), 0);

// ===== 期と年月 =====
const pad = (n: number) => String(n).padStart(2, "0");
export const addYm = (ym: string, n: number) => {
  const t = Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1 + n;
  return `${Math.floor(t / 12)}-${pad((t % 12) + 1)}`;
};
export const fyOf = (date: string, sm: number) => (Number(date.slice(5, 7)) >= sm ? Number(date.slice(0, 4)) : Number(date.slice(0, 4)) - 1);
export const fyMonths = (fy: number, sm: number) => Array.from({ length: 12 }, (_, i) => addYm(`${fy}-${pad(sm)}`, i));
export const periodOf = (date: string, sm: number) => ((Number(date.slice(5, 7)) - sm + 12) % 12) + 1;
export const slash = (s: string) => s.replace(/-/g, "/");
export const termOf = (fy: number, a: Acct) => (a.firstFy && fy >= a.firstFy ? `第${fy - a.firstFy + 1}期` : "");
export const fyLabel = (fy: number, a: Acct) => {
  const m = fyMonths(fy, a.fiscalStartMonth);
  return `${termOf(fy, a)} ${slash(m[0])}〜${slash(m[11])}`.trim();
};
export function fyList(js: JournalEntry[], a: Acct, today: string) {
  const s = new Set([fyOf(today, a.fiscalStartMonth)]);
  for (const j of js) s.add(fyOf(j.date, a.fiscalStartMonth));
  return [...s].sort((x, y) => y - x);
}

// ===== 集計 =====
// 科目マスタにない科目が仕訳に残っていても、集計から落とさない
export function allAccounts(js: JournalEntry[], accounts: Account[]): Account[] {
  const known = new Set(accounts.map((a) => a.name));
  const extra = new Set<string>();
  for (const j of js) for (const l of j.lines) if (!known.has(l.account)) extra.add(l.account);
  return [...accounts, ...[...extra].map((name) => fillAccount({ code: "999", name, category: "費用" }))];
}

const carryName = (a: Acct) => (a.entity === "個人" ? "元入金" : "繰越利益剰余金");
export const profitName = (a: Acct) => (a.entity === "個人" ? "控除前の所得金額" : "当期純利益");

// 期首の残高。前期までの損益は、個人なら事業主貸・事業主借と合わせて元入金へ、法人なら繰越利益剰余金へまとめる
export function openings(js: JournalEntry[], accounts: Account[], startYm: string, a: Acct) {
  const by = new Map(accounts.map((x) => [x.name, x]));
  const open = new Map<string, number>();
  let carry = 0;
  for (const j of js) {
    if (j.date.slice(0, 7) >= startYm) continue;
    for (const l of j.lines) {
      const acc = by.get(l.account)!;
      if (isPl(acc) || (a.entity === "個人" && (l.account === "事業主貸" || l.account === "事業主借"))) carry += l.side === "credit" ? l.amount : -l.amount;
      else open.set(l.account, (open.get(l.account) ?? 0) + signed(acc, l));
    }
  }
  if (carry) open.set(carryName(a), (open.get(carryName(a)) ?? 0) + carry);
  return open;
}

export type Vals = Record<string, number>;
export type Row = { account: Account; virtual?: boolean; vals: Vals };

type Moves = { d: number[]; c: number[] };
const empty = (): Moves => ({ d: Array(12).fill(0), c: Array(12).fill(0) });

function collect(js: JournalEntry[], accounts0: Account[], fy: number, a: Acct) {
  let accounts = allAccounts(js, accounts0);
  const months = fyMonths(fy, a.fiscalStartMonth);
  const open = openings(js, accounts, months[0], a);
  if (open.has(carryName(a)) && !accounts.some((x) => x.name === carryName(a))) accounts = [...accounts, fillAccount({ code: "300", name: carryName(a), category: "純資産" })];
  const mv = new Map<string, Moves>();
  for (const j of js) {
    const i = months.indexOf(j.date.slice(0, 7));
    if (i < 0) continue;
    for (const l of j.lines) {
      if (!mv.has(l.account)) mv.set(l.account, empty());
      mv.get(l.account)![l.side === "debit" ? "d" : "c"][i] += l.amount;
    }
  }
  return { accounts, open, mv };
}
const sum = (xs: number[], from: number, to: number) => xs.slice(from, to).reduce((s, x) => s + x, 0);
const net = (acc: Account, d: number, c: number) => (sideOf(acc) === "debit" ? d - c : c - d);
const niAccount = (a: Acct): Account => ({ code: "", name: profitName(a), category: "純資産", section: "純資産" });

// 残高試算表。mode=month: 前月繰越と当月の動き / all: 期首繰越と期首からの動き
function trialOnce(js: JournalEntry[], accounts0: Account[], fy: number, period: number, mode: "month" | "all", a: Acct): Row[] {
  const { accounts, open, mv } = collect(js, accounts0, fy, a);
  const from = mode === "month" ? period - 1 : 0;
  const ni = { carry: 0, debit: 0, credit: 0, balance: 0 };
  const rows: Row[] = accounts.map((account) => {
    const m = mv.get(account.name) ?? empty();
    const carry = (isPl(account) ? 0 : open.get(account.name) ?? 0) + net(account, sum(m.d, 0, from), sum(m.c, 0, from));
    const debit = sum(m.d, from, period);
    const credit = sum(m.c, from, period);
    const balance = carry + net(account, debit, credit);
    if (isPl(account)) {
      const s = account.category === "収益" ? 1 : -1;
      ni.carry += s * carry;
      ni.debit += debit;
      ni.credit += credit;
      ni.balance += s * balance;
    }
    return { account, vals: { carry, debit, credit, balance } };
  });
  return [...rows, { account: niAccount(a), virtual: true, vals: ni }];
}
export function trialRows(js: JournalEntry[], accounts: Account[], fy: number, period: number, mode: "month" | "all", a: Acct): Row[] {
  const prev = new Map(trialOnce(js, accounts, fy - 1, period, mode, a).map((r) => [r.account.name, r.vals.balance]));
  return trialOnce(js, accounts, fy, period, mode, a).map((r) => ({ ...r, vals: { ...r.vals, prev: prev.get(r.account.name) ?? 0 } }));
}

export const MONTH_KEYS = Array.from({ length: 12 }, (_, i) => `m${i + 1}`);
// 月次推移表。貸借は各月末の残高、損益は各月の発生額(cumなら期首からの累計)
export function trendRows(js: JournalEntry[], accounts0: Account[], fy: number, cum: boolean, a: Acct): Row[] {
  const { accounts, open, mv } = collect(js, accounts0, fy, a);
  const ni: Vals = { open: 0, total: 0 };
  const monthly = Array<number>(12).fill(0);
  const rows: Row[] = accounts.map((account) => {
    const m = mv.get(account.name) ?? empty();
    const pl = isPl(account);
    const o = pl ? 0 : open.get(account.name) ?? 0;
    const vals: Vals = { open: o, total: 0 };
    let run = 0;
    MONTH_KEYS.forEach((k, i) => {
      const x = net(account, m.d[i], m.c[i]);
      run += x;
      vals[k] = pl ? (cum ? run : x) : o + run;
      if (pl) monthly[i] += account.category === "収益" ? x : -x;
    });
    if (pl) vals.total = run;
    return { account, vals };
  });
  let run = 0;
  MONTH_KEYS.forEach((k, i) => (ni[k] = run += monthly[i]));
  return [...rows, { account: niAccount(a), virtual: true, vals: ni }];
}

export type LedgerRow =
  | { kind: "carry"; label: string; balance: number }
  | { kind: "entry"; j: JournalEntry; line: JournalLine; index: number; counter: string; debit: number; credit: number; balance: number }
  | { kind: "month" | "total"; label: string; debit: number; credit: number; balance: number };

// 総勘定元帳(subを指定すると補助元帳)。from・to は期首からの月番号 1〜12
export function ledgerRows(js: JournalEntry[], accounts0: Account[], name: string, sub: string, fy: number, from: number, to: number, a: Acct): LedgerRow[] {
  const accounts = allAccounts(js, accounts0);
  const acc = accounts.find((x) => x.name === name);
  if (!acc) return [];
  const months = fyMonths(fy, a.fiscalStartMonth);
  const hit = (l: JournalLine) => l.account === name && (!sub || (l.sub ?? "") === (sub === "(なし)" ? "" : sub));
  const scoped = sub ? js.map((j) => ({ ...j, lines: j.lines.filter(hit) })) : js;
  let bal = isPl(acc) ? 0 : openings(scoped, accounts, months[0], a).get(name) ?? 0;
  const lines: { j: JournalEntry; line: JournalLine; index: number; p: number }[] = [];
  for (const j of [...js].sort(byDate)) {
    const p = months.indexOf(j.date.slice(0, 7)) + 1;
    if (p) j.lines.forEach((line, index) => hit(line) && lines.push({ j, line, index, p }));
  }
  let yd = 0;
  let yc = 0;
  const add = (l: JournalLine) => {
    if (l.side === "debit") yd += l.amount;
    else yc += l.amount;
    bal += signed(acc, l);
  };
  lines.filter((x) => x.p < from).forEach((x) => add(x.line));
  const out: LedgerRow[] = [{ kind: "carry", label: from === 1 ? "前期繰越" : "前月繰越", balance: bal }];
  for (let p = from; p <= to; p++) {
    const d0 = yd;
    const c0 = yc;
    const inMonth = lines.filter((x) => x.p === p);
    if (!inMonth.length) continue; // 動きのない月は出さない
    for (const { j, line, index } of inMonth) {
      add(line);
      const others = [...new Set(j.lines.filter((l) => l.side !== line.side && !l.taxLine).map((l) => l.account))];
      out.push({ kind: "entry", j, line, index, counter: others.length > 1 ? "諸口" : others[0] ?? "", debit: line.side === "debit" ? line.amount : 0, credit: line.side === "credit" ? line.amount : 0, balance: bal });
    }
    out.push({ kind: "month", label: `${Number(months[p - 1].slice(5))}月 月計`, debit: yd - d0, credit: yc - c0, balance: bal });
    out.push({ kind: "total", label: "累計", debit: yd, credit: yc, balance: bal });
  }
  return out;
}

// ===== 科目ツリー(試算表・推移表の表示行) =====
export type TreeRow = { kind: "head" | "acct" | "sum" | "profit"; key: string; label: string; level: number; vals: Vals | null; account?: string; folded?: boolean };
type Ctx = { collapsed: Set<string>; summary: boolean };

const addAll = (rows: Row[], sign: (r: Row) => number = () => 1): Vals => {
  const t: Vals = {};
  for (const r of rows) for (const k in r.vals) t[k] = (t[k] ?? 0) + sign(r) * r.vals[k];
  return t;
};
function groupBy<T>(xs: T[], f: (x: T) => string) {
  const m = new Map<string, T[]>();
  for (const x of xs) m.set(f(x), [...(m.get(f(x)) ?? []), x]);
  return [...m.entries()];
}
type Node = { key: string; label: string; sumLabel?: string; level: number; rows: Row[]; kids?: Node[] };
function flatten(n: Node, ctx: Ctx, out: TreeRow[]) {
  const folded = ctx.collapsed.has(n.key) || (ctx.summary && !n.kids);
  const vals = addAll(n.rows);
  out.push({ kind: "head", key: n.key, label: n.label, level: n.level, vals: folded ? vals : null, folded });
  if (folded) return;
  if (n.kids) n.kids.forEach((k) => flatten(k, ctx, out));
  else for (const r of n.rows) out.push({ kind: "acct", key: `a/${r.account.name}`, label: r.account.name, level: n.level + 1, vals: r.vals, account: r.virtual ? undefined : r.account.name });
  out.push({ kind: "sum", key: `${n.key}:sum`, label: n.sumLabel ?? `[${n.label}] 計`, level: n.level, vals });
}

export function bsTree(rows: Row[], ctx: Ctx) {
  const out: TreeRow[] = [];
  const of = (c: string) => rows.filter((r) => r.account.category === c);
  for (const cat of ["資産", "負債", "純資産"] as const) {
    const rs = of(cat);
    if (!rs.length) continue;
    const kids = groupBy(rs, (r) => r.account.section)
      .sort((x, y) => SECTIONS[cat].indexOf(x[0]) - SECTIONS[cat].indexOf(y[0]))
      .map(([sec, srs]): Node => {
        const gs = groupBy(srs, (r) => groupOf(r.account));
        const key = `${cat}/${sec}`;
        return { key, label: sec, level: 1, rows: srs, ...(gs.length === 1 ? {} : { kids: gs.map(([g, grs]) => ({ key: `${key}/${g}`, label: g, level: 2, rows: grs })) }) };
      });
    flatten({ key: cat, label: `${cat}の部`, sumLabel: `${cat}合計`, level: 0, rows: rs, kids }, ctx, out);
  }
  if (rows.length) out.push({ kind: "profit", key: "le", label: "負債・純資産合計", level: 0, vals: addAll([...of("負債"), ...of("純資産")]) });
  return { out, base: addAll(of("資産")) };
}

export function plTree(rows: Row[], ctx: Ctx, a: Acct) {
  const out: TreeRow[] = [];
  const by = (secs: string[]) => rows.filter((r) => isPl(r.account) && secs.includes(r.account.section));
  const profit = (key: string, label: string, secs: string[]) =>
    out.push({ kind: "profit", key, label, level: 0, vals: addAll(by(secs), (r) => (r.account.category === "収益" ? 1 : -1)) });
  const order = ["売上高", "売上原価", "販売管理費", "営業外収益", "営業外費用", "特別利益", "特別損失"];
  const special = by(["特別利益", "特別損失"]).length > 0;
  for (const s of order) {
    const rs = by([s]);
    if (rs.length) flatten({ key: `pl/${s}`, label: s, level: 0, rows: rs }, ctx, out);
    if (!rows.some((r) => isPl(r.account))) continue;
    if (s === "売上原価") profit("gp", "売上総利益", order.slice(0, 2));
    if (s === "販売管理費") profit("op", "営業利益", order.slice(0, 3));
    if (s === "営業外費用" && (a.entity === "法人" || special)) profit("ord", "経常利益", order.slice(0, 5));
  }
  if (rows.some((r) => isPl(r.account))) profit("ni", profitName(a), order);
  return { out, base: addAll(by(["売上高"])) };
}
