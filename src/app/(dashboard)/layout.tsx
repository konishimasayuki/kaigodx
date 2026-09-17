import { ensureSeeded } from "@/lib/store";
import AppShell from "@/components/AppShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await ensureSeeded();
  return <AppShell>{children}</AppShell>;
}
