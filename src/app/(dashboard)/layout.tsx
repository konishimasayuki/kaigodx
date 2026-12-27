import { connection } from "next/server";
import { ensureAccountsV3, ensureCatalog, ensureSeeded, ensureSeededV2 } from "@/lib/store";
import AppShell from "@/components/AppShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 画面は毎回最新データで表示する(ビルド時に固定しない)
  await connection();
  await ensureSeeded();
  await ensureSeededV2();
  await ensureAccountsV3();
  await ensureCatalog();
  return <AppShell>{children}</AppShell>;
}
