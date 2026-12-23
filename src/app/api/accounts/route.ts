import { NextRequest, NextResponse } from "next/server";
import { accountStore, journalStore, settingsStore } from "@/lib/store";
import { CATEGORIES, FIXED, fillAccount } from "@/lib/books";
import { toHiragana } from "@/lib/kana";
import { fail } from "@/lib/journalServer";
import type { Account, JournalLine } from "@/lib/types";

const sortByCode = (list: Account[]) => [...list].sort((a, b) => a.code.localeCompare(b.code));

// 科目名・補助科目名を変えたとき、過去の仕訳も合わせる
async function renameLines(f: (l: JournalLine) => JournalLine) {
  const js = await journalStore.list();
  await journalStore.save(js.map((j) => ({ ...j, lines: j.lines.map(f) })));
}
// 自動仕訳の設定で使っている科目
const SETTING_KEYS = ["salesAccount", "receivableAccount", "depositAccount", "cashAccount"] as const;

export async function GET() {
  return NextResponse.json({ ok: true, data: await accountStore.list() });
}

type Input = Partial<Account> & { originalName?: string };
function read(a: Input, others: Account[]): Account | string {
  const code = String(a.code ?? "").trim();
  const name = String(a.name ?? "").trim();
  if (!/^[0-9A-Za-z-]{1,10}$/.test(code)) return "コードは英数字10文字までで入力してください";
  if (!name || name.length > 30) return "科目名は1〜30文字で入力してください";
  if (!a.category || !CATEGORIES.includes(a.category)) return "種別を選んでください";
  if (others.some((x) => x.name === name)) return "同じ名前の科目があります";
  if (others.some((x) => x.code === code)) return "同じコードの科目があります";
  const kana = toHiragana(String(a.kana ?? "")).trim();
  if (kana.length > 40 || /[^ぁ-ゔー0-9a-zA-Z]/.test(kana)) return "よみがなは、ひらがな40文字までで入力してください";
  return fillAccount({ code, name, kana, category: a.category, section: a.section, hidden: Boolean(a.hidden) });
}

export async function POST(req: NextRequest) {
  const list = await accountStore.list();
  const a = read((await req.json()) as Input, list);
  if (typeof a === "string") return fail(a);
  await accountStore.save(sortByCode([...list, a]));
  return NextResponse.json({ ok: true });
}

export async function PUT(req: NextRequest) {
  const body = (await req.json()) as Input;
  const list = await accountStore.list();
  const cur = list.find((x) => x.name === body.originalName);
  if (!cur) return fail("科目が見つかりません", 404);
  const a = read(body, list.filter((x) => x !== cur));
  if (typeof a === "string") return fail(a);
  if (FIXED.includes(cur.name) && (a.name !== cur.name || a.category !== cur.category)) return fail("この科目は繰越や消費税の計算で使うため、名前と種別は変えられません");
  if (a.category !== cur.category && (await journalStore.list()).some((j) => j.lines.some((l) => l.account === cur.name))) return fail("仕訳で使っている科目の種別は変えられません");
  await accountStore.save(sortByCode(list.map((x) => (x === cur ? { ...a, subs: cur.subs } : x))));
  if (a.name !== cur.name) {
    await renameLines((l) => (l.account === cur.name ? { ...l, account: a.name } : l));
    const s = await settingsStore.get();
    if (SETTING_KEYS.some((k) => s.accounting[k] === cur.name)) {
      for (const k of SETTING_KEYS) if (s.accounting[k] === cur.name) s.accounting[k] = a.name;
      await settingsStore.save(s);
    }
  }
  return NextResponse.json({ ok: true });
}

// 補助科目の追加・名前の変更・削除
export async function PATCH(req: NextRequest) {
  const { account, from, to } = (await req.json()) as { account: string; from?: string; to?: string };
  const list = await accountStore.list();
  const cur = list.find((a) => a.name === account);
  if (!cur) return fail("科目が見つかりません", 404);
  const name = String(to ?? "").trim();
  let subs = cur.subs ?? [];
  if (name) {
    if (name.length > 24) return fail("補助科目名は24文字までです");
    if (subs.includes(name)) return fail("同じ名前の補助科目があります");
    subs = from ? subs.map((x) => (x === from ? name : x)) : [...subs, name];
  } else if (from) {
    if ((await journalStore.list()).some((j) => j.lines.some((l) => l.account === account && l.sub === from))) return fail("仕訳で使われている補助科目は削除できません");
    subs = subs.filter((x) => x !== from);
  } else return fail("補助科目の名前を入力してください");
  await accountStore.save(list.map((a) => (a === cur ? { ...a, subs } : a)));
  if (from && name) await renameLines((l) => (l.account === account && l.sub === from ? { ...l, sub: name } : l));
  return NextResponse.json({ ok: true });
}

// 仕訳や設定で使われている科目は消せない
export async function DELETE(req: NextRequest) {
  const { name } = (await req.json()) as { name: string };
  const [js, s, list] = await Promise.all([journalStore.list(), settingsStore.get(), accountStore.list()]);
  if (FIXED.includes(name)) return fail("この科目は繰越や消費税の計算で使うため、削除できません");
  if (js.some((j) => j.lines.some((l) => l.account === name))) return fail("仕訳で使われている科目は削除できません。「使用しない」にすると入力候補から外せます");
  if (SETTING_KEYS.some((k) => s.accounting[k] === name)) return fail("自動仕訳の設定で使っている科目は削除できません");
  await accountStore.save(list.filter((a) => a.name !== name));
  return NextResponse.json({ ok: true });
}
