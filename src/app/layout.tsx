import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "介護用品EC 業務管理システム",
  description: "介護用品EC・オンライン相談・業務管理システム",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
