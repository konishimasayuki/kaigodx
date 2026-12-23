"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Account } from "@/lib/types";

export default function AccountPicker({ accounts, current }: { accounts: Account[]; current: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <>
      <label className="text-xs font-medium text-slate-500 md:ml-3">勘定科目</label>
      <select
        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
        value={current}
        onChange={(e) => {
          const q = new URLSearchParams(params.toString());
          q.set("account", e.target.value);
          router.push(`${pathname}?${q.toString()}`);
        }}
      >
        {accounts.map((a) => (
          <option key={a.name} value={a.name}>
            {a.code} {a.name}
          </option>
        ))}
      </select>
    </>
  );
}
