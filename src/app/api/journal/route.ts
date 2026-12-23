import { NextRequest, NextResponse } from "next/server";
import { accountStore, journalStore, settingsStore } from "@/lib/store";
import { cleanLines, fail, pastTerm, validDate } from "@/lib/journalServer";
import type { JournalEntry } from "@/lib/types";

type Body = { id?: string; date?: string; memo?: string; lines?: unknown; ackPast?: boolean };

export async function GET() {
  return NextResponse.json({ ok: true, data: await journalStore.list() });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Body;
  if (!validDate(body.date)) return fail("日付を正しく入力してください");
  const [list, accounts, s] = await Promise.all([journalStore.list(), accountStore.list(), settingsStore.get()]);
  const lines = cleanLines(body.lines, accounts);
  if (typeof lines === "string") return fail(lines);
  const stop = pastTerm([body.date], s.accounting, body.ackPast);
  if (stop) return stop;
  const entry: JournalEntry = {
    id: `j${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
    no: Math.max(0, ...list.map((j) => j.no)) + 1,
    date: body.date,
    memo: String(body.memo ?? "").slice(0, 200),
    lines,
    createdAt: new Date().toISOString(),
  };
  await journalStore.save([entry, ...list]);
  return NextResponse.json({ ok: true, data: entry });
}

export async function PUT(req: NextRequest) {
  const body = (await req.json()) as Body;
  if (!validDate(body.date)) return fail("日付を正しく入力してください");
  const date = body.date;
  const [list, accounts, s] = await Promise.all([journalStore.list(), accountStore.list(), settingsStore.get()]);
  const cur = list.find((j) => j.id === body.id);
  if (!cur) return fail("仕訳が見つかりません", 404);
  const lines = cleanLines(body.lines, accounts);
  if (typeof lines === "string") return fail(lines);
  const stop = pastTerm([cur.date, date], s.accounting, body.ackPast);
  if (stop) return stop;
  const next = { ...cur, date, memo: String(body.memo ?? "").slice(0, 200), lines };
  await journalStore.save(list.map((j) => (j.id === cur.id ? next : j)));
  return NextResponse.json({ ok: true, data: next });
}

export async function DELETE(req: NextRequest) {
  const { id, ackPast } = (await req.json()) as Body;
  const [list, s] = await Promise.all([journalStore.list(), settingsStore.get()]);
  const cur = list.find((j) => j.id === id);
  if (!cur) return fail("仕訳が見つかりません", 404);
  const stop = pastTerm([cur.date], s.accounting, ackPast);
  if (stop) return stop;
  await journalStore.save(list.filter((j) => j.id !== id));
  return NextResponse.json({ ok: true });
}
