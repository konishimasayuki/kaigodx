"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  ShoppingCart,
  BookOpen,
  Megaphone,
  Users,
  Calendar,
  FileText,
  Settings,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import { NAV_SECTIONS } from "@/lib/nav";

const ICONS = {
  home: Home,
  "shopping-cart": ShoppingCart,
  book: BookOpen,
  megaphone: Megaphone,
  users: Users,
  calendar: Calendar,
  "file-text": FileText,
  settings: Settings,
};

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex-1 overflow-y-auto py-4">
      {NAV_SECTIONS.map((section) => {
        const Icon = ICONS[section.icon];
        return (
          <div key={section.label} className="mb-5 px-3">
            <div className="flex items-center gap-2 px-2 mb-1.5 text-white/60 text-xs font-semibold tracking-wide">
              <Icon size={14} />
              <span>{section.label}</span>
            </div>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={`block rounded-lg px-3 py-1.5 text-sm transition-colors ${
                      active
                        ? "bg-white text-brand-dark font-semibold"
                        : "text-white/85 hover:bg-white/10"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

function SidebarHeader() {
  return (
    <div className="px-4 py-5 border-b border-white/10">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-white text-brand-dark flex items-center justify-center font-bold text-sm">
          介
        </div>
        <div>
          <p className="text-white text-sm font-bold leading-tight">介護用品EC</p>
          <p className="text-white/50 text-[11px] leading-tight">業務管理システム</p>
        </div>
      </div>
    </div>
  );
}

function LogoutButton() {
  const router = useRouter();
  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }
  return (
    <button
      onClick={handleLogout}
      className="flex items-center gap-2 px-4 py-3 text-white/70 hover:text-white text-sm border-t border-white/10 w-full"
    >
      <LogOut size={16} />
      ログアウト
    </button>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* PC用サイドバー */}
      <aside className="hidden md:flex md:flex-col w-60 shrink-0 bg-[var(--sidebar-bg)]">
        <SidebarHeader />
        <NavLinks />
        <LogoutButton />
      </aside>

      {/* モバイル用ハンバーガーメニュー(オーバーレイ) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-[var(--sidebar-bg)] flex flex-col">
            <div className="flex items-center justify-between px-4 py-4 border-b border-white/10">
              <SidebarHeader />
              <button onClick={() => setMobileOpen(false)} className="text-white p-2">
                <X size={20} />
              </button>
            </div>
            <NavLinks onNavigate={() => setMobileOpen(false)} />
            <LogoutButton />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* モバイル用トップバー */}
        <header className="md:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-slate-200 sticky top-0 z-30">
          <button onClick={() => setMobileOpen(true)} className="p-1 text-slate-600">
            <Menu size={22} />
          </button>
          <p className="font-bold text-sm text-slate-800">介護用品EC 業務管理システム</p>
          <div className="w-6" />
        </header>

        <main className="flex-1 p-4 md:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
