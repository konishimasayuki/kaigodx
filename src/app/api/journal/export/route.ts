import { NextRequest } from "next/server";
import iconv from "iconv-lite";
import { journalStore, settingsStore } from "@/lib/store";
import { byDate } from "@/lib/books";
import { exportCsv, type CsvFormat } from "@/lib/journalCsv";
import { fail } from "@/lib/journalServer";

// 仕訳をCSVで書き出す。accountを付けると、その科目を含む仕訳だけ(1件まるごと)
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const format = (p.get("format") ?? "yayoi") as CsvFormat;
  if (!["yayoi", "mf", "freee"].includes(format)) return fail("形式が正しくありません");
  const from = p.get("from") ?? "";
  const to = p.get("to") || "9999-12-31";
  const account = p.get("account");
  const [all, s] = await Promise.all([journalStore.list(), settingsStore.get()]);
  const js = all.filter((j) => j.date >= from && j.date <= to && (!account || j.lines.some((l) => l.account === account))).sort(byDate);
  const text = exportCsv(js, format, s.accounting);
  const buf = format === "freee" ? Buffer.from(`\ufeff${text}`, "utf8") : iconv.encode(text, "Shift_JIS");
  return new Response(new Uint8Array(buf), {
    headers: { "Content-Type": `text/csv; charset=${format === "freee" ? "utf-8" : "Shift_JIS"}`, "Content-Disposition": `attachment; filename="shiwake_${format}.csv"` },
  });
}
